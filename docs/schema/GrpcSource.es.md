# Una API gRPC como fuente {#a-grpc-api-as-a-source}

El dialecto **`Grpc`** hace que las entidades de una API gRPC formen parte del dominio: relaciones, `include`,
validaciones, vistas y observabilidad, como con una base de datos. Es la [fuente API REST](HttpSource.md) con otro
transporte: el mismo plan (la clave, los campos por los que filtra la API, el resto en memoria) y las mismas
transacciones, con el `.proto` de la API y los métodos del [AIP de Google](https://google.aip.dev/121).

```yaml
infrastructure:
  mappings:
    - name: main
    - name: billing
      entities:
        - name: Invoices
          mapping: Invoices                        # the resource, in plural: the AIP convention
          grpc: { filters: [status] }              # what the List of the API filters by; the rest, in memory
          properties:
            - { name: id, autoIncrement: true }    # the API generates the key
            - { name: customerId, mapping: customer_id }   # the name of the field in the .proto
  sources:
    - name: billing
      dialect: Grpc
      mapping: billing
      connection:
        url: billing.internal:50051                # host:port
        proto: ./protos/billing/v1/billing.proto   # one or several .proto (includeDirs: where to find their imports)
        service: billing.v1.BillingService
        tls: true                                  # the certificates of the system; without it, a channel without TLS
        metadata: { x-api-key: '${BILLING_KEY}' }
        timeout: 10000
    - name: db
      dialect: PostgreSQL
      mapping: main
      connection: ${CNN_POSTGRES}
  stages:
    - name: default
      sources:
        - { name: billing, condition: 'entity == "Invoices"' }
        - { name: db }
```

Los paquetes `@grpc/grpc-js` y `@grpc/proto-loader` los instala quien usa una fuente `Grpc`, como el driver de una base
de datos (`npm install @grpc/grpc-js @grpc/proto-loader`); sin ellos, el error lo indica.

## Los métodos de una entidad {#the-methods-of-an-entity}

La convención es la de AIP, sobre el servicio de la conexión:

| Sentencia | Método | Pedido |
| --- | --- | --- |
| Una lista | `ListInvoices` | los campos de `filters` comparados con un valor (`{ status: "paid" }`) |
| Por clave | `GetInvoice` | `{ id: 2 }` (el campo de la clave primaria); `NOT_FOUND` es ninguna fila |
| `insert` | `CreateInvoice` | `{ invoice: { … } }`; responde el recurso, con la clave que generó |
| `update` por clave | `UpdateInvoice` | `{ invoice: { id, … }, update_mask: { paths: [los campos que cambia] } }` |
| `delete` por clave | `DeleteInvoice` | `{ id: 2 }` |

Las filas de una lista son la primera lista de la respuesta (`invoices`, antes de `next_page_token`). La clave `grpc`
del mapping de la entidad declara lo que difiere:

| Clave | Descripción | Ejemplo |
| --- | --- | --- |
| `service` | Otro servicio para esta entidad | `billing.v1.InvoiceService` |
| `singular` | El recurso en singular (por defecto, el mapping sin su plural: `Categories` → `Category`) | `Invoice` |
| `list`, `get`, `insert`, `update`, `delete` | Otro método para esa acción | `SearchInvoices` |
| `items` | Dónde están las filas de una lista en la respuesta | `data.invoices` |
| `filters` | Los campos del pedido de la lista por los que filtra la API; el resto del filtro corre en memoria | `[status]` |
| `body` | El campo que lleva el recurso en una escritura (por defecto el singular en snake case: `invoice`, `line_item`); `''` lo manda como el pedido mismo, sin `update_mask` | `invoice` |

Los nombres son los del `.proto`: el `mapping` de cada propiedad es el nombre de su campo. Los enteros de 64 bits
llegan como números y los enums como su nombre. La clave la genera la API: se declara `autoIncrement`, e `insert`
devuelve la clave que respondió la API.

## Qué hace cada sentencia {#what-each-sentence-does}

Lo mismo que en una [fuente Http](HttpSource.md#what-each-sentence-does): un filtro por la clave es un `Get`; uno por
los campos de `filters`, el pedido del `List`; el resto del filtro, el map, el agrupamiento, `having`, el orden y la
página corren en memoria. Un include hace un `Get` por cada clave. Un `update` o `delete` sin la clave en su filtro es
un error. `push`, `drop` y `truncate` no hacen nada en una API.

## Conexión y autenticación {#connection-and-authentication}

| Clave | Descripción |
| --- | --- |
| `url` | La dirección de la API, `host:port`. |
| `proto` | El `.proto` de la API: un archivo o una lista. |
| `includeDirs` | Dónde buscar los imports del `.proto`. |
| `service` | El servicio de las entidades (`package.Service`). |
| `tls` | `true`: un canal con TLS y los certificados del sistema; sin él, un canal sin TLS. |
| `metadata` | La metadata que se envía en cada llamada, con los secretos en variables de entorno. |
| `timeout` | El plazo de una llamada, en milisegundos (por defecto 30000). |
| `auth` | OAuth2 client credentials, enviado como `authorization: Bearer …` y renovado cuando la API responde `UNAUTHENTICATED`. |
| `forward` | Metadata tomada del [contexto](Context.md) de quien ejecuta la consulta. |

`auth` y `forward` son los mismos que en una [fuente Http](HttpSource.md#authentication).

## Transacciones {#transactions}

Como en una fuente Http: dentro de una transacción sus escrituras esperan al commit, que la fuente `Grpc` hace **antes**
que las bases de datos; un rollback no envía ninguna. Un `insert` cuya clave genera la API se envía en el momento,
porque se necesita su respuesta.
