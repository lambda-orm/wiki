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
    image: flaviorita/data-gateway:9.15.0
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
    image: flaviorita/data-gateway:9.15.0
    # … como acima, com transports.management.port: 9090 na sua configuração, e sem publicar a porta 9090
  ide:
    image: flaviorita/data-gateway-ide:1.20.0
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

!!! note "Nota"
    Ainda não disponível: `/metrics` responde um texto vazio. Esta seção descreve as métricas como devem ser ([Ainda não disponível](Comparison.md#not-yet)).

`GET /metrics` responde as métricas de todos os workers no formato do Prometheus (`GET /{schema}/metrics`, as de um esquema),
cada uma com o rótulo `worker` (`edge`, `schema:iot/v1`):

| Métrica | Rótulos |
| --- | --- |
| `data_gateway_requests_total` | `transport`, `schema`, `method`, `status`, `credential` |
| `data_gateway_request_duration_seconds` | `transport`, `schema`, `method` |
| `data_gateway_forbidden_total` | `credential`, `permission` |
| `data_gateway_throttled_total` | `schema`, `transport` (respostas `429` por `maxConcurrent`) |
| `data_gateway_connections` | `transport` (conexões WebSocket abertas, streams SSE, sessões MCP stateful) |
| `data_gateway_schema_status` | `schema`, `status` |
| `data_gateway_schema_restarts` | `schema` |
| `data_gateway_management_sessions` | `state` (as sessões de `management`, e as com a IDE conectada) |
| `data_gateway_cache_requests` | `schema`, `result` (`hit`, `miss`: o [cache](Configuration.md#cache), 4.2.0) |
| `data_gateway_cache_invalidations` / `data_gateway_cache_entries` | `schema` |
| `data_gateway_outbox_events` | `schema`, `result` (`delivered`, `failed`: o [outbox](Changes.md#the-outbox), 4.2.0) |
| `data_gateway_cluster_connected` | `schema` (1: alcança o [Valkey](Configuration.md#cluster) das réplicas, 4.3.0) |
| `data_gateway_outbox_leader` | `schema` (1: esta réplica despacha o outbox, 4.3.0) |
| `http_request_duration_seconds` | `method`, `route`, `code`, `credential` (as requisições HTTP) |

`metrics.enabled: false` as desativa.

## Logs {#logs}

O gateway escreve uma linha por evento na saída de erro padrão, com sua hora, seu nível e, para uma requisição,
`trace=<id>`: o início, os transportes que serve, os avisos da configuração (uma seção ainda não disponível é ignorada
com um aviso) e os estados dos esquemas. `logger.level`: `error`, `warn`, `info`, `debug`.

A [auditoria](Security.md#audit) das escritas ainda não está disponível.

## OpenTelemetry {#opentelemetry}

!!! note "Nota"
    O gateway continua o contexto de um trace W3C (`traceparent`, `traceresponse`, `trace=<id>` nas suas linhas de
    log), mas a exportação dos spans ainda não está disponível: esta seção descreve como deve funcionar.

Para ver o que o λORM fez para uma consulta (a sua compilação, as conexões, cada sentença e os seus includes, com os
seus tempos), peça-o na requisição: [`options.trace`](Rest.md#trace). Não precisa de `observability`.

Com a seção [`observability`](Configuration.md#observability)
(ou as variáveis `OTEL_*`):

- **Traces:** um span `SERVER` por requisição HTTP (nomeado pelo template de sua rota, `POST /{schema}/execute`),
  mensagem WebSocket e chamada MCP, filho do `traceparent` de quem chama; o trace continua no worker do esquema e nos
  spans do λORM (`lambdaorm.execute`, suas sentenças).
- **O ator:** a credencial (e em `management` a sessão, a IDE e o endereço) chega ao λORM, para suas regras e seus
  eventos; um `options.actor` enviado por um cliente é substituído.
- **As métricas do λORM em `/metrics`**, com os nomes da compatibilidade OpenTelemetry → Prometheus
  (`db_client_operation_duration_seconds`, `lambdaorm_query_duration_seconds`, …), e
  `http_server_request_duration_seconds` (`http_request_method`, `http_route`, `http_response_status_code`); os mesmos
  nomes por OTLP.
- **A auditoria** também sai como um log record do OpenTelemetry, ligado ao trace de sua requisição, e cada alteração
  da administração como um evento `schema.change` (o [histórico](Admin.md#since-4-1-0)).
