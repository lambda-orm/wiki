# Roles {#roles}

La idea, con un ejemplo y gráficos: [Vistas y roles](../data-gateway/ViewsAndRoles.md). Esta página es la referencia.

Una [vista](Views.md) define **lo que existe** para quien la usa. Un **rol** de la vista define **lo que puede hacer**
con ella:

1. **qué entidades** de la vista puede leer (`read`) y escribir (`write`);
2. **qué filas**: un filtro de las filas que lee (`readExp`) y otro de las que escribe (`writeExp`), con el
   [contexto](Context.md) de quien ejecuta la consulta;
3. **qué propiedades** de cada entidad, y si cada una se lee, se escribe o las dos.

Lo que el rol no nombra **no existe para el rol**, como una entidad que no está en la vista. Las claves están en la
[Definición](SchemaDefinition-Infrastructure.md#role).

El mismo dominio, visto por tres roles de tres vistas:

![El mismo dominio para tres roles: sales.clerk escribe Orders y solo ve las filas de su país; support.agent ve los emails enmascarados y no tiene Products; reports.reader no tiene Customers](images/views-roles.svg)

- **`sales.clerk`**: su vista tiene todo el dominio; el rol escribe `Orders`, lee el resto y solo alcanza los `Customers`
  y `Orders` de su país (`readExp: 'country == context.country'`).
- **`support.agent`**: su vista no tiene `Products` y enmascara el email; el rol solo lee.
- **`reports.reader`**: su vista no tiene `Customers`; el rol solo lee.

Las vistas y los roles de la imagen:

```yaml
infrastructure:
  views:
    - name: sales
      entities:
        - { name: "*" }                                        # todo el dominio
      roles:
        - name: clerk
          entities:
            - { name: Customers, readExp: 'country == context.country' }
            - { name: Orders, write: true, readExp: 'country == context.country' }
            - { name: Products, read: true }
    - name: support
      entities:                                                # sin Products
        - name: Customers
          properties:
            - { name: "*" }
            - { name: email, readExp: 'maskEmail(email)' }
        - { name: Orders }
      roles:
        - name: agent
          entities:
            - { name: "*", read: true }
    - name: reports
      entities:                                                # sin Customers
        - { name: Orders }
        - { name: Products }
      roles:
        - name: reader
          entities:
            - { name: "*", read: true }
```

El país está en el [contexto](Context.md) del usuario. Como `clerk` no tiene `writeExp`, el `readExp` también filtra lo que
escribe: un pedido de otro país es un `AuthorizationError`.

Es el reparto más habitual, no el único: una vista también puede [filtrar filas](Views.md#entities), y un rol también puede
dejar fuera o [enmascarar propiedades](#the-properties-of-a-role).

Un esquema con más roles, uno que extiende a otro y otro que solo ve algunas propiedades:

```yaml
infrastructure:
  views:
    - name: crm
      entities:
        - { name: Companies, childs: true }
        - { name: Customers, childs: true }
        - { name: Locations }
      roles:
        - name: admin
          entities:
            - { name: "*", read: true, write: true }          # todo lo de la vista
        - name: auditor
          entities:
            - { name: Company*, read: true }
        - name: operator
          extends: auditor                                    # lo del auditor, y además escribe
          entities:
            - { name: Companies, write: true }
        - name: company
          entities:
            - { name: Customers, readExp: 'companyId == context.companyId' }
            - { name: Locations, readExp: 'companyId == context.companyId' }
        - name: customer
          entities:
            - name: Companies
              readExp: 'id == context.companyId'
              properties:
                - { name: id, read: true }
                - { name: name, read: true }
            - name: Locations
              readExp: 'customerId == context.customerId'
              writeExp: 'customerId == context.customerId'
```

## Elegir la vista y el rol {#choosing-the-view-and-the-role}

Una consulta nombra los dos, `options.view: 'vista.rol'`:

```ts
await gateway.execute('Customers.map(p => [p.id, p.name])', {}, { view: 'crm.company', context: { companyId: 12 } })
// SELECT ... FROM crm_customers c WHERE c.company_id = $1      ($1 = 12)
await gateway.execute('Customers.delete()', {}, { view: 'crm.company', context: { companyId: 12 } })
// AuthorizationError: the role company of the view crm can't write Customers
```

| `options.view` | Qué se usa |
| --- | --- |
| sin `view`, o `default` | `default.owner`: todo el dominio, sin restricciones |
| `support` (una vista sin roles) | el dominio de la vista, con lectura y escritura sobre todas sus entidades |
| `crm` (una vista con roles) | `ViewError: the view crm requires a role (admin, auditor, operator, company, customer)` |
| `crm.company` | el dominio del rol `company` de la vista `crm` |
| `crm.nobody` | `SchemaError: Role: nobody not found in the view crm` |

- Una vista con roles **exige** un rol (salvo `default`, que es `default.owner`): no hay un acceso "sin rol" que salte
  la autorización. Quien necesita todo usa un rol como `admin` con `"*"`.
- Los nombres de vistas y roles no pueden tener `.`.
- `dgw schema views` (`GET /views`) da las vistas y roles que la credencial puede usar: el nombre completo de cada
  rol (`crm.company`), el nombre de la vista para una vista sin roles.
- Las transacciones y los scripts heredan la vista y el rol; los listeners corren con `default.owner`
  ([Vistas](Views.md#the-whole-api)).
- El [Data Gateway](../index.md) elige `vista.rol` a partir de la credencial o los claims; un cliente solo puede pedir,
  en `options.view`, uno de los que tiene su credencial.

## El dominio de un rol {#the-domain-of-a-role}

Al cargar el esquema, λORM calcula **el dominio de cada `vista.rol`**: el dominio de la vista acotado a lo que el rol
permite. Una consulta con `view: 'crm.company'` se compila contra él:

- una entidad que el rol no lista no está: nombrarla (como raíz, en un `include`, en un filtro por relación) es el
  error de una entidad que no está en la vista, con sugerencias entre las del rol;
- las relaciones hacia una entidad que el rol no lista no existen para el rol;
- una entidad con `properties` en el rol tiene solo esas: "todos los campos" (`Companies`, un `include` sin `map`) son
  esas;
- los metadatos, los tipos y el código generado son los del rol.

## Las entidades de un rol {#the-entities-of-a-role}

| Clave | Descripción |
| --- | --- |
| `name` | Una entidad **de la vista**, o un patrón con `*` (`*`, `Area*`, `*Files`), comparado con las entidades de la vista. |
| `read` | `true`: puede leer la entidad (`select`, y como `include` o join de otra). |
| `write` | `true`: puede escribirla (`insert`, `update`, `delete`, `upsert`, `merge`, `bulkInsert`, `bulkMerge`). |
| `readExp` | El filtro de las filas que lee. Implica `read: true`. |
| `writeExp` | El filtro de las filas que escribe. Implica `write: true`. |
| `properties` | Las propiedades a las que accede el rol, cada una con su `read` y su `write` (y su [`readExp` y `writeExp`](#readexp-and-writeexp-of-a-property)). Sin `properties`, todas las de la vista. |

- **`read` y `write` son independientes:** `write` no da `read`. Un rol que escribe sin leer puede insertar, pero un
  `update`/`delete` con un filtro sobre otras propiedades, o un `upsert`, también necesita `read`.
- **Varias entradas para la misma entidad** (`AreaType*` con `read` y `AreaTypes` con `write`): `read` y `write` se
  suman; `readExp`, `writeExp` y `properties` los da la entrada más específica (el nombre exacto gana a un patrón;
  entre patrones, el más largo). Dos entradas igual de específicas con expresiones distintas son un `SchemaError`.
- Un patrón que no encuentra ninguna entidad de la vista es un `SchemaError`: un nombre mal escrito no queda como un
  permiso silencioso. El rol no puede dar más que la vista.

## Los filtros de las filas: `readExp` y `writeExp` {#the-filters-of-the-rows-readexp-and-writeexp}

Son condiciones sobre las propiedades **del dominio** de la entidad (también las que la vista o el rol ocultan) y el
contexto (`context.x`). Se validan al cargar el esquema, y usan solo propiedades de la entidad y `context` (no
relaciones: el filtro es una condición sobre la fila, en el `WHERE`, sin joins).

| Filtro | Se aplica a | Cómo |
| --- | --- | --- |
| `readExp` | `select` y toda lectura de la entidad: `include`, joins por una relación, filtros por una relación, subconsultas | Se agrega con `&&` al filtro de la sentencia |
| `writeExp` | `update`, `delete` | Se agrega con `&&` al filtro: solo se tocan las filas que lo cumplen |
| `writeExp` | los valores nuevos de un `update` | Una segunda condición en la sentencia, con los valores del `set`: una fila que saldría de él no se actualiza |
| `writeExp` | `insert`, `bulkInsert` | **En memoria**, sobre cada fila a insertar (después de los `default` y `writeValue`); una que no lo cumple es un `AuthorizationError` y no se envía nada (como `WITH CHECK` en PostgreSQL) |

- **`write` sin `writeExp`, con `readExp`:** el filtro de las escrituras es el `readExp`, así un rol que solo ve sus
  filas no puede escribir las de otros por olvidar el `writeExp`. Para escribir sin filtro: `writeExp: 'true'`.
- Se suman al `filter` de la vista y del mapping ([Contexto](Context.md)).
- Un valor del contexto que el filtro necesita y la ejecución no trae es un `ContextError`, no cero filas.
- Viajan como **parámetros**: la sentencia compilada sirve a todos los que usan el rol, y el plan (`dgw plan`) la muestra con los
  filtros ya agregados. Lo que se ve en el plan es exactamente lo que se envía.
- Con un rol, un `update` **por clave** que no toca ninguna fila es un `AuthorizationError` (`can't write that row of
  Orders (or it doesn't exist)`), no un éxito silencioso. **Por clave** es un filtro que compara cada propiedad de la clave primaria con `==`, con un
  parámetro (`p.id == id`) o con un literal (`p.id == 2`, `p.id == "o2"`): las dos formas dan el mismo error. Otro
  filtro (`p.status == "new"`, `p.id != id`) no es por clave: 0 filas, sin error.

## Las propiedades de un rol {#the-properties-of-a-role}

```yaml
- name: Companies
  readExp: 'id == context.companyId'
  properties:
    - { name: id, read: true }
    - { name: name, read: true, write: true }
    - { name: address*, read: true }                # un patrón, como en las entidades
```

- Con `properties`, el rol accede **solo** a esas (entre las que tiene la vista). Las demás no existen para el rol:
  nombrarlas en `map`, `filter`, `sort`, `insert` o `update` es el error de una propiedad que no existe.
- Cada propiedad tiene su `read` y su `write`; sin ellos, toma los de la entidad. Una propiedad con `read` y sin
  `write`, en una entidad que el rol escribe, es **de solo lectura**: nombrarla en un `insert`/`update` es un
  `AuthorizationError`.
- La clave primaria está (para leer) aunque no se liste, salvo que la vista la excluya.
- Las propiedades que el rol no ve siguen recibiendo su `default` y su `writeValue` del dominio en un insert (por
  ejemplo `createdBy: context.username`).

### `readExp` y `writeExp` de una propiedad {#readexp-and-writeexp-of-a-property}

```yaml
- name: Customers
  read: true
  write: true
  properties:
    - { name: name }
    - { name: email, readExp: 'lower(email)', writeExp: 'id == context.customer' }
```

- **`readExp`** de una propiedad en un rol es **la máscara de ese rol**: el valor que lee, una expresión de la fila
  (como el `readExp` de una propiedad en la [vista](Views.md#properties)). Gana sobre la máscara de la vista para ese
  rol; los otros roles leen la de la vista (o el valor). Implica `read: true`.
- **`writeExp`** de una propiedad en un rol son **las filas en que el rol escribe esa propiedad**: una condición, como
  el `writeExp` de la entidad, que se suma solo a las escrituras que nombran la propiedad. Un `update` que escribe
  `email` lleva además `id == context.customer` (sobre la fila actual y sobre los valores nuevos); uno que solo escribe
  `name`, no. Un `insert` que escribe `email` verifica la condición en memoria con la fila nueva. Implica
  `write: true`.
- Lo mismo que con el `writeExp` de la entidad: un `update` por clave que el filtro deja sin filas es un
  `AuthorizationError`, y un `upsert`, `merge` o `bulkMerge` que escribe la propiedad es un `AuthorizationError` (su
  sentencia no puede aplicar el filtro).
- `readExp` con `read: false`, o `writeExp` con `write: false`, es un error al cargar el schema. Agregar propiedades
  nuevas u ocultarlas sigue siendo de la vista.

## `extends` {#extends}

```yaml
- name: auditor
  entities:
    - { name: Customers, read: true }
- name: operator
  extends: auditor
  entities:
    - { name: Customers, write: true }         # Customers: read (del auditor) + write
```

- Un rol extiende a otro **de la misma vista**: primero el padre, completo; después las entradas del hijo. Para cada
  entidad, `read` y `write` se suman, y el `readExp`, el `writeExp` y las `properties` del hijo, si los tiene,
  reemplazan los del padre.
- `read: false` / `write: false` en el hijo **quitan** un permiso que da el padre.
- Un `extends` a un rol que no existe, o un ciclo (`a → b → a`), es un `SchemaError`.

## El permiso de cada operación {#the-permission-of-each-operation}

| Operación | Permiso sobre la entidad | Filtro |
| --- | --- | --- |
| `select` (y `first`, `distinct`, agregados) | `read` | `readExp` |
| `include`, join o filtro por una relación hacia otra entidad | `read` de la otra | `readExp` de la otra |
| `insert`, `bulkInsert` | `write` | `writeExp` en memoria, sobre las filas |
| `update` por clave o con un filtro | `write`; también `read` si el filtro nombra otras propiedades además de la clave, o los valores nuevos usan los actuales (`p.count + 1`) | `writeExp` en el filtro y sobre los valores nuevos |
| `delete` por clave o con un filtro | `write`; también `read` si el filtro nombra otras propiedades además de la clave | `writeExp` en el filtro |
| `upsert`, `merge`, `bulkMerge` | `read` y `write` | Con un filtro de las escrituras (`writeExp`, el `readExp` que lo reemplaza, o el `filter` de la vista) **no se permiten** (`AuthorizationError`): su update por clave pisaría la fila de otro. Use `insert` y `update` |
| `bulkDelete`, `insertConditional` | `write` | El `writeExp` en el filtro: `bulkDelete` elimina solo las filas que el rol puede escribir, y responde cuántas. `insertConditional` no se permite con un filtro de las escrituras: su sentencia no lo puede aplicar |
| `include` en una escritura (los hijos de una composición) | `write` de cada entidad incluida | el `writeExp` de cada una |
| Comandos de stage (`push`, `pull`, `import`, `export`, `drop`, `truncate`) | no con un rol: son de administración | — |

## Errores {#errors}

| Situación | Error |
| --- | --- |
| Una vista con roles, sin rol | `ViewError: the view crm requires a role (...)` |
| Un rol que no existe en la vista | `SchemaError: Role: x not found in the view crm` |
| Una entidad que no está en la vista o en el rol | `ViewError: the entity Devices is not in the view crm` |
| Una acción, una fila o una propiedad que el rol no permite | `AuthorizationError`, con `view`, `role`, `entity`, `action` y, si es una propiedad, `property` |
| Un valor del contexto que un filtro necesita | `ContextError: context.companyId is required by ...` |
| Un rol mal escrito (una entidad, patrón o propiedad que no encuentra nada, una expresión que no compila o usa una relación, un `extends` que no existe o un ciclo, un `.` en un nombre) | `SchemaError` al cargar el esquema |

El gateway responde `ViewError` y `AuthorizationError` con un 403.

## Código generado {#generated-code}

[`dgw build --view crm.customer`](../clients/cli/index.md) genera el `model.ts` y los repositorios **del rol**:
solo sus entidades, propiedades y relaciones, con las propiedades de solo lectura como `readonly`. Cada repositorio usa
la vista y el rol (`constructor (client, options = { view: 'crm.customer' })`) y tiene los métodos que el rol permite:

| El rol con la entidad | El repositorio extiende | Métodos |
| --- | --- | --- |
| lee y escribe | `Repository` | todos (con un filtro de las escrituras, `upsert`, `merge` y `bulkMerge` son un `AuthorizationError`) |
| solo lee | `ReadRepository` | `list`, `distinct`, `first`, `last`, `query` |
| solo escribe | `WriteRepository` | `insert`, `bulkInsert`, `update`, `delete` (por su clave) |

`dgw build --view crm --all-roles` genera el modelo y los repositorios de cada rol de la vista, cada uno en su
carpeta (`domain/admin/`, `domain/customer/`…). Sin `--view`, o con `--view default`, es `default.owner`: el dominio.
`--view crm` en una vista con roles es un error, como `options.view`.

## Rendimiento {#performance}

Todas las vistas y roles se calculan **al cargar el esquema** (y al recargarlo): su dominio, sus permisos y sus
filtros, con `extends`, patrones y `childs` resueltos. Cada `vista.rol` tiene su propia compilación y su caché, y la
sentencia en caché ya tiene sus filtros y ya está autorizada: construirla y verificarla se hace una vez por expresión
y rol, no en cada ejecución. Un rol que puede todo sin filtros (`default.owner`, un `admin` con `"*"`) no se verifica,
así una consulta sin vista cuesta lo mismo que antes.

El filtro de un rol está en toda sentencia de su entidad: sus propiedades (`companyId`, `customerId`…) necesitan un
índice en las tablas grandes.
