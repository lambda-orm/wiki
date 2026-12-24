# Roles y usuarios de los agentes

Lo que un agente puede hacer lo deciden **los roles de su usuario**, como para una persona. Para que sea fácil, **todo
gateway trae los roles y los usuarios de los agentes de IA**, listos para usar: un rol por tipo de trabajo, en cada
esquema, y un usuario por rol. Solo hay que darle una clave a cada usuario.

## Los roles y sus usuarios

| Usuario | Rol (en cada esquema) | Para | Acciones | Stages | maxRows |
| --- | --- | --- | --- | --- | --- |
| `agent-analyst` | `agents.analyst` | consultar los datos, los personales enmascarados | `script` | `default` | 5000 |
| `agent-developer` | `agents.developer` | el workbench y los proyectos: consultas, scripts, diagramas, consultas con nombre, funciones | `config.read`, `application.write`, `sourceCode.read`, `metadata.read`, `workbench.write`, `script`, `transaction` | `default` | 1000 |
| `agent-modeler` | `agents.modeler` | el dominio, los mappings, los sources y los stages; `push` / `pull` con vista previa | `config.write`, `domain.write`, `infrastructure.write`, `application.read`, `sourceCode.write`, `metadata.read`, `ddl`, `workbench.write`, `script`, `transaction` | todos | 1000 |
| `agent-performance` | `agents.performance` | medir consultas (`orm_plan`, trazas) y ajustar índices, mappings y sources | `config.read`, `domain.write`, `infrastructure.write`, `metadata.read`, `ddl`, `workbench.write`, `script`, `transaction`, `state.read` | todos | 10000 |
| `agent-security` | `agents.security` | las vistas, sus roles y los datos personales (`pii`); no toca las bases | `config.read`, `domain.write`, `infrastructure.write`, `metadata.read`, `workbench.write` | `default` | 1000 |
| `agent-admin` | `default` + `agent_admin` (administración) | todo: los datos sin enmascarar y la administración del gateway | todas | todos | — |

- El nombre completo de un rol es `<esquema>.agents.<rol>`: `northwind.agents.analyst`. Cada usuario tiene su rol **en
  cada esquema** que sirve el gateway, así una clave llega a todos los esquemas (un servidor MCP cada uno).
- **Lo que leen es de λORM**: la vista `agents` del `lambdaORM.yaml`, todas las entidades, solo lectura, los datos
  personales enmascarados ([abajo](#the-view-agents)). Lo que pueden hacer además de leer son las acciones del gateway
  de la tabla.
- **Ninguno tiene `destructive` ni `approve`**, salvo `agent-admin`: un comando que pierde datos (`drop`, un `push` que
  borra columnas) lo corre una persona, y ningún agente aprueba escrituras.
- `agent-security` cambia el modelo (`domain.write` para marcar `pii`, `infrastructure.write` para las vistas) pero no
  las bases: no tiene `ddl`.
- Las tools que ve cada rol: *Administración › Seguridad › Autorización › Permisos* en el IDE, o [Tools](Tools.md).
  Aproximadamente: analyst ≈ 30, security ≈ 45, modeler y performance ≈ 47, developer ≈ 50, admin todas.

## Qué rol {#which-role}

| El agente tiene que… | Rol |
| --- | --- |
| responder preguntas con los datos, hacer informes | `agent-analyst` |
| escribir y guardar consultas, scripts, diagramas, paneles; agregar consultas con nombre y funciones con sus tests | `agent-developer` |
| revisar y cambiar el modelo (entidades, relaciones, enums, mappings, sources, stages) y poner las bases al día | `agent-modeler` |
| encontrar consultas lentas y arreglarlas (índices, mappings, sources) | `agent-performance` |
| decidir qué ve cada vista y cada rol, marcar los datos personales | `agent-security` |
| cualquier cosa, mientras se arma todo o con una persona mirando | `agent-admin` |

Empezar con el más chico que hace el trabajo. Una sesión de Claude Code puede tener varios servidores, cada uno con su
clave: `northwind-analyst` y `northwind-modeler`, por ejemplo.

## Claves {#keys}

Los usuarios de los agentes **vienen sin clave**: ninguno puede entrar hasta que se le da una.

- **Del entorno del gateway**: `DATA_GATEWAY_AGENT_ANALYST_KEY`, `…_DEVELOPER_KEY`, `…_MODELER_KEY`,
  `…_PERFORMANCE_KEY`, `…_SECURITY_KEY`, `…_ADMIN_KEY`. Un usuario cuya variable no está definida no tiene clave.
  Generarlas como cualquier secreto (`openssl rand -hex 32`) y guardarlas con los otros secretos del despliegue.
- **Desde el IDE**: *Administración › Usuarios*, el usuario, **Editar**, **Crear una key**: un nombre, y su valor, que
  se muestra una sola vez.

El agente la manda en `X-Api-Key` ([Conectar un agente](Connect.md)). Para cortar un agente, se deshabilita su clave (o
su usuario): la petición siguiente falla con `401`.

## En la vista o en el rol {#view-or-role}

Lo que ve un agente se limita en dos lugares, y **los dos pueden quitar entidades, quitar propiedades, filtrar filas y
enmascarar valores**:

| | [Vista](../schema/Views.md) | [Rol de la vista](../schema/Roles.md) |
| --- | --- | --- |
| **Entidades** | las de `entities`; las demás no existen | las de su `entities`, con `read` y `write` |
| **Propiedades** | `properties`, o `exclude: true` para quitar una | `properties`, cada una con `read` y `write` |
| **Filas** | `filter` | `readExp` para leer, `writeExp` para escribir |
| **Máscaras** | `readExp` en una propiedad, o `pii: mask`, `hash` o `exclude` para todos los datos personales | `readExp` en una propiedad: gana sobre la de la vista |

Pon en la vista lo que vale para todos los que la usan, y en el rol lo que cambia de uno a otro. Un rol nunca obtiene una
entidad o una propiedad que su vista no tiene.

```yaml
infrastructure:
  views:
    - name: support
      pii: mask                                              # vista: enmascara lo que el dominio marca con pii
      entities:
        - name: Customers
          properties:
            - { name: "*" }
            - { name: taxId, exclude: true }                 # vista: esta propiedad no existe
        - { name: Orders }                                   # vista: y ninguna otra entidad
      roles:
        - name: agent
          entities:
            - name: Customers
              readExp: 'country == context.country'          # rol: solo las filas de su país
              properties:                                    # rol: solo estas propiedades
                - { name: name, read: true }
                - { name: email, read: true }
                - { name: country, read: true }
                - { name: phone, readExp: 'maskLeft(phone, 2)' }   # rol: su propia máscara
            - { name: Orders, read: true }
```

La propiedad que filtra las filas (`country`) tiene que estar entre las que ve el rol. El país de cada usuario está en su
[contexto](../schema/Context.md), que el agente no puede cambiar.

## La vista `agents` {#the-view-agents}

Los roles `agents.*` son roles **de una vista de λORM**, `agents`. Un workspace nuevo se crea con ella; para uno que no la
tiene:

- **IDE**: *Administración › Seguridad › Autorización › Roles por schema*, el esquema, **Agregar la vista agents**;
- **MCP**: la tool `model_agents_view` (con `infrastructure.write`; `agent-security` la tiene);
- **REST**: `POST /admin/workspaces/{path}/agents-view` de management.

Agrega a `infrastructure.views` del `lambdaORM.yaml`:

```yaml
    - name: agents
      description: 'What the AI agents see: every entity, the personal data masked (the properties with pii)'
      pii: mask
      entities:
        - name: "*"
      roles:
        - name: security
          entities:
            - { name: "*", read: true }
        - name: modeler
          entities:
            - { name: "*", read: true }
        # … developer, performance, analyst
```

Sin la vista los roles no leen nada (toda consulta responde `may not read`), pero conservan sus acciones: el agente de
seguridad puede agregarla.

### Marcar los datos personales

`pii: mask` oculta solo las propiedades que el dominio marca con `pii`
([Datos personales](../schema/Views.md#personal-data-pii)):

```yaml
domain:
  entities:
    - name: Customers
      properties:
        - { name: email, pii: email }      # maskEmail
        - { name: phone, pii: phone }      # maskLeft(x, 4)
        - { name: name, pii: name }        # maskRight(x, 1)
        - { name: taxId, pii: id }
```

`model_review` avisa de un esquema cuyas vistas enmascaran pero cuyo dominio no marca nada (`piiUnmarked`). Lo que no es
una propiedad con `pii` (un embedding, un JSON con personas, una firma) se deja fuera de la vista a mano:

```yaml
      entities:
        - name: "*"
        - name: Profiles
          properties:
            - { name: "*" }
            - { name: embedding, exclude: true }
```

!!! note "Propiedades cifradas"
    Una propiedad `pii` leída con `readValue` (una columna cifrada) llega como `null` a una vista que enmascara: la
    máscara se aplica a la columna, no a lo que da `readValue`. No se filtra nada, pero el agente no ve que hay valor.

## Roles propios

Los roles de los agentes son un punto de partida, no un límite:

- **Manda la configuración**: un rol o un usuario de la configuración con el mismo nombre reemplaza al del gateway, y lo
  que se cambia en el IDE queda en su estado, como cualquier otro rol.
- `authorization.agents: false` deja fuera los usuarios y `agent_admin`; `orm.schemas[].authorization.agents: false`
  deja fuera los roles de ese esquema.
- Un rol propio para un agente es un rol como cualquier otro ([Seguridad](../data-gateway/Security.md#roles)): una
  vista de λORM para lo que lee y escribe, y las `actions`, `stages` y `maxRows` del gateway.

```yaml
orm:
  schemas:
    - path: shop
      authorization:
        roles:
          shop.agents.analyst: { maxRows: 500 }                     # menos que el del gateway
          shop.support.agent: { actions: [ script ], stages: [ default ] }
authorization:
  users:
    support-bot: { roles: [ shop.support.agent ], keys: [ { name: bot, value: $SUPPORT_BOT_KEY } ] }
```

En el IDE los roles y usuarios de los agentes llevan la marca *De los agentes de IA (la gateway)*.
