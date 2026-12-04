# CQRS mit Kafka {#cqrs-with-kafka}

Wenn das Schema von einem [Data Gateway](../data-gateway/index.md) bereitgestellt wird, kann die Synchronisierung stattdessen über Kafka
laufen: Der Listener veröffentlicht die Inserts, Updates und Deletes der Stages `default` und `cqrs` mit
`queue.send` in einem Topic, und ein Consumer wendet sie auf den Stage `insights` an. Die Queue wird in
`infrastructure.queue` konfiguriert (`config` ist die [kafkajs](https://kafka.js.org/docs/configuration)-Konfiguration); siehe
[execute-queued](../data-gateway/Rest.md#execute-queued).

## Schema {#schema}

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
        execute: orm.execute(message.query,message.data, {stage:"insights"})    
application:
  projects:
    - name: Shop
      content:
        - name: syncInsights
          type: listener
          on: [insert, update, delete]
          condition: options.stage.in("default","cqrs")
          after: queue.send("insights-sync",[{query,data}]) 
```
