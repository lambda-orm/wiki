# CQRS with Kafka {#cqrs-with-kafka}

!!! warning "Node gateway only"
    This pattern needs the queue of the gateway (`infrastructure.queue`, `queue.send`, consumers), which only the Data
    Gateway on Node (`data-gateway-node`, archived) has. The Data Gateway on Rust doesn't have it yet:
    [execute-queued](../data-gateway/Rest.md#execute-queued) answers `501`. On the Rust gateway, use
    [CQRS](Cqrs.md) with a listener that writes on the `insights` stage directly; see [Not available yet](../data-gateway/Comparison.md#not-yet).

In [CQRS](Cqrs.md) a listener writes each change on the `insights` stage inside the same write. With a queue, the
listener publishes the inserts, updates and deletes of the `default` and `cqrs` stages to a Kafka topic with
`queue.send`, and a consumer of the gateway applies them on the `insights` stage later. The write doesn't wait for
`insights`, and `insights` catches up when it can.

## Schema {#schema}

The stages are the ones of [CQRS](Cqrs.md#schema). The queue is configured in `infrastructure.queue` (`config` is the
[kafkajs](https://kafka.js.org/docs/configuration) configuration), with its consumers:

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

## Query {#query}

The queries are the ones of [CQRS](Cqrs.md#query): the application doesn't know there is a queue. A write on `cqrs`
answers when its source has it; a read on `cqrs` sees it once the consumer has applied it on `insights`.
