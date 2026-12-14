# Cambios de los datos y outbox {#changes-of-the-data-and-outbox}

Cada escritura que pasa por λORM se puede anunciar como un **cambio de los datos**: qué entidad cambió, cómo, y las
claves de las filas. Sirve para invalidar una caché, avisar a otros servicios o alimentar un índice de búsqueda. Hay tres
formas, y no todas están todavía en la Data Gateway en Rust:

| Forma | Data Gateway en Rust (9.x) | Data Gateway en Node (archivada) |
| --- | --- | --- |
| [Listeners](#listeners) del schema | sí | sí |
| [Outbox](#outbox): los eventos escritos en `LambdaOrmOutbox` | sí, se escriben | sí, se escriben |
| La entrega del outbox (webhook, Kafka) | todavía no: la sección `outbox` de la configuración se ignora con un aviso | sí |
| [Suscripciones](#subscriptions) (WebSocket, SSE) | todavía no: se rechazan con `501` | sí |

Ver [Cambios de datos](../data-gateway/Changes.md) para las suscripciones y la entrega del outbox tal como las hace la
gateway de Node, y [Todavía no disponible](../data-gateway/Comparison.md#not-yet) para el resto de las diferencias.

## Listeners {#listeners}

Un [listener](../schema/SchemaExample-Listener.md) del schema se ejecuta antes o después de las escrituras que nombra,
dentro de su transacción. Es lo que mantiene al día el stage `insights` en [CQRS](Cqrs.md), y funciona en cualquier
gateway:

```yaml
application:
  projects:
    - name: Shop
      content:
        - name: auditOrders
          type: listener
          on: [insert, update, delete]
          condition: entity == "Orders"
          after: orm.execute("AuditLogs.insert()", { entityName: "Orders", refId: data.id })
```

## Outbox {#outbox}

Cuando los cambios se tienen que entregar aunque el proceso se detenga, declare un **outbox** en el schema: cada cambio
se escribe, **antes del commit y en la misma transacción**, en la entidad `LambdaOrmOutbox`.

```yaml
infrastructure:
  outbox:
    entities: [Orders, Customers]                            # without entities: all of them
    actions: [insert, update, delete]                        # without actions: all of them
    condition: 'action != "delete" || entity == "Orders"'    # an expression over the change
    maxAttempts: 10                                          # default: 10
```

`LambdaOrmOutbox` se agrega al dominio y lo crea `dgw push`; se enruta por el stage como cualquier otra entidad. Un
evento tiene el contenido de un cambio (sin los valores escritos) más su entrega: `status` (`pending`, `done` o
`dead`), `attempts`, `nextAttempt` y `error`.

| Campo | Descripción |
| :-- | :-- |
| `id` | Id del cambio (un ULID). |
| `entity` | La entidad escrita, por ejemplo `Orders`. |
| `action` | `insert`, `update`, `delete`, `upsert`, `bulkInsert`, `bulkMerge` o `bulkDelete`. |
| `keys` | Las claves primarias de las filas, cuando se conocen. |
| `count` | Las filas afectadas, cuando el motor las informa. |
| `source`, `stage`, `view` | Dónde se escribió, y con qué [vista](../schema/Views.md). |
| `actor` | Quién lo hizo (ver [Contexto](../schema/Context.md)). |
| `transaction` | El id de la transacción: los cambios de un commit lo comparten. |
| `time` | Cuándo, en ISO 8601. |

- **Un cambio por sentencia que escribe**: un insert de un pedido con sus detalles es un cambio de `Orders` y uno de
  `Orders.details`.
- **Las claves, nunca los valores escritos** (pueden ser datos personales; quien los necesite los lee, con su vista).
- Un rollback no escribe nada: los eventos están en la misma transacción que los datos.

La gateway de Node entrega los eventos a webhooks o a Kafka (`outbox` en su configuración, ver
[Cambios de datos](../data-gateway/Changes.md#the-outbox)). La gateway de Rust los escribe pero todavía no los entrega.

!!! note
    Con una sola base de datos, el cambio y su evento son atómicos. Con varias fuentes, se confirman como cualquier
    transacción de λORM entre fuentes: una después de la otra.

## Suscripciones {#subscriptions}

Un cliente conectado por WebSocket puede suscribirse a las escrituras de una entidad, o al resultado de una consulta, y
se le avisa cuando cambian: `subscribe` en los clientes de [Node.js](../clients/node/index.md), [Java](../clients/java/index.md),
[Python](../clients/python/index.md) y [Rust](../clients/rust/index.md), y `dgw subscribe`:

```typescript
const gateway = await connect('ws://localhost:8083/northwind', { apiKey: process.env.GATEWAY_KEY })   // transports.webSocket
const { unsubscribe } = await gateway.subscribe({ entity: 'Orders' }, event => console.log(event.action, event.keys))
```

```sh
dgw subscribe --entity Orders
```

Las suscripciones son de la **gateway de Node**: la gateway de Rust las responde con `501` (no implementado). Mientras
no las tenga, use un listener o el outbox, o vuelva a leer lo que cambió.
