# CQRS com Kafka {#cqrs-with-kafka}

!!! warning "Só o gateway de Node"
    Este padrão precisa da fila do gateway (`infrastructure.queue`, `queue.send`, consumidores), que só o Data Gateway
    em Node (`data-gateway-node`, arquivado) tem. O Data Gateway em Rust ainda não a tem:
    [execute-queued](../data-gateway/Rest.md#execute-queued) responde `501`. No gateway de Rust, use
    [CQRS](Cqrs.md) com um listener que escreve diretamente no stage `insights`; veja [Ainda não disponível](../data-gateway/Comparison.md#not-yet).

No [CQRS](Cqrs.md) um listener escreve cada mudança no stage `insights` dentro da mesma escrita. Com uma fila, o
listener publica os inserts, updates e deletes dos stages `default` e `cqrs` em um topic do Kafka com `queue.send`, e
um consumidor do gateway os aplica depois no stage `insights`. A escrita não espera pelo `insights`, e o `insights` se
atualiza quando pode.

## Esquema {#schema}

Os stages são os do [CQRS](Cqrs.md#schema). A fila é configurada em `infrastructure.queue` (`config` é a configuração
do [kafkajs](https://kafka.js.org/docs/configuration)), com seus consumidores:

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

As consultas são as do [CQRS](Cqrs.md#query): a aplicação não sabe que existe uma fila. Uma escrita em `cqrs` responde
quando sua fonte a tem; uma leitura em `cqrs` a vê quando o consumidor já a aplicou em `insights`.
