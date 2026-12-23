# Operações {#operations}

Como executar o gateway em produção: sua imagem, Kubernetes, sua saúde, suas métricas e seus logs.

## Docker {#docker}

A imagem é [`flaviorita/data-gateway`](https://hub.docker.com/r/flaviorita/data-gateway): um binário escrito em Rust, `data-gateway`
(com o [λORM](LambdaOrm.md) dentro), e o Oracle Instant Client. Ela roda como o usuário 1000, lê a configuração de
`/config/data-gateway.config.yaml` (`DATA_GATEWAY_CONFIG_PATH`) e os workspaces de onde a configuração indicar
(`/workspace` por convenção). Ela não tem `EXPOSE`: as portas ficam apenas na configuração.

```yaml
# docker-compose.yml
services:
  data-gateway:
    image: flaviorita/data-gateway:9.38.2
    environment:
      DATA_GATEWAY_HTTP_PORT: "8080"
      DATA_GATEWAY_MCP_PORT: "8081"
      READER_KEY: ${READER_KEY}
      BACKEND_KEY: ${BACKEND_KEY}
      NORTHWIND_DB: ${NORTHWIND_DB}
    volumes:
      - ./data-gateway.config.yaml:/config/data-gateway.config.yaml:ro
      - ./workspace:/workspace:ro
    ports: [ "8080:8080", "8081:8081" ]
```

A imagem não tem uma ferramenta para um healthcheck do Docker (nem `curl` nem `node`): verifique `GET /health` de fora,
como fazem as sondas do Kubernetes.

O workspace é montado somente leitura: sem `management`, o gateway não escreve nele. Com `management` (a IDE, a
administração) ele precisa ser gravável pelo usuário 1000 (ou pelo indicado em `user:`): o gateway guarda ali as
sessões e o estado da IDE (`.data-gateway/`) e os arquivos que edita.

As versões `3.0.0-rc.*` são pré-lançamentos: elas não movem a tag `latest`.

### Com a IDE {#with-the-ide}

A [IDE](../ide/index.md) é outra imagem, `flaviorita/data-gateway-ide`, ao lado do gateway: o navegador fala com
ela, e ela alcança a porta `management`, que não é publicada para mais ninguém.

```yaml
services:
  data-gateway:
    image: flaviorita/data-gateway:9.38.2
    # … como acima, com transports.management.port: 9090 na sua configuração, e sem publicar a porta 9090
  ide:
    image: flaviorita/data-gateway-ide:1.38.1
    environment:
      DATA_GATEWAY_IDE_TARGETS: "http://data-gateway:9090,http://data-gateway:8080,http://data-gateway:8081"
    ports: [ "127.0.0.1:8090:8080" ]
```

`DATA_GATEWAY_IDE_TARGETS` lista o que a IDE pode alcançar (`*`: qualquer coisa, apenas para uma IDE na sua máquina).

## Kubernetes {#kubernetes}

- **Probes:** `livenessProbe` em `GET /ping` (o gateway responde). `GET /health` responde `200` enquanto o gateway
  responde, com `DEGRADED` quando algum esquema não está `ready`; para manter um pod fora do serviço até que um esquema
  esteja pronto, a `readinessProbe` vai em `GET /{schema}/health` (`503` enquanto ele não está `ready`). Com um único
  esquema na raiz, `GET /health` é o desse esquema.
- **`management`:** um `Service` interno sem ingress, alcançado apenas pela IDE; ou deixado de fora.
- **Configuração** em um `ConfigMap` montado em `/config`, segredos como variáveis de ambiente a partir de um `Secret`
  (`value: $READER_KEY` no arquivo).
- **Réplicas:** REST, WebSocket e MCP sem estado (`stateful: false`) não precisam de afinidade de sessão. Com um
  [`state.source`](Configuration.md#state), as réplicas compartilham as sessões do `management`, o estado da IDE e os
  usuários e papéis da administração. As [assinaturas](Changes.md#subscriptions) de uma réplica ouvem as escritas
  feitas por ela. O [cache](Configuration.md#cache), a entrega do [outbox](Changes.md#the-outbox) e o
  [`cluster.valkey`](Configuration.md#cluster) ainda não estão disponíveis.
- **Atrás de um ingress com um caminho:** `transports.<t>.basePath: /data-gateway`.
- **Atrás de um balanceador:** `trustedProxies` e os limites de taxa ainda não estão disponíveis: o gateway vê o
  endereço do balanceador.
- **Encerramento:** `SIGTERM` para os transportes, espera até 10 s que se fechem, fecha os pools e encerra. Defina
  `terminationGracePeriodSeconds` com mais do que isso.

## Saúde {#health}

| Rota | Responde |
| --- | --- |
| `GET /ping` | `{ "message": "pong", "time" }`: o gateway responde |
| `GET /health` | `200`, `{ "message": "OK" }` quando todos os esquemas estão `ready`, `"DEGRADED"` caso contrário, com o estado de cada um |
| `GET /schemas` | cada esquema com `status` (`starting`, `ready`, `error`), `reason`, `since` e `restarts` |
| `GET /{schema}/health` | `200` quando esse esquema está `ready`, `503` caso contrário |
| `GET /status` | em `mcpHttp` e `mcpWebSocket`: o estado do transporte |

Um esquema em `error` fica assim até ser carregado de novo: uma alteração do seu schema pela
[administração](Admin.md) o recarrega. Uma recarga que falha mantém a versão em serviço, e dá seu erro como
`pending`.

## Métricas {#metrics}

`GET /metrics` responde as métricas no texto do Prometheus (`GET /{schema}/metrics` também, o mesmo texto: o gateway e
os seus esquemas compartilham um SDK do OpenTelemetry), com os nomes da compatibilidade OpenTelemetry → Prometheus
(como o Collector e o Prometheus 3 os nomeiam), assim um dashboard serve para o que é coletado por scrape e para o que
vai por OTLP:

| Métrica | Atributos (rótulos) |
| --- | --- |
| `http_server_request_duration_seconds` | `http_request_method`, `http_route` (o template: `/{schema}/execute`), `http_response_status_code`, `url_scheme`, `error_type` (um 5xx) |
| `db_client_operation_duration_seconds` | `db_system_name`, `db_operation_name`, `db_collection_name`, `db_namespace`, `server_address`, `lambdaorm_dialect`, `lambdaorm_source`, `lambdaorm_stage`, `error_type` (cada sentença do λORM) |
| `db_client_response_returned_rows` | os mesmos (as linhas de uma leitura) |
| `db_client_connection_wait_time_seconds`, `db_client_connection_count` | `db_client_connection_pool_name`, `db_client_connection_state` (os pools do λORM) |
| `lambdaorm_query_duration_seconds`, `lambdaorm_query_compile_duration_seconds` | `lambdaorm_entity`, `lambdaorm_action`, `lambdaorm_category` (uma expressão inteira; a sua compilação) |
| `lambdaorm_transaction_duration_seconds`, `lambdaorm_stage_operation_duration_seconds`, `lambdaorm_constraint_violations_total`, `lambdaorm_schema_load_duration_seconds`, `lambdaorm_schema_changes_total` | o seu stage, ação, entidade, constraint |

`observability.metrics.enabled: false` ou `OTEL_SDK_DISABLED=true` as desativa (`/metrics` responde vazio).

## Logs {#logs}

O gateway escreve uma linha por evento: o seu início, os transportes que serve, os avisos da configuração (uma seção
ainda não disponível é ignorada com um aviso) e os estados dos esquemas. `logger.level`: `error`, `warn`, `info`,
`debug` (com `debug`, uma linha por requisição com o seu status e o seu tempo).

- `logger.format: text` (o padrão): uma linha na saída de erro padrão com a sua hora, o seu nível e, para uma
  requisição, `trace=<id>`.
- `logger.format: json`: o [modelo de dados de logs do OpenTelemetry](https://opentelemetry.io/docs/specs/otel/logs/data-model/)
  na saída padrão, um JSON por linha, para um collector que lê a saída dos contêineres:

```json
{ "Timestamp": "1797847200000000000", "TraceId": "4bf92f3577b34da6a3ce929d0e0e4736", "SpanId": "53995c3f42cd8ad8",
  "TraceFlags": "01", "SeverityText": "WARN", "SeverityNumber": 13, "Body": "…",
  "Resource": { "service.name": "data-gateway" },
  "InstrumentationScope": { "Name": "lambdaorm-data-gateway", "Version": "9.37.0" } }
```

Com um endpoint OTLP cada linha também sai como um log record, ligado ao span da sua requisição.

A [auditoria](Security.md#audit) das escritas é uma linha JSON própria na saída padrão (`"type": "audit"`) e, com um
endpoint, um log record `audit` ligado ao trace da sua requisição.

## OpenTelemetry {#opentelemetry}

Para ver o que o λORM fez para uma consulta (a sua compilação, as conexões, cada sentença e os seus includes, com os
seus tempos), peça-o na requisição: [`options.trace`](Rest.md#trace). Não precisa de `observability`.

Para um collector (Tempo, Jaeger, Grafana Alloy, um OpenTelemetry Collector), o gateway exporta traces, métricas e
logs por OTLP. É configurado pelas variáveis padrão, como qualquer serviço com OpenTelemetry, e a seção
[`observability`](Configuration.md#observability) é opcional (as variáveis prevalecem sobre ela):

| Variável | |
| --- | --- |
| `OTEL_EXPORTER_OTLP_ENDPOINT` | para onde vão (`http://collector:4318`: `/v1/traces`, `/v1/metrics`, `/v1/logs`); sem ela, e sem a de um sinal, **nada é exportado** |
| `OTEL_EXPORTER_OTLP_TRACES_ENDPOINT`, `…_METRICS_ENDPOINT`, `…_LOGS_ENDPOINT` | a URL de um sinal, inteira; um sinal sem endpoint não é exportado |
| `OTEL_EXPORTER_OTLP_PROTOCOL` | `http/protobuf` (o padrão), `http/json`, `grpc` |
| `OTEL_EXPORTER_OTLP_HEADERS` (e `…_TRACES_HEADERS`…) | os cabeçalhos do exportador (tokens): só aqui, nunca num arquivo |
| `OTEL_SERVICE_NAME`, `OTEL_RESOURCE_ATTRIBUTES` | o recurso (`data-gateway` por padrão) |
| `OTEL_TRACES_SAMPLER`, `OTEL_TRACES_SAMPLER_ARG` | `parentbased_always_on` por padrão: a decisão de quem chama prevalece (se amostrou, o gateway também amostra) |
| `OTEL_METRIC_EXPORT_INTERVAL` | ms entre duas exportações das métricas (60000) |
| `OTEL_BSP_*`, `OTEL_BLRP_*` | as filas e os lotes dos spans e dos log records (os padrões do SDK) |
| `OTEL_TRACES_EXPORTER`, `OTEL_METRICS_EXPORTER`, `OTEL_LOGS_EXPORTER` | `none` desativa um sinal |
| `OTEL_SDK_DISABLED=true` | sem SDK: nada é exportado nem medido |

```bash
docker run -e OTEL_EXPORTER_OTLP_ENDPOINT=http://alloy:4318 -e OTEL_SERVICE_NAME=data-gateway … flaviorita/data-gateway
```

- **Traces:** um span `SERVER` por requisição HTTP, nomeado pelo template da sua rota (`POST /{schema}/execute`, com
  `http.request.method`, `http.route`, `http.response.status_code`), por mensagem WebSocket (`query.execute`, com
  `rpc.system: jsonrpc`, `rpc.method`) e por chamada MCP (`tools/call orm_execute`, com `mcp.method.name`,
  `gen_ai.tool.name`). É filho do `traceparent` de quem chama: o cabeçalho HTTP, ou `params._meta.traceparent` de uma
  mensagem JSON-RPC (WebSocket, MCP), como os [clientes](../clients/index.md) o enviam. `traceresponse` o responde.
- **Os spans do λORM** ficam abaixo dele: `lambdaorm.execute` (a expressão, sem os valores escritos nela), e um span
  `CLIENT` por sentença enviada a um banco de dados (`SELECT Orders`), com `db.system.name`, `db.namespace`,
  `db.operation.name`, `db.collection.name`, `db.query.summary` e `db.query.text` com os seus parâmetros como
  placeholders: **nunca os valores dos parâmetros**. Os includes que rodam ao mesmo tempo, e as leituras em streaming,
  ficam no mesmo trace. Um esquema com o seu próprio `infrastructure.observability` mantém as suas próprias regras
  (quais expressões são rastreadas); um sem ele é rastreado como o gateway diz.
- **O ator:** a credencial (e em `management` a sessão, a IDE e o endereço) chega ao λORM (`enduser.id`, a variável
  `user` das suas regras); um `options.actor` enviado por um cliente é substituído.
- **Métricas** por OTLP, as mesmas de [`/metrics`](#metrics), pelos seus nomes do OpenTelemetry
  (`http.server.request.duration`, `db.client.operation.duration`, …).
- **Logs** por OTLP: cada linha do [log](#logs) e a [auditoria](Security.md#audit) (`event: audit`), ligados ao trace
  da sua requisição.
- **Exportar nunca segura uma consulta:** os spans e os records vão em lotes a partir de threads próprias, por filas
  limitadas (2048 spans por padrão, `OTEL_BSP_MAX_QUEUE_SIZE`); quando uma fila está cheia eles são descartados e
  contados, e um collector fora do ar não deixa as requisições mais lentas.
