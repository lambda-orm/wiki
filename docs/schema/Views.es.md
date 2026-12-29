# Vistas {#views}

La idea, con un ejemplo y gráficos: [Vistas y roles](../data-gateway/ViewsAndRoles.md). Esta página es la referencia.

Una **vista** es una forma de ver el dominio: el mismo esquema, las mismas fuentes y stages, con solo las entidades
que lista, solo algunas de sus propiedades, propiedades nuevas calculadas por una expresión y propiedades leídas a
través de una máscara. Una vista puede tener [roles](Roles.md): qué lee y escribe cada uno, y qué filas. Una expresión
con `options.view` se compila contra **el dominio de su vista** (o de su rol), como si fuera el único. La base de
datos no cambia.

Use una vista para darle a cada tipo de usuario (soporte, analítica, un socio, una API pública) solo los datos que
debe ver, sin un segundo modelo y sin vistas de la base de datos. Las claves de `infrastructure.views` están en la
[Definición](SchemaDefinition-Infrastructure.md#view).

**Un dominio grande, una vista pequeña para cada uno.** El dominio de una organización puede tener cientos de entidades;
quien lo consume no necesita verlas todas. Cada vista muestra solo las entidades y propiedades que importan a su negocio:
ventas ve pedidos y clientes, el almacén ve productos y existencias, y un agente de IA lee solo lo que necesita para su
tarea. Sigue habiendo un solo modelo que mantener.

```yaml
infrastructure:
  views:
    - name: support
      entities:
        - { name: Companies, childs: true }        # Companies y sus hijas (CompanyBranches...)
        - { name: Order* }                         # Orders, OrderDetails...
        - name: Customers
          properties:
            - { name: "*" }                                                 # todas sus propiedades...
            - { name: email, readExp: 'maskEmail(email)' }                  # ...con email enmascarado
            - { name: taxId, exclude: true }                                # ...menos taxId
            - { name: segment, exclude: true, default: '"retail"' }        # oculta, un insert la escribe
            - { name: label, type: string, readExp: 'name + " <" + email + ">"' }   # nueva, solo lectura
```

```ts
await gateway.execute('Customers.map(p => [p.label, p.email])', {}, { view: 'support' })
await gateway.execute('Invoices', {}, { view: 'support' })   // ViewError: the entity Invoices is not in the view support
```

## La vista `default` y su rol `owner` {#the-view-default-and-its-role-owner}

Todo esquema tiene la vista `default` con todas las entidades y, dentro de ella, el rol `owner`, que lee y escribe
todo:

```yaml
infrastructure:
  views:
    - name: default
      entities:
        - { name: "*" }
      roles:
        - name: owner
          entities:
            - { name: "*", read: true, write: true }
```

- Un `pull` que escribe un esquema nuevo la escribe así.
- Si el esquema no la tiene (o escribe `- name: default` sin roles), λORM la **asume**, o la completa, al cargar el
  esquema.
- Una consulta sin `options.view`, o con `view: 'default'`, usa `default.owner`: todo el dominio, sin restricciones.
- Se puede escribir distinta (acotada, o con más roles); escrita con roles, uno tiene que ser `owner`.

## Un archivo propio {#file}

Una vista con sus roles puede ser larga. Con `file`, se guarda en un archivo del workspace, como un proyecto de la
application (data-gateway ≥ 9.38.0):

```yaml
infrastructure:
  views:
    - { name: crm, file: views/crm.yaml }
```

```yaml
# views/crm.yaml
name: crm
description: What the applications of the CRM see
entities:
  - { name: Customers }
  - { name: Order* }
roles:
  - name: company
    entities:
      - { name: "*", read: true }
```

Un esquema cuya vista nombra un archivo que no está, o uno incorrecto, no carga. Un archivo es de una sola vista. En el
[IDE](../ide/Administration.md#views-and-roles), **Archivo propio** en el formulario de la vista la lleva ahí, o la
trae de vuelta.

## Entidades {#entities}

`entities` lista **las entidades que incluye la vista**. Una entidad que no está listada (por nombre, por patrón ni por
`childs`) **no existe** en la vista: toda sentencia sobre ella, un `include` de ella o una relación hacia ella es un
`ViewError`.

```yaml
entities:
  - { name: Countries }                 # una entidad
  - { name: AreaType* }                 # un patrón: AreaTypes, AreaTypeCases, AreaTypeScenes...
  - { name: "*Files" }                  # un patrón: AreaFiles, DeviceFiles...
  - { name: Properties, childs: true }  # Properties y sus entidades hijas
```

| Clave | Descripción |
| --- | --- |
| `name` | Una entidad del dominio, o un patrón con `*` en cualquier parte (`*`, `Area*`, `*Files`). Un `*` solo es todo el dominio. |
| `childs` | `true`: también las **entidades hijas** de las que nombra. |
| `properties` | Las propiedades que incluye, enmascara, oculta o agrega. Sin `properties`, todas las del dominio. |
| `filter` | Las filas de la entidad para todos los roles de la vista: una condición sobre sus propiedades y el [contexto](Context.md). |

Una entidad hija es la de destino de una relación `manyToOne` de la entidad (la colección: `Companies.branches` →
`CompanyBranches`). Por una relación **`composite`** se sigue **recursivamente** (las hijas composite de una hija
composite también entran); por una relación que no es composite, **solo esa entidad** (un nivel). Para incluir las
hijas de una hija que no es composite, se la nombra también con `childs: true`.

Sobre un **patrón**, `childs` incluye las hijas de **cada** entidad que el patrón encuentra:
`{ name: "Case*", childs: true }` trae `Cases`, `CaseScenes`... y las hijas de cada una (con las mismas reglas).

- Varias entradas para la misma entidad (por nombre y por patrón) se suman; sus `properties` y su `filter` los da la
  más específica (el nombre exacto gana a un patrón).
- Un patrón que no encuentra ninguna entidad, o un nombre que no existe, es un `SchemaError`. Un `*` solo sobre un
  dominio sin entidades no lo es: un schema sin entidades carga.
- Las entidades abstractas no se consultan y no hace falta listarlas: la entidad que extiende una tiene sus
  propiedades heredadas.
- Una vista sin `entities` (una que solo tiene `pii` o roles) tiene todas las entidades del dominio.

## Propiedades {#properties}

Sin `properties`, la entidad tiene en la vista todas las propiedades del dominio. Con `properties`, **solo las que
lista** (por nombre o patrón), cada una en uno de estos casos:

| En la vista | Efecto |
| --- | --- |
| Incluida: una propiedad del dominio, o un patrón (`{ name: "*" }` para todas) | La propiedad tal cual |
| No listada | No existe: fuera de "todos los campos"; nombrarla es el error de una propiedad que no existe |
| `exclude: true` | No existe, aunque un patrón la incluya (`"*"` menos `taxId`) |
| `exclude: true` y `default` | Oculta, y todo insert en la vista la escribe con ese valor (o el default del dominio), traigan lo que traigan los datos |
| Una propiedad del dominio con `readExp` | **Enmascarada**: se lee a través de la expresión, también en filtros y ordenamientos ("lo que se ve es lo que se filtra"); se escribe con su valor real |
| Una propiedad nueva con `readExp` (y `type`) | Calculada en la fuente; solo lectura |

La clave primaria y las claves de las relaciones que la vista mantiene están aunque no se listen, salvo que la vista las
excluya por su nombre (`{ name: id, exclude: true }`). λORM sigue usando por dentro una clave excluida, para unir los
includes, pero no la devuelve, ni siquiera la que genera un insert, y una consulta no la puede nombrar. En esa vista son
un error las escrituras que encuentran la fila por su clave (`update()` o `delete()` sin filtro, `upsert`, `bulkMerge`,
`bulkDelete`) y las que incluyen una relación unida por ella. Si una clave es un dato personal, excluye también las claves
que apuntan a ella. Para ocultar una relación, no se incluye la entidad a la que va.

Excluir una clave necesita el gateway 9.50.0 (λORM 0.3.9) o posterior: uno anterior no carga el esquema. Quien se
[suscribe](../data-gateway/Changes.md) a una entidad con la clave primaria excluida no recibe los avisos de las escrituras que llevan claves.

Una propiedad oculta que es
`required` y no tiene `default` hace fallar en la base todo insert en la vista: dele un `default`. Una vista que nombra
lo que no existe, un `readExp` que no compila o un `type` inválido es un `SchemaError` al cargar el esquema.

## Descripciones {#descriptions}

Los enums y sus valores, las entidades, las propiedades y las relaciones tienen `description` en el dominio (vea
[Definición](SchemaDefinition-Domain.md#domain)). Una vista puede darle la suya a una entidad, a una propiedad (por su
nombre) o a una relación (`relations: [{ name, description }]` de la entidad); lo que no dice queda con la del
dominio.

```yaml
domain:
  entities:
    - name: Customers
      description: A company that buys from us
      properties:
        - { name: segment, description: retail, wholesale or partner }
      relations:
        - { name: orders, from: id, entity: Orders, to: customerId, type: manyToOne, description: Its orders, newest first }
infrastructure:
  views:
    - name: support
      description: What the support team sees
      entities:
        - name: Customers
          description: A customer that may call the support team
          properties:
            - { name: "*" }
            - { name: segment, description: Decides the queue of its calls }
          relations:
            - { name: orders, description: The orders it may ask about }
```

El dominio de una vista las tiene, y también los typings del gateway (como JSDoc) y el código de `dgw build`. Una
descripción no cambia nada de una consulta: una vista que solo describe lee y escribe como el dominio, y una
propiedad con `pii` sigue enmascarada. La vista misma y un rol también tienen `description`, pero un rol no describe
sus entidades ni sus propiedades: eso es un `SchemaError`, como la descripción de un patrón o de una relación que no
existe.

## Datos personales (PII) {#personal-data-pii}

Una propiedad del dominio dice qué tipo de dato personal es, y una vista enmascara, hashea o excluye **todas** sin
nombrarlas:

```yaml
domain:
  entities:
    - name: Customers
      properties:
        - { name: email, pii: email }      # maskEmail
        - { name: cardNumber, pii: card }  # maskLeft(x, 4)
        - { name: lastname, pii: name }    # maskRight(x, 1)
infrastructure:
  views:
    - { name: support, pii: mask }
    - { name: analytics, pii: hash }       # con LAMBDAORM_HASH_KEY cuando está definida
    - { name: public, pii: exclude }
```

| `pii` de la propiedad | Máscara de `pii: mask` |
| --- | --- |
| `email` | `maskEmail` |
| `phone`, `card`, `id` | `maskLeft(x, 4)` |
| `name` | `maskRight(x, 1)` |
| otro | `mask` |

Lo que la vista dice de una propiedad gana sobre su `pii`; las claves se mantienen. La vista `default` ve los datos
personales tal como son.

## Funciones de máscara {#mask-functions}

Son funciones del lenguaje de consultas, traducidas a cada motor con el resultado que dan en memoria:

| Función | Resultado |
| --- | --- |
| `mask(x)` | Un cuarto de cada lado visible (3 como máximo), el resto `*`; menos de 4 caracteres, todo `*` |
| `maskLeft(x, n)` / `maskRight(x, n)` | Todo menos los últimos / los primeros `n` |
| `maskEmail(x)` | El primer carácter del usuario y del dominio: `f*****@x.com` |
| `hash(x, key?)` | SHA-256 en hexadecimal; con clave, HMAC-SHA256. Sin clave se traduce en PostgreSQL, MySQL, MariaDB, SQL Server y Oracle; con clave, solo en PostgreSQL (`pgcrypto`). En MongoDB y SQLite es un error al compilar la consulta |

## Roles {#roles}

Una vista puede tener [roles](Roles.md). Entonces una consulta nombra la vista **y** el rol, `options.view: 'vista.rol'`,
y se compila contra el dominio del rol: solo las entidades y propiedades a las que accede, con los filtros de sus
filas.

```yaml
views:
  - name: crm
    entities:
      - { name: Companies, childs: true }
      - { name: Customers }
    roles:
      - name: admin
        entities:
          - { name: "*", read: true, write: true }
      - name: company
        entities:
          - { name: Customers, readExp: 'companyId == context.companyId' }
```

```ts
await gateway.execute('Customers', {}, { view: 'crm.company', context: { companyId: 12 } })
await gateway.execute('Customers', {}, { view: 'crm' })   // ViewError: the view crm requires a role (admin, company)
```

## Toda la API {#the-whole-api}

`options.view` es el nombre de una vista (`support`) o de una vista y un rol (`crm.company`):

| Dónde | Vista |
| --- | --- |
| Una consulta (`execute`, `stream`, `plan`…), por REST, un cliente o dgw | `options.view` (`--view` en dgw), entre las que la credencial puede usar; sin ella, la primera que tiene |
| Una transacción | la de sus `options`; lo que se ejecuta dentro **la hereda** (como el stage y el contexto) |
| Un script | la del script, heredada por sus consultas |
| Un listener | **`default.owner`**, con el stage, el contexto y la transacción de la sentencia que lo dispara: lo que escribe es del esquema, no del rol (un listener de auditoría escribe `AuditLogs` aunque el rol no pueda) |
| Un repositorio | la de sus opciones al crearlo (`new CustomersRepository(gateway, { view: 'crm.company' })`) |

`metadata`, `model`, `parameters`, `constraints` y `plan` reciben `options.view`; `dgw build --view` genera el modelo
y los repositorios de una vista o de un rol (`--view crm.company`, o `--view crm --all-roles` para todos; ver
[Roles](Roles.md#generated-code)). Todas las vistas y roles se calculan al cargar el esquema, no la primera vez que se
usan.

Las vistas que una credencial puede usar, y la que usa por defecto, las da el gateway:

```sh
dgw schema views     # GET /views: the views the credential can use
dgw whoami           # GET /whoami: its view, its views, stage and roles
```

## Lo que una vista no restringe {#what-a-view-does-not-restrict}

- **Quién elige la vista y el rol:** el [Data Gateway](../index.md), a partir de la credencial o los claims: un
  cliente solo puede pedir, en `options.view`, una de las que tiene su credencial.
- **Las acciones de una vista sin roles:** `insert`, `update` y `delete` sobre sus entidades están permitidos. Para
  limitarlas, dele [roles](Roles.md) a la vista.
- **Los comandos de stage** (`push`, `pull`, `import`, `export`, `drop`) trabajan con todo el esquema: son
  de administración, no para quien usa una vista.
- **Las filas:** una vista las ve todas, salvo que su [filtro](Context.md) o el `readExp` de su rol las limite.

## Desde las vistas de exclusión {#from-the-views-of-exclusion}

Hasta λORM 3, una vista listaba lo que **cambiaba**: una entidad no listada estaba, y `exclude: true` la
sacaba. Desde 4.0.0:

| Antes | Ahora |
| --- | --- |
| Una entidad no listada: está | Una entidad no listada: **no está**. Para todas: `{ name: "*" }` |
| `{ name: Invoices, exclude: true }` | No se lista (o `"*"` y se listan las que sí). `exclude` en una entidad es un `SchemaError` que lo explica |
| `properties` con solo los cambios (máscaras, `exclude`, nuevas): las demás propiedades estaban | `properties` es la lista de las incluidas: agregar `{ name: "*" }` para mantener las demás |
| `options.view: 'support'` | Igual, si la vista no tiene roles; con roles, `'support.rol'` |
| `- name: default` sola, o sin la vista `default` | Igual: λORM la asume (o la completa) con `"*"` y el rol `owner` |
| `options.view: 'default'` | Igual: es `default.owner` |
