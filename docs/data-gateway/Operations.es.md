# Operaciones {#operations}

Cómo correr el gateway en producción: su imagen, Kubernetes, su salud, sus métricas y sus logs.

## Docker {#docker}

La imagen es [`flaviorita/data-gateway`](https://hub.docker.com/r/flaviorita/data-gateway): un binario escrito en Rust, `data-gateway`
([λORM](LambdaOrm.md) adentro), y Oracle Instant Client. Corre como el usuario 1000, lee la configuración de
`/config/data-gateway.config.yaml` (`DATA_GATEWAY_CONFIG_PATH`) y los workspaces desde donde indique la configuración
(`/workspace` por convención). No tiene `EXPOSE`: los puertos solo están en la configuración.

```yaml
# docker-compose.yml
services:
  data-gateway:
    image: flaviorita/data-gateway:9.39.1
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

La imagen no tiene una herramienta para un healthcheck de Docker (ni `curl` ni `node`): verifica `GET /health` desde
afuera, como hacen las sondas de Kubernetes.

El workspace se monta de solo lectura: sin `management`, el gateway no escribe en él. Con `management` (el IDE, la
administración) tiene que poder escribirlo el usuario 1000 (o el indicado en `user:`): ahí guarda las sesiones y el
estado del IDE (`.data-gateway/`) y los archivos que edita.

Las versiones `3.0.0-rc.*` son prereleases: no mueven `latest`.

### Con el IDE {#with-the-ide}

El [IDE](../ide/index.md) es otra imagen, `flaviorita/data-gateway-ide`, junto al gateway: el navegador habla con él, y
él llega al puerto `management`, que no se publica a nadie más.

```yaml
services:
  data-gateway:
    image: flaviorita/data-gateway:9.39.1
    # … as above, with transports.management.port: 9090 in its configuration, and no port 9090 published
  ide:
    image: flaviorita/data-gateway-ide:1.39.0
    environment:
      DATA_GATEWAY_IDE_TARGETS: "http://data-gateway:9090,http://data-gateway:8080,http://data-gateway:8081"
    ports: [ "127.0.0.1:8090:8080" ]
```

`DATA_GATEWAY_IDE_TARGETS` lista a qué puede llegar el IDE (`*`: a cualquier cosa, solo para un IDE en tu máquina).

## Kubernetes {#kubernetes}

- **Probes:** `livenessProbe` en `GET /ping` (el gateway responde). `GET /health` responde `200` mientras el gateway
  responde, con `DEGRADED` cuando algún esquema no está `ready`; para dejar un pod fuera del servicio hasta que un
  esquema esté listo, el `readinessProbe` va en `GET /{schema}/health` (`503` mientras no esté `ready`). Con un único
  esquema en la raíz, `GET /health` es el de ese esquema.
- **`management`:** un `Service` interno sin ingress, al que solo llega el IDE; o se deja fuera.
- **Configuración** en un `ConfigMap` montado en `/config`, y los secretos como variables de entorno desde un `Secret`
  (`value: $READER_KEY` en el archivo).
- **Réplicas:** REST, WebSocket y MCP sin estado (`stateful: false`) no necesitan afinidad de sesión. Con un
  [`state.source`](Configuration.md#state), las réplicas comparten las sesiones de `management`, el estado del IDE y
  los usuarios y roles de la administración. Las [suscripciones](Changes.md#subscriptions) de una réplica oyen las
  escrituras hechas a través de ella. El [caché](Configuration.md#cache), la entrega del
  [outbox](Changes.md#the-outbox) y [`cluster.valkey`](Configuration.md#cluster) todavía no están disponibles.
- **Detrás de un ingress con una ruta:** `transports.<t>.basePath: /data-gateway`.
- **Detrás de un balanceador:** `trustedProxies` y los límites de tasa todavía no están disponibles: el gateway ve la
  dirección del balanceador.
- **Apagado:** `SIGTERM` detiene los transportes, espera hasta 10 s a que se cierren, cierra los pools y termina. Hay
  que dar a `terminationGracePeriodSeconds` más que eso.

## Salud {#health}

| Ruta | Responde |
| --- | --- |
| `GET /ping` | `{ "message": "pong", "time" }`: el gateway responde |
| `GET /health` | `200`, `{ "message": "OK" }` cuando todos los esquemas están `ready`, `"DEGRADED"` si no, con el estado de cada uno |
| `GET /schemas` | cada esquema con `status` (`starting`, `ready`, `error`), `reason`, `since` y `restarts` |
| `GET /{schema}/health` | `200` cuando ese esquema está `ready`, `503` si no |
| `GET /status` | en `mcpHttp` y `mcpWebSocket`: el estado del transporte |

Un esquema en `error` sigue así hasta que se carga de nuevo: un cambio de su schema a través de la
[administración](Admin.md) lo recarga. Una recarga que falla mantiene la versión en servicio, y da su error como
`pending`.

## Métricas {#metrics}

`GET /metrics` responde las métricas en el texto de Prometheus (`GET /{schema}/metrics` también, el mismo texto: el
gateway y sus esquemas comparten un SDK de OpenTelemetry), con los nombres de la compatibilidad OpenTelemetry →
Prometheus (como los nombran el Collector y Prometheus 3), así un dashboard sirve para lo que se scrapea y para lo que
va por OTLP:

| Métrica | Atributos (etiquetas) |
| --- | --- |
| `http_server_request_duration_seconds` | `http_request_method`, `http_route` (la plantilla: `/{schema}/execute`), `http_response_status_code`, `url_scheme`, `error_type` (un 5xx) |
| `db_client_operation_duration_seconds` | `db_system_name`, `db_operation_name`, `db_collection_name`, `db_namespace`, `server_address`, `lambdaorm_dialect`, `lambdaorm_source`, `lambdaorm_stage`, `error_type` (cada sentencia de λORM) |
| `db_client_response_returned_rows` | las mismas (las filas de una lectura) |
| `db_client_connection_wait_time_seconds`, `db_client_connection_count` | `db_client_connection_pool_name`, `db_client_connection_state` (los pools de λORM) |
| `lambdaorm_query_duration_seconds`, `lambdaorm_query_compile_duration_seconds` | `lambdaorm_entity`, `lambdaorm_action`, `lambdaorm_category` (una expresión entera; su compilación) |
| `lambdaorm_transaction_duration_seconds`, `lambdaorm_stage_operation_duration_seconds`, `lambdaorm_constraint_violations_total`, `lambdaorm_schema_load_duration_seconds`, `lambdaorm_schema_changes_total` | su stage, acción, entidad, constraint |

`observability.metrics.enabled: false` u `OTEL_SDK_DISABLED=true` las desactiva (`/metrics` responde vacío).

## Logs {#logs}

El gateway escribe una línea por evento: su arranque, los transportes que sirve, los avisos de la configuración (una
sección todavía no disponible se ignora con un aviso) y los estados de los esquemas. `logger.level`: `error`, `warn`,
`info`, `debug` (con `debug`, una línea por petición con su estado y su tiempo).

- `logger.format: text` (por defecto): una línea en la salida de error estándar con su hora, su nivel y, para una
  petición, `trace=<id>`.
- `logger.format: json`: el [modelo de datos de logs de OpenTelemetry](https://opentelemetry.io/docs/specs/otel/logs/data-model/)
  en la salida estándar, un JSON por línea, para un collector que lee la salida de los contenedores:

```json
{ "Timestamp": "1797847200000000000", "TraceId": "4bf92f3577b34da6a3ce929d0e0e4736", "SpanId": "53995c3f42cd8ad8",
  "TraceFlags": "01", "SeverityText": "WARN", "SeverityNumber": 13, "Body": "…",
  "Resource": { "service.name": "data-gateway" },
  "InstrumentationScope": { "Name": "lambdaorm-data-gateway", "Version": "9.37.0" } }
```

Con un endpoint OTLP cada línea también sale como un log record, enlazado al span de su petición.

La [auditoría](Security.md#audit) de las escrituras es una línea JSON propia en la salida estándar (`"type": "audit"`)
y, con un endpoint, un log record `audit` enlazado a la traza de su petición.

## OpenTelemetry {#opentelemetry}

Para ver lo que λORM hizo para una consulta (su compilación, las conexiones, cada sentencia y sus includes, con sus
tiempos), pídalo en la petición: [`options.trace`](Rest.md#trace). No necesita `observability`.

Para un collector (Tempo, Jaeger, Grafana Alloy, un OpenTelemetry Collector), el gateway exporta trazas, métricas y
logs por OTLP. Se configura con las variables estándar, como cualquier servicio con OpenTelemetry, y la sección
[`observability`](Configuration.md#observability) es opcional (las variables mandan sobre ella):

| Variable | |
| --- | --- |
| `OTEL_EXPORTER_OTLP_ENDPOINT` | adónde van (`http://collector:4318`: `/v1/traces`, `/v1/metrics`, `/v1/logs`); sin ella, y sin la de una señal, **no se exporta nada** |
| `OTEL_EXPORTER_OTLP_TRACES_ENDPOINT`, `…_METRICS_ENDPOINT`, `…_LOGS_ENDPOINT` | la URL de una señal, entera; una señal sin endpoint no se exporta |
| `OTEL_EXPORTER_OTLP_PROTOCOL` | `http/protobuf` (por defecto), `http/json`, `grpc` |
| `OTEL_EXPORTER_OTLP_HEADERS` (y `…_TRACES_HEADERS`…) | las cabeceras del exportador (tokens): solo aquí, nunca en un archivo |
| `OTEL_SERVICE_NAME`, `OTEL_RESOURCE_ATTRIBUTES` | el recurso (`data-gateway` por defecto) |
| `OTEL_TRACES_SAMPLER`, `OTEL_TRACES_SAMPLER_ARG` | `parentbased_always_on` por defecto: manda la decisión de quien llama (si muestreó, el gateway también) |
| `OTEL_METRIC_EXPORT_INTERVAL` | ms entre dos exportaciones de las métricas (60000) |
| `OTEL_BSP_*`, `OTEL_BLRP_*` | las colas y los lotes de los spans y de los log records (los valores por defecto del SDK) |
| `OTEL_TRACES_EXPORTER`, `OTEL_METRICS_EXPORTER`, `OTEL_LOGS_EXPORTER` | `none` desactiva una señal |
| `OTEL_SDK_DISABLED=true` | sin SDK: no se exporta ni se mide nada |

```bash
docker run -e OTEL_EXPORTER_OTLP_ENDPOINT=http://alloy:4318 -e OTEL_SERVICE_NAME=data-gateway … flaviorita/data-gateway
```

- **Trazas:** un span `SERVER` por petición HTTP, nombrado por la plantilla de su ruta (`POST /{schema}/execute`, con
  `http.request.method`, `http.route`, `http.response.status_code`), por mensaje WebSocket (`query.execute`, con
  `rpc.system: jsonrpc`, `rpc.method`) y por llamada MCP (`tools/call orm_execute`, con `mcp.method.name`,
  `gen_ai.tool.name`). Es hijo del `traceparent` de quien llama: la cabecera HTTP, o `params._meta.traceparent` de un
  mensaje JSON-RPC (WebSocket, MCP), como lo envían los [clientes](../clients/index.md). `traceresponse` lo responde.
- **Los spans de λORM** van debajo: `lambdaorm.execute` (la expresión, sin los valores escritos en ella), y un span
  `CLIENT` por sentencia enviada a una base de datos (`SELECT Orders`), con `db.system.name`, `db.namespace`,
  `db.operation.name`, `db.collection.name`, `db.query.summary` y `db.query.text` con sus parámetros como
  placeholders: **nunca los valores de los parámetros**. Los includes que corren a la vez, y las lecturas en streaming,
  quedan en la misma traza. Un esquema con su propio `infrastructure.observability` mantiene sus propias reglas (qué
  expresiones se trazan); uno sin él se traza como dice el gateway.
- **El actor:** la credencial (y en `management` la sesión, el IDE y la dirección) llega a λORM (`enduser.id`, la
  variable `user` de sus reglas); un `options.actor` enviado por un cliente se reemplaza.
- **Métricas** por OTLP, las mismas que [`/metrics`](#metrics), con sus nombres de OpenTelemetry
  (`http.server.request.duration`, `db.client.operation.duration`, …).
- **Logs** por OTLP: cada línea del [log](#logs) y la [auditoría](Security.md#audit) (`event: audit`), enlazados a la
  traza de su petición.
- **Exportar nunca retiene una consulta:** los spans y los records van en lotes desde hilos propios, por colas
  acotadas (2048 spans por defecto, `OTEL_BSP_MAX_QUEUE_SIZE`); cuando una cola está llena se descartan y se cuentan,
  y un collector caído no ralentiza las peticiones.
