# CQRS com Kafka {#cqrs-with-kafka}

Quando o esquema é servido por um [Data Gateway](../data-gateway/index.md), a sincronização pode passar pelo Kafka:
o listener publica os inserts, updates e deletes dos stages `default` e `cqrs` em um tópico com `queue.send`, e um
consumidor os aplica no stage `insights`. A fila é configurada em `infrastructure.queue` (`config` é a configuração do
[kafkajs](https://kafka.js.org/docs/configuration)); veja [execute-queued](../data-gateway/Rest.md#execute-queued).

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
