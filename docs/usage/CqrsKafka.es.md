# CQRS con Kafka {#cqrs-with-kafka}

Cuando el esquema lo sirve un [Data Gateway](../data-gateway/index.md), la sincronización puede pasar por Kafka: el
listener publica los inserts, updates y deletes de los stages `default` y `cqrs` en un topic con `queue.send`, y un
consumidor los aplica en el stage `insights`. La cola se configura en `infrastructure.queue` (`config` es la
configuración de [kafkajs](https://kafka.js.org/docs/configuration)); ver
[execute-queued](../data-gateway/Rest.md#execute-queued).

## Esquema {#schema}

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
