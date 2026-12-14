# Datenänderungen und Outbox {#changes-of-the-data-and-outbox}

Jeder Schreibvorgang über λORM kann als **Datenänderung** angekündigt werden: welche Entität sich geändert hat, wie,
und die Schlüssel der Zeilen. Damit lässt sich ein Cache invalidieren, andere Dienste benachrichtigen oder ein
Suchindex füttern. Es gibt drei Wege, und noch nicht alle sind im Data Gateway auf Rust:

| Weg | Data Gateway auf Rust (9.x) | Data Gateway auf Node (archiviert) |
| --- | --- | --- |
| [Listener](#listeners) des Schemas | ja | ja |
| [Outbox](#outbox): die in `LambdaOrmOutbox` geschriebenen Ereignisse | ja, geschrieben | ja, geschrieben |
| Die Zustellung der Outbox (Webhook, Kafka) | noch nicht: Der Abschnitt `outbox` der Konfiguration wird mit einer Warnung ignoriert | ja |
| [Abonnements](#subscriptions) (WebSocket, SSE) | noch nicht: mit `501` abgelehnt | ja |

Siehe [Datenänderungen](../data-gateway/Changes.md) für die Abonnements und die Zustellung der Outbox, wie das
Node-Gateway sie umsetzt, und [Noch nicht verfügbar](../data-gateway/Comparison.md#not-yet) für die übrigen Unterschiede.

## Listener {#listeners}

Ein [Listener](../schema/SchemaExample-Listener.md) des Schemas läuft vor oder nach den Schreibvorgängen, die er nennt,
innerhalb ihrer Transaktion. Er hält bei [CQRS](Cqrs.md) die Stage `insights` aktuell und funktioniert auf jedem
Gateway:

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

Wenn die Änderungen zugestellt werden müssen, auch wenn der Prozess stoppt, deklarieren Sie im Schema eine **Outbox**:
Jede Änderung wird **vor dem Commit und in derselben Transaktion** in die Entität `LambdaOrmOutbox` geschrieben.

```yaml
infrastructure:
  outbox:
    entities: [Orders, Customers]                            # without entities: all of them
    actions: [insert, update, delete]                        # without actions: all of them
    condition: 'action != "delete" || entity == "Orders"'    # an expression over the change
    maxAttempts: 10                                          # default: 10
```

`LambdaOrmOutbox` wird der Domäne hinzugefügt und von `dgw push` angelegt; sie wird wie jede andere Entität über die
Stage geroutet. Ein Ereignis hat den Inhalt einer Änderung (ohne die geschriebenen Werte) plus seine Zustellung:
`status` (`pending`, `done` oder `dead`), `attempts`, `nextAttempt` und `error`.

| Feld | Beschreibung |
| :-- | :-- |
| `id` | ID der Änderung (eine ULID). |
| `entity` | Die geschriebene Entität, zum Beispiel `Orders`. |
| `action` | `insert`, `update`, `delete`, `upsert`, `bulkInsert`, `bulkMerge` oder `bulkDelete`. |
| `keys` | Die Primärschlüssel der Zeilen, wenn sie bekannt sind. |
| `count` | Die betroffenen Zeilen, wenn die Engine sie meldet. |
| `source`, `stage`, `view` | Wo geschrieben wurde, und mit welcher [View](../schema/Views.md). |
| `actor` | Wer es getan hat (siehe [Kontext](../schema/Context.md)). |
| `transaction` | Die ID der Transaktion: Die Änderungen eines Commits teilen sie. |
| `time` | Wann, in ISO 8601. |

- **Eine Änderung pro schreibender Anweisung**: Ein Insert einer Bestellung mit ihren Positionen ist eine Änderung von
  `Orders` und eine von `Orders.details`.
- **Die Schlüssel, nie die geschriebenen Werte** (sie können personenbezogene Daten sein; wer sie braucht, liest sie
  mit seiner View).
- Ein Rollback schreibt nichts: Die Ereignisse sind in derselben Transaktion wie die Daten.

Das Node-Gateway stellt die Ereignisse an Webhooks oder Kafka zu (`outbox` in seiner Konfiguration, siehe
[Datenänderungen](../data-gateway/Changes.md#the-outbox)). Das Rust-Gateway schreibt sie, stellt sie aber noch nicht zu.

!!! note
    Mit einer einzigen Datenbank sind die Änderung und ihr Ereignis atomar. Mit mehreren Quellen werden sie wie jede
    λORM-Transaktion über Quellen hinweg bestätigt: eine nach der anderen.

## Abonnements {#subscriptions}

Ein per WebSocket verbundener Client kann die Schreibvorgänge einer Entität oder das Ergebnis einer Abfrage abonnieren
und wird benachrichtigt, wenn sie sich ändern: `subscribe` in den Clients für [Node.js](../clients/node/index.md),
[Java](../clients/java/index.md), [Python](../clients/python/index.md) und [Rust](../clients/rust/index.md), und `dgw subscribe`:

```typescript
const gateway = await connect('ws://localhost:8083/northwind', { apiKey: process.env.GATEWAY_KEY })   // transports.webSocket
const { unsubscribe } = await gateway.subscribe({ entity: 'Orders' }, event => console.log(event.action, event.keys))
```

```sh
dgw subscribe --entity Orders
```

Die Abonnements gehören zum **Node-Gateway**: Das Rust-Gateway beantwortet sie mit `501` (nicht implementiert).
Solange es sie nicht hat, verwenden Sie einen Listener oder die Outbox, oder lesen Sie das Geänderte erneut.
