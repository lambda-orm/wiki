# CQRS with Kafka

When the schema is served by a [Data Gateway](../data-gateway/index.md), the synchronization can go through Kafka
instead: the listener publishes the inserts, updates and deletes of the `default` and `cqrs` stages to a topic with
`queue.send`, and a consumer applies them on the `insights` stage. The queue is configured in
`infrastructure.queue` (`config` is the [kafkajs](https://kafka.js.org/docs/configuration) configuration); see
[execute-queued](../data-gateway/Rest.md#execute-queued).

## Schema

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
