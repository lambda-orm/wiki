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
    image: flaviorita/data-gateway:9.15.0
    # … as above, with transports.management.port: 9090 in its configuration, and no port 9090 published
  ide:
    image: flaviorita/data-gateway-ide:1.20.0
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

!!! note "Nota"
    Todavía no disponible: `/metrics` responde un texto vacío. Esta sección describe las métricas tal como están
    pensadas ([Todavía no disponible](Comparison.md#not-yet)).

`GET /metrics` responde las métricas de todos los workers en formato Prometheus (`GET /{schema}/metrics`, las de un esquema),
cada una con la etiqueta `worker` (`edge`, `schema:iot/v1`):

| Métrica | Etiquetas |
| --- | --- |
| `data_gateway_requests_total` | `transport`, `schema`, `method`, `status`, `credential` |
| `data_gateway_request_duration_seconds` | `transport`, `schema`, `method` |
| `data_gateway_forbidden_total` | `credential`, `permission` |
| `data_gateway_throttled_total` | `schema`, `transport` (respuestas `429` por `maxConcurrent`) |
| `data_gateway_connections` | `transport` (conexiones WebSocket abiertas, streams SSE, sesiones MCP con estado) |
| `data_gateway_schema_status` | `schema`, `status` |
| `data_gateway_schema_restarts` | `schema` |
| `data_gateway_management_sessions` | `state` (las sesiones de `management`, y las que tienen el IDE conectado) |
| `data_gateway_cache_requests` | `schema`, `result` (`hit`, `miss`: el [caché](Configuration.md#cache), 4.2.0) |
| `data_gateway_cache_invalidations` / `data_gateway_cache_entries` | `schema` |
| `data_gateway_outbox_events` | `schema`, `result` (`delivered`, `failed`: el [outbox](Changes.md#the-outbox), 4.2.0) |
| `data_gateway_cluster_connected` | `schema` (1: llega al [Valkey](Configuration.md#cluster) de las réplicas, 4.3.0) |
| `data_gateway_outbox_leader` | `schema` (1: esta réplica despacha el outbox, 4.3.0) |
| `http_request_duration_seconds` | `method`, `route`, `code`, `credential` (las peticiones HTTP) |

`metrics.enabled: false` las desactiva.

## Logs {#logs}

El gateway escribe una línea por evento en la salida de error estándar, con su hora, su nivel y, para una petición,
`trace=<id>`: el arranque, los transportes que sirve, los avisos de la configuración (una sección todavía no disponible
se ignora con un aviso) y los estados de los esquemas. `logger.level`: `error`, `warn`, `info`, `debug`.

La [auditoría](Security.md#audit) de las escrituras todavía no está disponible.

## OpenTelemetry {#opentelemetry}

!!! note "Nota"
    El gateway continúa el contexto de una traza W3C (`traceparent`, `traceresponse`, `trace=<id>` en sus líneas de
    log), pero la exportación de los spans todavía no está disponible: esta sección describe cómo está pensada.

Para ver lo que λORM hizo para una consulta (su compilación, las conexiones, cada sentencia y sus includes, con sus
tiempos), pídalo en la petición: [`options.trace`](Rest.md#trace). No necesita `observability`.

Con la sección
[`observability`](Configuration.md#observability) (o las variables `OTEL_*`):

- **Trazas:** un span `SERVER` por petición HTTP (nombrado por la plantilla de su ruta, `POST /{schema}/execute`),
  mensaje WebSocket y llamada MCP, hijo del `traceparent` de quien llama; la traza sigue en el worker del esquema y en
  los spans de λORM (`lambdaorm.execute`, sus sentencias).
- **El actor:** la credencial (y en `management` la sesión, el IDE y la dirección) llega a λORM, para sus reglas y sus
  eventos; un `options.actor` enviado por un cliente se reemplaza.
- **Las métricas de λORM en `/metrics`**, con los nombres de la compatibilidad OpenTelemetry → Prometheus
  (`db_client_operation_duration_seconds`, `lambdaorm_query_duration_seconds`, …), y
  `http_server_request_duration_seconds` (`http_request_method`, `http_route`, `http_response_status_code`); los
  mismos nombres por OTLP.
- **La auditoría** también sale como un log record de OpenTelemetry, enlazado a la traza de su petición, y cada cambio
  de la administración como un evento `schema.change` (el [historial](Admin.md#since-4-1-0)).
