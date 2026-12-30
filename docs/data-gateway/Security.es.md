# Seguridad {#security}

Quién puede usar el gateway y qué puede hacer cada uno se decide en su configuración, una vez, para todos los
transportes. Un **usuario** entra con una clave, un password o el token de un proveedor de identidad, y tiene
**roles**: en cada esquema un **rol de una vista de λORM** (`crm.company`), que decide qué lee y escribe, y en el
gateway los roles de la administración. El gateway agrega a cada rol de λORM lo que λORM no conoce (sus stages, sus
acciones, sus límites), los comprueba antes de que nada llegue a una base de datos, **audita** cada escritura con el
nombre del usuario y pone **límites** a lo que puede ocupar una petición. Esta página explica cada parte.

!!! warning "data-gateway 6.0.0: usuarios y los roles de las vistas de λORM"
    Lo que un usuario lee y escribe lo dice **su rol de λORM** en cada esquema
    (`<schema>.<view>.<role>`, un [rol de una vista](../schema/Roles.md) de su `lambdaORM.yaml`); el gateway agrega
    solo `stages`, `actions`, `maxRows` y `approval` (`orm.schemas[].authorization.roles`). Las claves y los passwords
    son de los **usuarios** (`authorization.users`). Una configuración de 5.0 (roles con `permissions`, `views` o
    `schemas`, claves en los métodos, los nombres viejos de las acciones) detiene el gateway, y el error dice dónde va
    cada cosa. Para pasarla: [abajo](#from-5-0).

## Autenticación {#authentication}

El bloque `authentication` tiene tres niveles: global, por transporte (`transports.<t>.authentication`) y por esquema
(`orm.schemas[].authentication`). El más específico reemplaza a los demás (esquema → transporte → global). Lo aplica
el edge worker antes de que nada llegue al esquema. Dice **cómo** entra un usuario; **quién** puede entrar son los
[usuarios](#users) y los tokens de un [proveedor de identidad](#jwt).

| `adapter` | Toma | El cliente envía |
| --- | --- | --- |
| `none` (por defecto) | nada: un llamador anónimo con todos los permisos de los datos, en el rol `orm.schemas[].view` (por defecto `default`, todo) | nada |
| `local`, `type: apikey` | una clave de un usuario (`header`, por defecto `X-Api-Key`) | `<header>: <key>` |
| `local`, `type: bearer` | una clave de un usuario | `Authorization: Bearer <key>` (y en el subprotocolo del WebSocket) |
| `local`, `type: basic` | el nombre y el `password` de un usuario | `Authorization: Basic <base64(user:password)>` |
| `jwt` | el token de un proveedor de identidad: el usuario y sus roles vienen en sus claims ([abajo](#jwt)) | `Authorization: Bearer <JWT>` |
| `methods` | varios de los anteriores, en orden: tokens para las personas, claves para los servicios ([abajo](#jwt)) | lo que toma cada uno |

```yaml
authorization:
  users:
    reports: { roles: [ northwind.shop.reader ], keys: [ { name: reports, value: $REPORTS_KEY } ] }
    backend: { roles: [ northwind.shop.backend ], keys: [ { name: backend, value: $BACKEND_KEY } ] }
authentication:
  adapter: local
  type: apikey
  header: X-Api-Key
```

- Una clave o un password de un usuario sin su valor (o cuya `$VAR` no está definida) detiene el arranque, y también
  una clave de dos usuarios. El acceso abierto solo es `adapter: none`, escrito a propósito.
- Una clave o un password que no es de un usuario es `401`. Un usuario que se elimina se lleva sus claves y sus
  sesiones.
- Los secretos se comparan en tiempo constante. El secreto nunca viaja a los workers de los esquemas: solo el usuario y
  sus roles.
- Un método `local` tiene solo `adapter`, `type` y `header`: con `keys`, `tokens`, `users`, `value`, `password`,
  `roles` o `context` (como en 5.0) el gateway no arranca; son de los [usuarios](#users).
- Sin credencial (o con una incorrecta) la respuesta es `401` (`{ "error": "Unauthorized", "message": … }`); los
  upgrades de WebSocket se rechazan.
- `/ping`, `/health`, `/metrics`, `/version` (también bajo cada esquema), `/schemas`, `/transports` y la documentación
  (`/openapi.json`, `/doc`, `/api-docs`) no necesitan credencial.
- En `management` (el IDE) la credencial va solo en el login, y cada petición lleva el token de una
  [sesión](Transports.md#sessions): las sesiones se listan, terminan por inactividad y se pueden revocar al instante.
- Ningún transporte responde CORS: un navegador de otro origen no puede llamar al gateway; un backend propio, sí.

## Usuarios {#users}

Los usuarios del gateway están en `authorization.users`, por nombre:

```yaml
authorization:
  roles:                                   # los roles de la administración: lo que no es de un esquema
    admin: { actions: [ roles, observability, persist, schema.admin, session.admin, settings ] }
  users:
    ana:
      roles: [ ilusor.crm.company, northwind.default, admin ]
      context: { companyId: 12 }           # el contexto de λORM de sus peticiones (opcional)
      password: ${ANA_PASSWORD_HASH}       # para entrar con su nombre y password (opcional)
      keys:                                # sus API keys (opcional, una o varias)
        - { name: ana-ci, value: ${ANA_KEY} }
    flavio:
      roles: [ admin, ilusor.* ]           # todas las vistas y roles de ilusor
      password: ${FLAVIO_PASSWORD}
```

| Clave | Qué |
| --- | --- |
| `roles` | sus roles: de cada esquema, uno o varios, como `<schema>.<view>.<role>`; y de la administración (sin punto) |
| `context` | el [contexto](#context) de λORM de sus peticiones; cada variable un texto, un número o un booleano |
| `password` | para entrar con su nombre y password (`basic`, y el login de `management`) |
| `keys` | sus API keys, `{ name, value }`: el nombre es lo que muestran las listas, nunca el valor |

Los nombres de sus roles:

| Qué | Cómo | Ejemplos |
| --- | --- | --- |
| Un rol de un esquema | `<schema>.<view>.<role>`, o `<schema>.<view>` para una vista sin roles | `ilusor.crm.company`, `iot/v1.iot.customer`, `northwind.shop` |
| Todo en un esquema | `<schema>.default`: `default.owner` de λORM, todo el dominio, todos los stages y acciones | `northwind.default` |
| Todos los roles de una vista | `<schema>.<view>.*` | `ilusor.catalog.*` |
| Todas las vistas y roles de un esquema | `<schema>.*` (también `default.owner`) | `ilusor.*` |
| Un rol del esquema en la raíz | `/.<view>.<role>` | `/.crm.company` |
| Un rol de la administración | sin punto | `admin` |

- **El esquema es el prefijo conocido más largo:** con los esquemas `v1` y `v1.2`, `v1.2.default` es de `v1.2`. El
  resto es el `view.role` de λORM, que no permite puntos en el nombre de una vista ni de un rol.
- **Sin un rol en un esquema, el usuario no entra en él** (`403`). Un rol que λORM no tiene en ese esquema es `403`
  ahí, nunca todo el dominio. Un rol de un esquema que el gateway no tiene no da nada (se avisa cuando se lee la
  configuración).
- **Un comodín** lo convierte el esquema en sus roles de λORM (los de su `lambdaORM.yaml`), cada uno con lo que el
  gateway [le agrega](#roles); un rol nombrado aparte conserva lo suyo.
- **Con varios roles en un esquema** el usuario trabaja con uno a la vez ([abajo](#choice)).
- Los usuarios también se crean, cambian y eliminan desde la [administración](Admin.md#roles) (la acción `roles`); los
  passwords y las claves se guardan como hashes, y una clave nueva se muestra una vez.
- `views` en un usuario detiene el gateway: la vista es parte del rol (`roles: [<schema>.<view>.<role>]`).

## Tokens de un proveedor de identidad (JWT / OIDC) {#jwt}

Probado contra Keycloak (sus roles, el contexto por un claim y la rotación de
su clave, en los cinco transportes). Los usuarios traen el token que les da su proveedor de identidad (Keycloak, Auth0,
Entra ID, Cognito, Google…) y el gateway lo verifica sin llamar al proveedor en cada petición:

```yaml
authentication:
  methods:
    - adapter: jwt
      issuer: https://auth.example.com/realms/shop          # iss; sus claves se descubren desde él (OIDC)
      audience: data-gateway                                # aud
      # jwksUri: https://…/certs                            # si el descubrimiento no está
      # jwksHost: issuer                                    # jwksUri es una dirección interna: se pide como el emisor (9.44.0)
      # algorithms: [ RS256, ES256 ]                        # por defecto RS256, ES256, PS256
      # clockTolerance: 30s
      principal:
        name: preferred_username                            # el claim del nombre (por defecto sub)
        roles:
          claim: realm_access.roles                         # una lista, o un texto separado por espacios (como scope)
          # map: { shop_admin: [shop.shop.support, admin] } # los roles del proveedor, por sus propios nombres (9.44.0)
      context:                                              # claim → variable del contexto de λORM
        tenant: tenant_id
        region: address.region
    - adapter: local                                        # los servicios conservan sus claves (las de authorization.users)
      type: apikey
```

- **La firma** se verifica con las claves públicas del emisor (su JWKS, en caché; un token firmado con una clave nueva
  las vuelve a leer), y después el emisor, la audiencia y los tiempos. `secret: $JWT_SECRET` (HS256) en lugar de las
  claves es para desarrollo y pruebas.
- **Quién es:** su nombre (`principal.name`), sus roles (`principal.roles.claim`, por defecto `roles`: los mismos
  nombres que los de un usuario, `[shop.shop.support, admin]`; uno que el gateway no tiene se ignora) y su
  **contexto**: lo que leen los [filtros de filas de los roles](#views), los valores por defecto y las condiciones del
  esquema (`context.tenant`). Un claim puede ser un camino (`address.region`) o un nombre con puntos o una URL, como
  los nombra Auth0 (`https://example.com/roles`).
- **Los roles del proveedor con nombres propios** (9.44.0): algunos no permiten un nombre con puntos, o ya tienen sus
  roles. `principal.roles.map` dice qué es cada uno acá, un rol o una lista:
  `map: { shop_admin: [shop.shop.support, admin] }`. Uno que no está en el mapa se toma con su propio nombre, como sin él.
  Un rol del mapa que el gateway no tiene se ignora: conviene revisar los nombres.
- **Un proveedor al que se llega por una dirección interna** (9.44.0): `jwksUri: http://authgear:3000/oauth2/jwks` con
  `jwksHost: issuer`, para uno que solo responde como su dirección pública: las claves se piden con el `Host` y el
  `X-Forwarded-Proto` del emisor. `jwksHost` también puede ser un host.
- **El token es la única fuente:** no se miran los usuarios de `authorization.users`, ni siquiera uno con el mismo
  nombre. Un token sin un rol para el esquema de la petición es `403` ahí.
- `principal.permissions` y `principal.views` (5.0) detienen el gateway: el claim de los roles es
  `principal.roles.claim`, y la vista es parte de cada rol.
- **`methods`:** decide el primero que reconoce la credencial. Un JWT que falla se rechaza como token, una clave
  incorrecta como clave; ninguno se prueba con el otro.
- **Un token rechazado dice por qué:** `401` con `the token is not valid: expired` (o `issuer`, `audience`,
  `signature`, `algorithm`, `unknown key`, `not yet valid`) y `WWW-Authenticate: Bearer error="invalid_token"`. Un
  emisor que no se puede alcanzar es `503`, no `401`. El token nunca se escribe en los logs, la auditoría ni las trazas.
- **Nada sobrevive al token:** una sesión de `management` termina en su `exp`; una conexión WebSocket o MCP WebSocket
  se cierra con el código `4401`.
- El [cliente Node](../clients/index.md) toma el token como una función, para renovarlo; el [IDE](../ide/Connections.md) lo toma
  como un token Bearer.

## Los roles de un esquema {#roles}

Qué ven tres roles del mismo dominio, en una imagen: [Roles](../schema/Roles.md).

Un rol de un esquema es un rol de una [vista](../schema/Views.md) de λORM, definido en su
`lambdaORM.yaml` (`infrastructure.views[].roles`, [Roles](../schema/Roles.md)): **λORM decide** qué entidades,
propiedades y filas lee y escribe ([abajo](#views)). Lo que λORM no conoce, el gateway se lo agrega en
`orm.schemas[].authorization.roles`, por su nombre en λORM:

```yaml
orm:
  schemas:
    - path: ilusor
      authorization:
        roles:
          crm.company:                     # un rol de λORM: view.role
            stages: [ default ]            # el primero, el de quien no elige; '*' todos los del esquema
            actions: [ approve ]
            maxRows: 5000
          crm:                             # una vista: cada uno de sus roles sin una entrada propia
            stages: [ default, reporting ]
          iot.customer:
            stages: [ default ]
            approval: writes
```

| Clave | Qué | Sin ella |
| --- | --- | --- |
| `stages` | los stages que puede usar; el primero, el de quien no elige; `'*'` todos los del esquema | el stage del esquema (`orm.schemas[].stage`, o su primero) |
| `actions` | las [acciones](#permissions) del esquema que puede hacer (`script`, `stage.import`, `domain.write`…) | ninguna |
| `maxRows` | el máximo de filas que puede traer una lectura (`options.maxRows`: menos, nunca más); en toda lectura, una más es `422 TooManyRowsError` | sin límite |
| `maxTotalRows` | (9.51.0) el máximo de filas que una lectura puede traer de las bases de datos, sumando las de todos sus includes (`options.maxTotalRows`: menos, nunca más); una más es `422 TooManyRowsError`, y el resto no se lee | sin límite |
| `maxBytes` | (9.51.0) la respuesta más grande, medida como JSON sea cual sea su formato: bytes, o `512KB`, `1MB`; más es `413 ResponseTooLargeError` | sin límite |
| `maxQueriesPerMinute` | (9.51.0) las consultas que cada usuario puede ejecutar en un minuto (1 a 100 000), por todos los transportes juntos; una más es `429 TooManyQueriesError`, con `Retry-After` | sin límite |
| `timeout` | (9.51.0) el tiempo máximo de una consulta: ms, o `500ms`, `10s`, `1m`; más es `504 TimeoutError`. Nunca más que `server.timeout` | `server.timeout` |
| `approval: writes` | sus escrituras [esperan a una persona](#approvals) | no esperan |

- **Los límites son del usuario.** Con varios roles en el esquema, cada límite es el menos restrictivo de ellos, trabaje
  con el rol que trabaje; si uno de sus roles no lo tiene, no hay límite. `default.owner` no tiene ninguno. `whoami` los
  dice.
- **Qué cuenta como una consulta:** `execute` (también en streaming y en una transacción), una consulta con nombre, un
  procedimiento, un script (una, ejecute lo que ejecute adentro) y una exportación, cuyas filas también tienen los demás
  límites. No cuentan un plan, el esquema ni los avisos de cambios. La cuenta está en la memoria de cada gateway: con
  varias instancias, cada una lleva la suya.
- **`maxRows` o `maxTotalRows`:** 1000 clientes con sus pedidos y las líneas de cada uno son 1000 filas para el primero y
  decenas de miles para el segundo. Una fila que comparten muchos (el proveedor de muchos productos) cuenta cada vez que
  se lee, no cada vez que se muestra.
- **`maxBytes`** no se aplica a las escrituras. En streaming, y en el formato binario de una lectura grande, el error llega
  después de algunas filas. Un script o un procedimiento que lo supera ya se ejecutó: lo que escribió queda escrito.
- **`timeout`** también cuenta en streaming, desde que empieza hasta su última fila. Cuando se cumple, PostgreSQL, MySQL,
  MariaDB, SQL Server y Oracle la terminan también en la base de datos (Oracle, una que espera un bloqueo, solo cuando el
  bloqueo se libera, y no escribe nada); en otras puede seguir un rato.
- **`maxRows` vale para toda lectura** (antes, solo entre fuentes): la base de datos trae como mucho
  `maxRows + 1` filas y una más es `422 TooManyRowsError` (`details: { entity, maxRows }`), nunca un corte en silencio.
  Una lectura de un rol así que antes de 8.2.0 respondía todas las filas ahora responde `422`: pida una página
  (`.page(1, n)`).
- **Por `view.role` o por vista:** la entrada de una vista es para cada uno de sus roles sin una propia. No se mezclan:
  la más específica reemplaza a la otra.
- **`default` (`default.owner`) tiene todo:** todos los stages, todas las acciones del esquema, sin límites. No se
  configura (`authorization.roles.default` es un error), así que un esquema descubierto en el workspace ya tiene quién
  puede hacer todo. Quien crea un esquema desde la administración (`schema.admin`) recibe `<schema>.default`.
- Una entrada que no es un rol de λORM del esquema se avisa al cargar (el `lambdaORM.yaml` puede cambiar después); no
  da nada.
- `read` y `write` no son acciones: vienen del rol de λORM. Un rol de un esquema no da nada en otro esquema; un rol de
  la administración no da datos de ningún esquema.
- `orm.schemas[].authorization.permissions`, y `permissions`, `views`, `schemas`, `scope` o `locked` en un rol (5.0),
  detienen el gateway, diciendo dónde va cada cosa.

| | Rol de un esquema | Rol de la administración (`authorization.roles`) |
| --- | --- | --- |
| Se da como | `ilusor.crm.company` | `admin` |
| Qué hace con los datos | el rol de λORM (`lambdaORM.yaml`) | nada |
| `stages`, `maxRows`, `maxTotalRows`, `maxBytes`, `maxQueriesPerMinute`, `timeout`, `approval` | `orm.schemas[].authorization.roles` | — |
| `actions` | las del esquema | las del gateway: `roles`, `observability`, `persist`, `schema.admin`, `session.admin`, `settings` |

## Lo que decide λORM {#views}

En cada petición el gateway le da a λORM el rol con que trabaja (`options.view`: `crm.company`), y λORM lo verifica
al armar cada sentencia: lo que existe para el rol (su dominio), la acción sobre cada entidad (también las unidas),
cada propiedad, los filtros de filas (`readExp`, `writeExp`, que `plan` muestra en la sentencia) y las escrituras fuera
del `writeExp`. Antes de ejecutar una consulta el gateway verifica, con lo que el rol lee y escribe por entidad, la
acción de cada sentencia e `include`: así un `403` llega antes de encolar, pedir una aprobación o abrir una
transacción, con todo lo que falta (`"ana" may not write Customers (crm.company, stage default)`).

| Error de λORM | Status | Lo que ve el cliente |
| --- | --- | --- |
| `AuthorizationError` | `403` | `details`: `view`, `role`, `entity`, `action`, `property`, y el mensaje (`the role company of the view crm can't write Customers`); nunca el filtro |
| `ViewError` | `403` | la entidad que no existe para el rol |
| `ContextError` | `400` | la variable del contexto que falta |

- **Todo lo que describe el esquema muestra el dominio del rol:** `/schema`, `/domain`, `/entities`, `/typings`, la
  búsqueda, lo que MCP le dice a un agente, el IDE. Lo que el rol no tiene no está.
- Un update por clave con un literal (`.filter(p => p.id == 2)`) de una fila fuera del `writeExp` es un `403`, como con
  un parámetro (λORM 5).
- Un script no se clasifica: necesita la acción `script`, y cada consulta que ejecuta va en el rol de la petición.
- Los comandos de un stage (`push`, `drop`, `export`, `import`, `migrate`, `seed`) no son de un rol de λORM: trabajan
  con todo el esquema y necesitan su acción (`ddl`, `destructive`, `stage.export`, `stage.import`) en ese stage.
  `export` no es una lectura: copiaría las filas que el rol no ve.

## El rol y el stage de una petición {#choice}

En cada esquema un usuario trabaja con **uno** de sus roles de λORM y un stage de ese rol:

1. **El rol:** el que pide la petición (`options.view`, uno de los suyos); si no, el que eligió su sesión de
   `management`; si no, el primero de sus roles **por nombre** (`crm.auditor` antes que `crm.company`; `default.owner`
   como `default`). Un `options.view` que no es uno de sus roles no cambia nada.
2. **El stage:** el que pide la petición (`options.stage`) si su rol lo tiene, si no `403`
   (`"ana" may not use the stage "staging" (default)`); sin pedirlo, el que eligió su sesión si su rol lo tiene, si no
   el primero de su rol.
3. **El contexto:** el de su identidad, y las claves que eligió el cliente, verificadas ([abajo](#context)).
4. **Las acciones:** las de su rol en ese stage, y las de sus roles de la administración.

- **Una sesión de `management`** (el IDE) elige por esquema: `PUT /sessions/current/schemas/{schema}` con
  `{ view, stage }` (la ruta en un segmento: `iot%2Fv1`, `~` la raíz). Un rol que no es suyo es `403`; `{}` olvida la
  elección. Vale para todo lo que la sesión le pide a ese esquema (consultas, dominio, typings, comandos) hasta que la
  cambia o termina ([Sesiones](Transports.md#sessions)).
- **`GET /whoami`** dice el rol y el stage con que trabaja (`view`, `stage`), los que puede elegir (`views`,
  `stages`), lo que su rol lee y escribe por entidad (`access`) y su `maxRows` ([REST](Rest.md#state-of-a-schema));
  **`GET /admin/me`** (de `management`, cualquier credencial sobre sí misma) lo mismo para cada esquema
  ([Administración](Admin.md#access)).

| ana (`ilusor.crm.company`, `northwind.default`) | Pide | Rol | Qué |
| --- | --- | --- | --- |
| en `ilusor` | ningún stage | `crm.company` | el stage `default`; las entidades de `crm.company` con su `readExp` (`companyId == 12`); la acción `approve` |
| en `northwind` | ningún stage | `default` | todo |
| en `iot` | cualquier cosa | — | `403`: ningún rol en `iot` |
| en `ilusor` | el stage `staging` | `crm.company` | `403`: su rol no lo tiene |

## El contexto {#context}

El contexto de λORM de una petición (lo que leen los `readExp` y `writeExp` de los roles, los filtros de las vistas,
los valores por defecto y `writeValue`) es el de **quien llama**: el `context` de su [usuario](#users), o los claims de
su [token](#jwt). Un `default: context.username` del esquema (un abstracto `Audited` con `createdBy`, por ejemplo) se
llena con él, y un cliente no puede reemplazarlo: su `options.context` se descarta, salvo las claves que el esquema le
deja elegir.

**Las claves que elige el cliente**: algunas claves son de cada petición, no de la identidad. En `iot`
de Ilusor un usuario trabaja sobre **una** ubicación a la vez, que elige él. El gateway la toma de `options.context`
**solo si el esquema la declara** y **solo si se verifica**:

```yaml
orm:
  schemas:
    - path: ilusor
      authorization:
        context:
          locationId:
            query: >-
              Locations.filter(p => p.id == value
                && (p.customerId == context.customerId || p.installatorId == context.installatorId)).map(p => p.id)
            ttl: 60          # segundos que se guarda su respuesta (por defecto 60; 0, no se guarda)
```

- El cliente la envía en `options.context.locationId`, igual en todos los transportes y en los [clientes](../clients/index.md).
- Todo lo demás de `options.context` se descarta, y una clave declarada que la identidad ya trae conserva la de la
  identidad.
- `query` es una expresión de λORM con `value` (lo que envió el cliente) y `context` (el de la identidad), ejecutada
  como `default.owner` en el stage de la petición: con alguna fila el valor es del usuario; sin filas, `403`
  (`"ana" may not use the context locationId = 7`). Un valor que no es un texto ni un número es `400`.
- Su respuesta se guarda `ttl` segundos, por esquema, stage, usuario, clave, valor y contexto de la identidad.
- Sin el valor la clave falta en el contexto: si el rol la lee, λORM responde `ContextError` (`400`).

## Desde la 5.0 {#from-5-0}

| 5.0 | 6.0.0 |
| --- | --- |
| `keys`, `tokens` o `users` en un método `local`, cada uno con sus `roles` y `context` | un usuario de `authorization.users` con sus `roles`, `context`, `password` y `keys`; el método conserva `adapter`, `type` y `header` |
| un rol de `authorization.roles` con `permissions` y `views` | un rol de una vista en el `lambdaORM.yaml` (`infrastructure.views[].roles`), y el usuario con `roles: [<schema>.<view>.<role>]` |
| `schemas`, `stages`, `maxRows`, `approval` de un rol | `orm.schemas[].authorization.roles.<view.role>` (o `.<view>`): `stages`, `actions`, `maxRows`, `approval` |
| los permisos de la administración en un rol | las acciones de un rol de `authorization.roles` (`roles`, `observability`, `persist`, `schema.admin`, `session.admin`, `settings`), o de un rol de un esquema |
| `principal.permissions.claim` de un método `jwt` | `principal.roles.claim`: el claim nombra `<schema>.<view>.<role>` y los roles de la administración |
| `schemaRead` | `config.read`, `domain.read`, `infrastructure.read`, `application.read`, `state.read` o `sourceCode.read` |
| `schemaWrite` | `config.write`, `domain.write`, `infrastructure.write` o `application.write` |
| `build` | `sourceCode.write` |
| `stageImport`, `stageExport`, `schemaAdmin`, `workbenchWrite`, `sessionAdmin` | `stage.import`, `stage.export`, `schema.admin`, `workbench.write`, `session.admin` |
| `locked`, `scope: any` en un rol; `authorization.stages: open` | ya no existen: todo se puede cambiar desde la administración (`roles`); los stages son los de cada rol |
| vistas con `exclude: true` en una entidad | vistas que listan lo que incluyen ([Vistas](../schema/Views.md)); sus roles dicen qué lee y escribe cada uno |
| un cliente que lee una propiedad esperando `null`, `""` o `[]` | las pide con `includeNull` / `includeEmpty` ([REST](Rest.md#execute)) |

El gateway se detiene ante una clave o un nombre viejo, diciendo el nuevo.

### Desde 4.x {#from-4x}

Una configuración de 4.x pasa primero al modelo de 5.0.0 (su [registro de cambios](CHANGELOG.md#500): cada conjunto de
permisos de una clave pasó a ser un rol, y la clave lo nombraba), y después como arriba.

## Acciones {#permissions}

`read` y `write` vienen del rol de λORM: una petición tiene `read` (o `write`) cuando su rol lee (o escribe) alguna
entidad, y cada consulta se verifica entidad por entidad ([arriba](#views)). Las demás son **acciones**, nombradas como
`resource.action`: de un rol de un esquema (sus `actions`) o de un rol de la administración.

| Acción | De un rol de | Permite |
| --- | --- | --- |
| `script` | un esquema | scripts (`POST /script`, `orm_execute_script`, `query.script`): un script puede hacer cualquier cosa dentro, por eso es una acción propia |
| `queue` | un esquema | `execute-queued` (y `write` sobre lo que escribe la consulta) |
| `transaction` | un esquema | las [transacciones interactivas](../usage/Transaction.md) (`POST /transactions`, `transaction.begin`, `transaction_begin`) |
| `call` | un esquema | los procedimientos y funciones de las bases que declara el esquema (`POST /call/{name}`, `procedure.call`, `orm_call`) |
| `metadata.read` | un esquema | la [metadata](Rest.md#metadata) completa de una consulta: sus sources, el mapping, las expresiones que leen y escriben cada campo y los filtros de su view (`POST /metadata`, `query.metadata`, `orm_metadata`) |
| `stage.export` | un esquema | exportar un stage (todas las filas, no las de un rol de λORM) |
| `export` | un esquema | (9.48.0) dejar las filas de una consulta en [archivos de un storage](Rest.md#exports); también necesita `read` |
| `stage.import` | un esquema | importar un stage; los comandos `import` y `seed` |
| `ddl` | un esquema | cambiar la estructura de las bases de un stage (`push`, `drop`, `migrate`) |
| `destructive` | un esquema | con `ddl`, un push o una migración que pierde datos (`allowDestructive`) |
| `backup` | un esquema | (9.45.0) ver, empezar, detener, reanudar y cancelar los [backups](Rest.md#backups) de los sources y de los [stages](Rest.md#stage-backups) de sus roles; borrar uno necesita también `destructive` |
| `restore` | un esquema | (9.45.0) restaurar un backup en un source; reemplazar las tablas que ya tiene, o aceptar uno sin firma, necesita también `destructive` |
| `approve` | un esquema | aprobar o rechazar las [escrituras que esperan](#approvals), nunca las propias |
| `workbench.write` | un esquema | guardar consultas, scripts, diagramas, paneles y tests de performance en los workspaces, sin tocar el esquema |
| `config.read` / `config.write` | un esquema | el `lambdaORM.yaml` entero, su validación, su historial y las herramientas `admin_*` de MCP / reemplazarlo, `pull`, `introspect`, `incorporate`, y el nombre y la descripción del esquema |
| `domain.read` / `domain.write` | un esquema | su sección `domain` (entidades, abstracts, enums) / cambiarla |
| `infrastructure.read` / `infrastructure.write` | un esquema | su sección `infrastructure` (mappings, sources, stages, vistas y sus roles, las variables de sus conexiones, el outbox) / cambiarla |
| `application.read` / `application.write` | un esquema | su sección `application` / cambiarla |
| `state.read` | un esquema | los archivos de `data/` |
| `sourceCode.read` / `sourceCode.write` | un esquema | los archivos de `src/` / generar ahí el código del dominio (`build`) y eliminarlo |
| `roles` | la administración | los [usuarios y los roles](Admin.md#roles), y quién puede entrar (`/admin/access`, `/admin/scopes`) |
| `observability` | la administración | la [observabilidad](Admin.md#observability) |
| `persist` | la administración | [dónde se guarda el estado](Admin.md#persist) |
| `schema.admin` | la administración | crear y eliminar workspaces |
| `settings` | la administración | (9.47.0) los [settings](Admin.md#settings), los storages y de dónde sale el valor de las variables; con `roles`, la configuración entera |
| `session.admin` | la administración | listar todas las [sesiones](Transports.md#sessions) de `management` y revocar las de otros usuarios (sin ella, un usuario ve y cierra solo las suyas) |

- Un `.write` da su `.read`. Con algún `.read` el esquema se ve en el explorador del IDE; el `lambdaORM.yaml` entero
  solo con `config.read` (sin ella, las secciones que puede leer).
- `'*'` (entre comillas en el YAML: `*` solo es un alias) es todas las acciones de su tipo de rol, y `<prefix>.*` las
  que empiezan así (`config.*`, `stage.*`). Uno que no nombra ninguna es un error.
- Los nombres de antes de 6.0.0 (`schemaRead`, `schemaWrite`, `build`, `stageImport`, `stageExport`, `schemaAdmin`,
  `workbenchWrite`, `sessionAdmin`) detienen el gateway, diciendo el nuevo; también una acción del otro tipo de rol,
  diciendo dónde va.
- La autorización ocurre en el worker del esquema, antes de ejecutar nada, igual para REST, MCP y WebSocket.
- Sin la acción: `403` en REST, `status: 403` en WebSocket, `isError: true` en MCP, con el mensaje
  `the credential "reader" does not have the "script" permission`; sin el acceso a una entidad,
  `"reader" may not write Products (shop.reader, stage default)`.
- `GET /whoami` responde el nombre del usuario, su rol aquí, sus acciones (`permissions`) y lo que puede elegir, nunca
  su secreto.
- Ningún usuario tiene una acción por sí mismo: son las de sus roles (`default`, todas las del esquema; el anónimo de
  `adapter: none`, las de los datos: `read`, `write`, `script`, `queue`, `stage.export`, `stage.import`,
  `transaction`, `call`, `metadata.read`).

## Escrituras que esperan a una persona {#approvals}

!!! warning "Todavía no disponible"
    El gateway todavía no tiene aprobaciones: `approvals` responde `501`. Lo que sigue describe cómo están pensadas.

Un agente puede proponer cambios sin hacerlos solo: su escritura espera hasta que una
persona la apruebe.

```yaml
mcp:
  approval: writes           # every write by MCP waits (also per schema)
  approvalExpires: 1h        # one nobody decides expires
orm:
  schemas:
    - path: shop
      authorization:
        roles:
          shop.agent: { approval: writes }        # sus escrituras esperan, en todo transporte
          shop.ops:   { actions: [ approve ] }
authorization:
  users:
    agent: { roles: [ shop.shop.agent ], keys: [ { name: agent, value: $AGENT_KEY } ] }
    ops:   { roles: [ shop.shop.ops ],   keys: [ { name: ops,   value: $OPS_KEY } ] }
authentication:
  adapter: local
  type: apikey
```

- La escritura responde al instante `{ "approval": "…", "status": "pending", "expiresAt" }` (REST: `202`); todavía no
  cambió nada. Un script siempre espera (puede escribir); una escritura encolada no puede esperar (`403`).
- Quien la pidió ve su estado con la herramienta MCP `approval_status`, `GET /{schema}/approvals/{id}` o
  `approvals.status`: `pending`, `done` (con su resultado), `failed`, `rejected` (con el motivo) o `expired`.
- Quien tiene `approve` las lista con las sentencias que correría cada una y las aprueba o rechaza, en la
  [administración](Admin.md#since-4-3-0) o el [IDE](../ide/Connections.md#approvals); **nunca la propia**. Aprobada,
  corre una vez como quien la pidió (su rol, su contexto) y queda auditada con `approvedBy`.
- Viven en el [estado del gateway](Admin.md#persist) (el SQLite del volumen, o una base de datos), compartido por sus
  réplicas.

## Auditoría {#audit}

Cada operación que modifica datos, o puede hacerlo, deja una entrada de auditoría: una línea JSON con `"type": "audit"` en la salida
estándar, para que el recolector de logs (Loki, ELK, CloudWatch, …) pueda separarla, y, con un
[endpoint OTLP](Operations.md#opentelemetry), un log record `audit` enlazado a la traza de su petición.

| Operación | Se audita |
| --- | --- |
| `execute` | cuando alguna sentencia no es un `select`: en cada transporte, una [consulta con nombre](Rest.md#named-queries) (con su `name`) y en una transacción interactiva (con su `transaction`) |
| `executeScript` | siempre (también en una transacción) |
| `stageImport` | siempre (`POST /{schema}/stages/{stage}/import`, `stage_import`), con su `stage` y sus `entities` |

Los comandos `push`, `drop` e `import` de la [administración](Admin.md#the-commands) quedan en sus jobs; las sesiones
de `management` (login, logout) y la cola (`executeQueued`) todavía no se auditan.

```json
{ "type": "audit", "time": "2026-11-17T14:03:22.114Z", "schema": "iot/v1", "transport": "mcpHttp",
  "credential": "agent", "operation": "execute", "actions": ["insert"], "entities": ["Devices"],
  "query": "Devices.insert()", "rows": 1, "durationMs": 42, "result": "ok",
  "traceId": "4bf92f3577b34da6a3ce929d0e0e4736", "spanId": "53995c3f42cd8ad8" }
```

- Se escribe después de la ejecución, también cuando falla (`"result": "error"` con el mensaje).
- `traceId` y `spanId` son los de su petición: la auditoría, el log y la traza de una escritura se encuentran juntos.
- Una [consulta con nombre](Rest.md#named-queries) se audita con su `name`: el que dice su firma, `[namespace.]name`.
- Contiene el nombre del usuario (`credential`), nunca su secreto. Los parámetros (`data`) solo se añaden con
  `audit.includeData: true`, porque pueden contener datos personales. `audit.enabled: false` la desactiva.

## Límites {#limits}

| Límite | Clave | Cuando se alcanza |
| --- | --- | --- |
| Peticiones por ventana y dirección del cliente (`http`, `mcpHttp`) | `rateLimit.windowMs`, `rateLimit.max` (todavía no disponible; 600 por 30 s; `0` = desactivado); detrás de un balanceador, `transports.<t>.trustedProxies` | `429` |
| Operaciones simultáneas por esquema | `server.maxConcurrent` (todavía no disponible) | `429` con `Retry-After` (MCP: `isError`; WebSocket: `status: 429`) |
| Tiempo de una operación | `server.timeout` | `504 TimeoutError`, la operación se abandona |
| Tamaño de un cuerpo | `server.requestBodySize` | `413` |
| Tamaño de una respuesta | `server.maxResponseBytes` | `413`: usar `.page(1, n)` o agregar en la consulta (se comprueba mientras se serializa) |
| Filas de una lectura | el `maxRows` del [rol](#roles), `options.maxRows` | `422 TooManyRowsError` (`details: { entity, maxRows }`) |
| Filas de una lectura con sus includes | el `maxTotalRows` del [rol](#roles), `options.maxTotalRows` | `422 TooManyRowsError` (`details: { entity, maxTotalRows }`) |
| Tamaño de una respuesta, por rol | el `maxBytes` del [rol](#roles) | `413 ResponseTooLargeError` (`details: { maxBytes }`) |
| Consultas de un usuario en un minuto | el `maxQueriesPerMinute` del [rol](#roles) | `429 TooManyQueriesError` con `Retry-After` (`details: { maxQueriesPerMinute, retryAfter }`) |
| Tiempo de una consulta, por rol | el `timeout` del [rol](#roles) | `504 TimeoutError` (`details: { timeout }`) |
| Scripts | `scripts.maxLength`, `timeoutMs`, `maxIterations` | `413 ScriptTooLongError` (longitud) o un error del script |
| Filas de un resultado para MCP | `mcp.maxRows` | se corta, con una indicación ([MCP](Mcp.md#results-and-errors)); `orm_execute` no lee el resto |
| Filas y tiempo de una [consulta con nombre](Rest.md#named-queries) | `orm.schemas[].queries.<name>.maxRows` / `timeout` | `422 TooManyRowsError` (`details: { query, maxRows }`) / `504` |

## Errores {#errors}

Una petición fallida responde un status que un cliente puede mapear y un cuerpo JSON:

```json
{
  "error": "ExecutionError",
  "code": "23505",
  "message": "ERROR: duplicate key value violates unique constraint \"device_types_pkey\" …"
}
```

| Campo | Significado |
| --- | --- |
| `error` | el nombre del error: `ExecutionError`, `ValidationError`, `ForbiddenError`, `AuthorizationError`, `ScriptDisabledError`, … |
| `code` | el código de error de la base de datos cuando lo hay (SQLSTATE de Postgres como `23505`, `ER_DUP_ENTRY` de MySQL) |
| `message` | el mensaje |
| `suggestions` | para un nombre de la consulta que no existe, los más cercanos: `[{ "name": "nme", "didYouMean": ["name"] }]` |
| `details` | lo necesario para seguir: lo que el rol de λORM no puede hacer (`AuthorizationError`); el límite de filas que se pasó (`TooManyRowsError`: `entity` o `query`, `maxRows`); en la administración, los problemas de un esquema inválido, lo que hay ahora tras un conflicto. También cuando la petición corrió en un worker del esquema |

| Status | Causa |
| --- | --- |
| `400` | una consulta o un modelo inválidos (`ValidationError`, `SchemaError`, `SintaxisError`, `LanguageError`), una violación de not null o de check, datos inválidos (Postgres `22xxx`); un valor del contexto que un filtro necesita y la identidad no trae (`ContextError`, `details.variable`) |
| `401` | sin credencial, o con una incorrecta (un token dice por qué: `expired`, `audience`…); en `management`, sin sesión o con una vencida o revocada |
| `403` | el usuario no tiene un rol en el esquema, o a su rol le falta la acción o el stage; scripts deshabilitados; lo que su rol de λORM no puede hacer (`AuthorizationError`, `details.view`, `role`, `entity`, `action`, `property`) o no tiene (`ViewError`, `details.view`, `details.entity`); una clave del contexto elegida por el cliente que no es suya |
| `404` | un nombre que el esquema no tiene (una entidad, enum, source, mapping, stage), un esquema no expuesto en ese transporte, una ruta desconocida |
| `409` | una violación de clave única o foránea (Postgres `23505`, `23503`; MySQL `ER_DUP_ENTRY`, `ER_NO_REFERENCED_ROW_2`, `ER_ROW_IS_REFERENCED_2`); en la administración, un workspace ocupado, un comando en curso o sin su vista previa, un `push` que puede perder datos sin `allowDestructive` (`DestructiveChangeError`, `details.changes`) |
| `412`, `428` | administración: alguien lo cambió desde que se leyó; una escritura sin la versión que cambia |
| `413` | un cuerpo, una respuesta o un script demasiado grandes; una respuesta que supera el `maxBytes` de su rol (`ResponseTooLargeError`) |
| `422` | administración: el esquema no sería válido (`details.issues`, cada uno en su línea), una función o un script de un [proyecto](Admin.md#projects) no pasó sus tests (`FunctionTestsError`, `details.tests`) o el esquema no inicia con un cambio (`SchemaStartError`); una consulta entre sources con más filas de las que puede traer a memoria (`CrossSourceError`); una lectura por encima del `maxRows` o del `maxTotalRows` de su rol, o del `maxRows` de una consulta con nombre (`TooManyRowsError`); una [lectura en streaming](Rest.md#streaming) de una escritura o de una consulta que λORM resuelve en memoria (`StreamNotSupportedError`) |
| `429` | límite de tasa, demasiadas operaciones simultáneas en el esquema, o más consultas por minuto de las que permite su rol (`TooManyQueriesError`) |
| `503` | el esquema no está `ready` (`SchemaUnavailableError`: arrancando, en error, reiniciándose); una source que el gateway no alcanza, o cuya variable de conexión no está definida (`ConnectionError`); el emisor de los tokens no se puede alcanzar |
| `504` | la operación tardó más que `server.timeout`, o que el `timeout` de su rol (`TimeoutError`) |
| *n* | un script ejecutó `throw { status: n, message }` (400–599) |
| `500` | cualquier otro caso |
