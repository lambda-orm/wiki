# Mudanças dos dados e outbox {#changes-of-the-data-and-outbox}

Cada escrita que passa pelo λORM pode ser anunciada como uma **mudança dos dados**: qual entidade mudou, como, e as
chaves das linhas. Serve para invalidar um cache, avisar outros serviços ou alimentar um índice de busca. Há três
formas, e nem todas estão ainda no Data Gateway em Rust:

| Forma | Data Gateway em Rust (9.x) | Data Gateway em Node (arquivado) |
| --- | --- | --- |
| [Listeners](#listeners) do schema | sim | sim |
| [Outbox](#outbox): os eventos escritos em `LambdaOrmOutbox` | sim, escritos | sim, escritos |
| A entrega do outbox (webhook, Kafka) | ainda não: a seção `outbox` da configuração é ignorada com um aviso | sim |
| [Assinaturas](#subscriptions) (WebSocket, SSE) | ainda não: recusadas com `501` | sim |

Veja [Mudanças de dados](../data-gateway/Changes.md) para as assinaturas e a entrega do outbox como o gateway de Node as
faz, e [Ainda não disponível](../data-gateway/Comparison.md#not-yet) para o resto das diferenças.

## Listeners {#listeners}

Um [listener](../schema/SchemaExample-Listener.md) do schema roda antes ou depois das escritas que ele nomeia, dentro
da sua transação. É o que mantém o stage `insights` em dia no [CQRS](Cqrs.md), e funciona em qualquer gateway:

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

Quando as mudanças precisam ser entregues mesmo que o processo pare, declare um **outbox** no schema: cada mudança é
escrita, **antes do commit e na mesma transação**, na entidade `LambdaOrmOutbox`.

```yaml
infrastructure:
  outbox:
    entities: [Orders, Customers]                            # without entities: all of them
    actions: [insert, update, delete]                        # without actions: all of them
    condition: 'action != "delete" || entity == "Orders"'    # an expression over the change
    maxAttempts: 10                                          # default: 10
```

`LambdaOrmOutbox` é acrescentada ao domínio e criada pelo `dgw push`; é roteada pelo stage como qualquer outra
entidade. Um evento tem o conteúdo de uma mudança (sem os valores escritos) mais sua entrega: `status` (`pending`,
`done` ou `dead`), `attempts`, `nextAttempt` e `error`.

| Campo | Descrição |
| :-- | :-- |
| `id` | Id da mudança (um ULID). |
| `entity` | A entidade escrita, por exemplo `Orders`. |
| `action` | `insert`, `update`, `delete`, `upsert`, `bulkInsert`, `bulkMerge` ou `bulkDelete`. |
| `keys` | As chaves primárias das linhas, quando conhecidas. |
| `count` | As linhas afetadas, quando o motor as informa. |
| `source`, `stage`, `view` | Onde foi escrita, e com qual [view](../schema/Views.md). |
| `actor` | Quem fez (veja [Contexto](../schema/Context.md)). |
| `transaction` | O id da transação: as mudanças de um commit o compartilham. |
| `time` | Quando, em ISO 8601. |

- **Uma mudança por sentença que escreve**: um insert de um pedido com seus detalhes é uma mudança de `Orders` e uma
  de `Orders.details`.
- **As chaves, nunca os valores escritos** (podem ser dados pessoais; quem precisar deles os lê, com sua view).
- Um rollback não escreve nada: os eventos estão na mesma transação que os dados.

O gateway de Node entrega os eventos a webhooks ou ao Kafka (`outbox` na sua configuração, veja
[Mudanças de dados](../data-gateway/Changes.md#the-outbox)). O gateway de Rust os escreve, mas ainda não os entrega.

!!! note
    Com um único banco de dados, a mudança e seu evento são atômicos. Com várias fontes, são confirmados como qualquer
    transação do λORM entre fontes: uma depois da outra.

## Assinaturas {#subscriptions}

Um cliente conectado por WebSocket pode assinar as escritas de uma entidade, ou o resultado de uma consulta, e é
avisado quando mudam: `subscribe` nos clientes de [Node.js](../clients/node/index.md), [Java](../clients/java/index.md),
[Python](../clients/python/index.md) e [Rust](../clients/rust/index.md), e `dgw subscribe`:

```typescript
const gateway = await connect('ws://localhost:8083/northwind', { apiKey: process.env.GATEWAY_KEY })   // transports.webSocket
const { unsubscribe } = await gateway.subscribe({ entity: 'Orders' }, event => console.log(event.action, event.keys))
```

```sh
dgw subscribe --entity Orders
```

As assinaturas são do **gateway de Node**: o gateway de Rust responde a elas com `501` (não implementado). Enquanto ele
não as tiver, use um listener ou o outbox, ou leia de novo o que mudou.
