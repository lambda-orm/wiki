# CQRS con Kafka {#cqrs-with-kafka}

!!! warning "Solo la gateway de Node"
    Este patrón necesita la cola de la gateway (`infrastructure.queue`, `queue.send`, consumidores), que solo tiene la
    Data Gateway en Node (`data-gateway-node`, archivada). La Data Gateway en Rust todavía no la tiene:
    [execute-queued](../data-gateway/Rest.md#execute-queued) responde `501`. En la gateway de Rust, use
    [CQRS](Cqrs.md) con un listener que escribe directamente en el stage `insights`; ver [Todavía no disponible](../data-gateway/Comparison.md#not-yet).

En [CQRS](Cqrs.md) un listener escribe cada cambio en el stage `insights` dentro de la misma escritura. Con una cola, el
listener publica los inserts, updates y deletes de los stages `default` y `cqrs` en un topic de Kafka con
`queue.send`, y un consumidor de la gateway los aplica después en el stage `insights`. La escritura no espera a
`insights`, e `insights` se pone al día cuando puede.

## Esquema {#schema}

Los stages son los de [CQRS](Cqrs.md#schema). La cola se configura en `infrastructure.queue` (`config` es la
configuración de [kafkajs](https://kafka.js.org/docs/configuration)), con sus consumidores:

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

## Consulta {#query}

Las consultas son las de [CQRS](Cqrs.md#query): la aplicación no sabe que hay una cola. Una escritura en `cqrs` responde
cuando su fuente la tiene; una lectura en `cqrs` la ve cuando el consumidor ya la aplicó en `insights`.
