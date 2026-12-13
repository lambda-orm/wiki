# El Data Gateway en Rust

**data-gateway** es el Data Gateway sobre **λORM escrito en Rust**
([lambdaorm-rust](https://github.com/lambda-orm/lambdaorm-rust): las crates `lambdaorm`, `lambdaorm-base`, `expr3`,
`h3lp`) en vez de `@lambdaorm/lib` en Node. Lee la misma [configuración](Configuration.md), escucha en los mismos
puertos y sirve los mismos transportes, así el [IDE](../ide/index.md) y todos los [clientes](../clients/index.md) (Node, Go,
Rust, C#, Java, `dgw`) se conectan a cualquiera de los dos sin cambiar nada.

**Es experimental.** Su imagen es [`flaviorita/data-gateway`](https://hub.docker.com/r/flaviorita/data-gateway), desde la
9.0.0 (`docker pull flaviorita/data-gateway:9.0.1`; hasta la 8.2.1 esa imagen era el gateway sobre Node, ahora
[`flaviorita/data-gateway-node`](https://hub.docker.com/r/flaviorita/data-gateway-node)), construida desde
`packages/data-gateway` del [repositorio del Data Gateway](https://github.com/lambda-orm/data-gateway); las crates de λORM
en Rust todavía no están en crates.io. Ya sirve lo suficiente para que el IDE se conecte, recorra y consulte un esquema
y edite su `lambdaORM.yaml`, y para los clientes y MCP; lo que todavía no hace está [más abajo](#not-yet).

## Por qué {#why}

Las mismas consultas, en una fracción del tiempo: λORM en Rust compila una consulta de 7 a 11 veces más rápido, lee los
includes anidados sin copiar las filas compartidas, reparte las lecturas de un nivel entre varias conexiones y las
decodifica en otros núcleos. Una página de 10 000 clientes con sus pedidos, líneas, partes y proveedores (2.7 millones
de filas leídas, 690 MB de NDJSON) tarda **12 s** a través del gateway en Node y **5.3 s** a través del de Rust. Ver
[Rendimiento](../Performance.md#the-data-gateway-on-node-and-on-rust).

## Qué sirve {#what-it-serves}

| Transporte | Qué |
| --- | --- |
| `http` | `/schemas`, `/transports`, `/openapi.json`, `/doc`; por esquema: `version`, `health`, `ping`, `whoami`, `typings`, `execute` (JSON con ETag, o [NDJSON](Rest.md#streaming) con `Accept: application/x-ndjson`), `plan`, `metadata`, `model`, `parameters`, `constraints`, `queries` y las [consultas con nombre](Rest.md#named-queries), `script`, el esquema y sus elementos, `search`, `describe`, y los stages (`exists`, `export`, `import`) |
| `webSocket` | JSON-RPC 2.0 por esquema, con los métodos del gateway en Node (`query.stream` con `query.rows` y `query.cancel`); la raíz responde `general.*` y `gateway.schemas`; las notificaciones `schema.statusChanged` y `workspace.changed`; la credencial también en los subprotocolos |
| `mcpHttp` | MCP Streamable HTTP, sin estado, en `/{schema}/mcp`: las herramientas, recursos y prompts del gateway en Node |
| `management` | las rutas de `http` detrás de una [sesión](Transports.md#sessions), `/sessions`, lo que el IDE necesita de `/admin` (quién eres, los workspaces, el `lambdaORM.yaml` leído, validado y escrito con su versión, archivos de `data/` y `src/`, variables, el estado de la UI), `/observability` y el WebSocket de eventos |

Autenticación `none` y `local` (una API key en un header, Bearer, Basic con contraseñas en claro), y la
[autorización](Security.md) de `authorization.roles` y `users` y de `orm.schemas[].authorization.roles` con las vistas y
roles de λORM, como la hace el gateway en Node. Cada puerto sale de su variable (`port: $DATA_GATEWAY_HTTP_PORT`), y un
transporte cuya variable no está definida no se expone, como en Node.

## Diferencias con el gateway en Node {#differences-with-the-gateway-on-node}

- **Un proceso.** Todos los esquemas corren en el mismo proceso (un λORM cada uno), no en workers: las variables de su
  `.env` y de `orm.schemas[].env` comparten un entorno (una variable con valores distintos en dos esquemas se avisa).
- **Sin base de estado.** Las sesiones, el estado de la UI y el workbench viven en memoria: se pierden al reiniciar.
- **Lo que no soporta se avisa al arrancar**: una sección de la configuración que ignora lo dice en el log.

## Todavía no {#not-yet}

| Área | Todavía no |
| --- | --- |
| Transportes | `mcpWebSocket`, el SSE heredado de MCP y MCP con estado; `subscribe` (501); `/metrics` y las trazas (OTLP); `trustedProxies`, `rateLimit`, `server.maxConcurrent`, `server.maxStreams` y la compresión |
| Autenticación | `jwt`; contraseñas con hash scrypt; el vencimiento de las keys; la administración de roles y usuarios |
| Administración | crear y quitar workspaces; los formularios de los proyectos; los comandos (`push`, `pull`, `migrate`…) con su vista previa; `build`; el historial; guardar el workbench; escribir archivos |
| Ejecución | `state` y `cluster` (todo en memoria); `queue`, `outbox`, aprobaciones, `files`, `cache`; vigilar los workspaces (solo una escritura por `/admin` recarga un esquema) |

## Ejecutarlo {#run-it}

Desde una copia del repositorio del Data Gateway, con una copia de
[lambdaorm-rust](https://github.com/lambda-orm/lambdaorm-rust) al lado:

```bash
cd packages/data-gateway
cargo build --release
DATA_GATEWAY_CONFIG_PATH=../data-gateway-node/dev/data-gateway.config.yaml cargo run --release

scripts/docker-build.sh       # la imagen flaviorita/data-gateway:local
```

La configuración se monta en `/config/data-gateway.config.yaml` (`DATA_GATEWAY_CONFIG_PATH`), como en la imagen de Node.
Dos labs corren los dos gateways lado a lado, cada uno en sus puertos, con un IDE conectado a los dos:

| Lab | Qué |
| --- | --- |
| `lab/two-gateways` | Northwind en PostgreSQL, los dos gateways desde una configuración, y el IDE con una conexión a cada uno |
| `lab/tpch` | TPC-H (factor de escala 1 o 10) en PostgreSQL 17, los dos gateways, el IDE y Grafana (`npm run ide`) |
