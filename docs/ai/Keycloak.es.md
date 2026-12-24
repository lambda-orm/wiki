# Ejemplo: un agente sobre Keycloak {#keycloak}

Esta guía conecta un agente de IA a los datos de un producto que ya tienes instalado,
[Keycloak](https://www.keycloak.org), sin darle la contraseña de la base de datos: solo lee lo que le permite un rol, con
los correos enmascarados. Todo se ejecuta en tu máquina con Docker, con usuarios inventados.

Al final, el agente responde preguntas como *«¿Qué usuarios deshabilitados siguen teniendo el rol `billing-admin`?»*.

## Qué se levanta {#start}

```sh
mkdir -p keycloak-agent/workspace && cd keycloak-agent
W=https://lambda-orm.github.io/wiki/ai/keycloak
curl -sO $W/docker-compose.yml
curl -sO $W/data-gateway.config.yaml
curl -sO $W/realm.json
curl -sO $W/grants.sql
curl -s $W/lambdaORM.yaml -o workspace/lambdaORM.yaml
docker compose up -d
```

| Archivo | Qué tiene |
| --- | --- |
| [docker-compose.yml](keycloak/docker-compose.yml) | PostgreSQL, Keycloak y el Data Gateway |
| [realm.json](keycloak/realm.json) | el realm `demo`, con tres usuarios inventados |
| [lambdaORM.yaml](keycloak/lambdaORM.yaml) | el esquema: seis entidades, sus tablas, una vista y un rol |
| [data-gateway.config.yaml](keycloak/data-gateway.config.yaml) | el usuario del agente, `auditor`, y su clave |
| [grants.sql](keycloak/grants.sql) | el usuario de la base de datos, que lee seis tablas |

Keycloak crea sus tablas al arrancar. Cuando la primera línea responda, crea el usuario de la base de datos:

```sh
docker compose logs keycloak | grep "started in"
docker compose exec -T postgres psql -U keycloak < grants.sql
```

## Qué puede ver el agente {#role}

Hay tres barreras, cada una más estrecha que la anterior:

1. **El usuario de la base de datos** lee seis tablas. Las que tienen contraseñas, sesiones, tokens y secretos no están
   entre ellas: ni siquiera el gateway puede leerlas.
2. **El esquema** tiene esas seis entidades y nada más. Para el agente, `Credentials` no existe.
3. **La vista y el rol** enmascaran el correo y dejan solo los usuarios, grupos y roles del realm `demo`:

```yaml
views:
  - name: identity
    entities:
      - name: Users
        properties:
          - { name: "*" }
          - { name: email, readExp: "maskEmail(email)" }
      - { name: "*" }
    roles:
      - name: auditor
        entities:
          - { name: Realms, readExp: "id == context.realm" }
          - { name: Users, readExp: "realmId == context.realm" }
          - { name: Groups, readExp: "realmId == context.realm" }
          - { name: Roles, readExp: "realmId == context.realm" }
          - { name: UserGroups, read: true }
          - { name: UserRoles, read: true }
```

`context.realm` es `demo` porque lo dice la configuración del gateway para el usuario `auditor`; el agente no puede
cambiarlo. El rol no escribe: no tiene `write: true`.

Compruébalo antes de conectar el agente:

```sh
curl -X POST http://localhost:8080/execute -H "X-Api-Key: auditor-demo-key" -H "Content-Type: application/json" \
  -d '{"query": "Users.map(p => [p.username, p.email, p.enabled])"}'
```

```json
[{"username":"ana","email":"a**@example.com","enabled":true},
 {"username":"bruno","email":"b****@example.com","enabled":false},
 {"username":"carla","email":"c****@example.com","enabled":true}]
```

El administrador de Keycloak, que está en el realm `master`, no aparece en la respuesta.

## Conectar el agente {#connect}

Con Claude Code:

```sh
claude mcp add --transport http keycloak http://localhost:8081/mcp --header "X-Api-Key: auditor-demo-key"
```

Otros clientes: [Conectar un agente](Connect.md#other-clients). Después, pregúntale:

> ¿Qué usuarios deshabilitados siguen teniendo el rol billing-admin?

El agente lee las entidades, escribe la consulta y la ejecuta con `orm_execute`. Esta es la consulta que lo responde, y su
resultado:

```typescript
UserRoles
  .filter(p => p.role.name == "billing-admin" && !p.user.enabled)
  .map(p => { user: p.user.username, email: p.user.email })
```

```json
[{"user":"bruno","email":"b****@example.com"}]
```

Si intenta cambiar algo, el gateway lo rechaza con `ForbiddenError`.

## Sobre tu propio Keycloak {#yours}

- **Parte del catálogo.** λORM tiene el esquema completo de Keycloak, con 101 entidades y versiones de la 15.0 a la 26.8, y
  50 consultas de ejemplo: [Productos conocidos](../schema/KnownSchemas.md). Elige tu versión y solo las entidades que
  necesites.
- **Crea un usuario de la base de datos que solo lea**, tabla por tabla, como en `grants.sql`, con su propia contraseña.
- **Usa una copia o una réplica** si puedes, y nunca ejecutes `push`, `drop` ni `migrate` sobre esa base de datos.
- **Piensa a dónde van los datos.** Lo que el agente lee va al proveedor de su modelo: los nombres y los nombres de usuario
  también son datos personales. Enmascáralos igual si el agente no los necesita.
- **Para cambiar algo, usa la API de Keycloak**, no sus tablas.

## Detenerlo {#stop}

`docker compose down -v` en la carpeta elimina los contenedores y sus datos.

*Keycloak es software open source bajo la licencia Apache 2.0. Los nombres de los productos son de sus dueños; esta guía no
la hace ni la respalda el proyecto Keycloak.*
