# CQRS mit Kafka {#cqrs-with-kafka}

!!! warning "Nur das Node-Gateway"
    Dieses Muster braucht die Warteschlange des Gateways (`infrastructure.queue`, `queue.send`, Consumer), die nur das
    Data Gateway auf Node (`data-gateway-node`, archiviert) hat. Das Data Gateway auf Rust hat sie noch nicht:
    [execute-queued](../data-gateway/Rest.md#execute-queued) antwortet `501`. Verwenden Sie auf dem Rust-Gateway
    [CQRS](Cqrs.md) mit einem Listener, der direkt auf die Stage `insights` schreibt; siehe [Noch nicht verfügbar](../data-gateway/Comparison.md#not-yet).

Bei [CQRS](Cqrs.md) schreibt ein Listener jede Änderung innerhalb desselben Schreibvorgangs auf die Stage `insights`. Mit
einer Warteschlange veröffentlicht der Listener die Inserts, Updates und Deletes der Stages `default` und `cqrs` mit
`queue.send` in einem Kafka-Topic, und ein Consumer des Gateways wendet sie später auf die Stage `insights` an. Der
Schreibvorgang wartet nicht auf `insights`, und `insights` holt auf, sobald es kann.

## Schema {#schema}

Die Stages sind die aus [CQRS](Cqrs.md#schema). Die Warteschlange wird in `infrastructure.queue` konfiguriert (`config`
ist die Konfiguration von [kafkajs](https://kafka.js.org/docs/configuration)), mit ihren Consumern:

```yaml
...
infrastructure:
  ...
  queue:
    config: $QUEUE_CONFIG
    consumers:
      - name: syncInsights
        config:
          groupId: group1
        subscribe:
          topic: insights-sync
          fromBeginning: true
        execute: orm.execute(message.query, message.data, { stage: "insights" })
application:
  projects:
    - name: Shop
      content:
        - name: syncInsights
          type: listener
          on: [insert, update, delete]
          condition: options.stage.in(["default", "cqrs"])
          after: queue.send("insights-sync", [{ query, data }])
```

## Abfrage {#query}

Die Abfragen sind die aus [CQRS](Cqrs.md#query): Die Anwendung weiß nicht, dass es eine Warteschlange gibt. Ein
Schreibvorgang auf `cqrs` antwortet, sobald seine Quelle ihn hat; ein Lesevorgang auf `cqrs` sieht ihn, sobald der
Consumer ihn auf `insights` angewendet hat.
