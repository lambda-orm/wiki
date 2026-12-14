# Uso {#usage}

Una aplicación usa un schema de λORM a través de una Data Gateway: la gateway sirve el schema (su dominio, sus
fuentes, sus stages) por REST, WebSocket y MCP, y la aplicación la llama con un cliente o con `dgw`. Las consultas se
escriben contra el dominio, así que el mismo código funciona tanto si los datos están en una base como en varias.

Esta página muestra los tres pasos: levantar la gateway con un schema, elegir un cliente y los patrones. Al final, los
[labs de cada cliente](#labs-by-client).

## 1. Levantar la gateway con un schema {#run-the-gateway}

Los labs usan la misma preparación: una carpeta con el schema (`lambdaORM.yaml`), sus variables (`.env`), la
configuración de la gateway y un `docker-compose.yaml`. La gateway es la imagen `flaviorita/data-gateway`.

```text
lab/
├── docker-compose.yaml          ← la base de datos y la Data Gateway
├── data-gateway.config.yaml     ← el schema que sirve, sus usuarios, sus puertos
├── lambdaORM.yaml               ← el schema de λORM: dominio, fuentes, stages
├── .env                         ← la conexión de la fuente, la API key
└── orm_state/                   ← lo que λORM sabe de las bases (lo mantiene la gateway)
```

La configuración sirve el schema `lab` desde `/workspace/lab`, con un usuario que tiene el rol `lab.default.owner`
(todas las acciones sobre el schema, en todos los stages) y una API key, en dos puertos: los datos (`http`) y la
administración (`management`):

```yaml
# data-gateway.config.yaml
orm:
  schemas:
    - path: lab
      workspace: /workspace/lab
authorization:
  users:
    lab: { roles: [lab.default.owner], keys: [{ name: lab, value: $LAB_API_KEY }] }
authentication:
  adapter: local
  type: apikey
transports:
  http: { port: 9291 }
  management: { port: 9292 }
```

```yaml
# docker-compose.yaml (el servicio de la gateway)
  data-gateway:
    image: flaviorita/data-gateway:latest
    env_file: .env
    volumes:
      - ./data-gateway.config.yaml:/config/data-gateway.config.yaml:ro
      - ./lambdaORM.yaml:/workspace/lab/lambdaORM.yaml
      - ./.env:/workspace/lab/.env:ro
      - ./orm_state:/workspace/lab/orm_state
    ports:
      - 9291:9291
      - 9292:9292
```

Después `dgw` crea las tablas del schema:

```sh
docker compose up -d
set -a; . ./.env; set +a
dgw profile set lab --url http://localhost:9291/lab --admin-url http://localhost:9292 --api-key-env LAB_API_KEY
dgw profile use lab
dgw login        # la sesión de la administración: push, export, import, drop
dgw push         # crea las tablas del schema
dgw execute "Countries.map(p => count(1))"
```

`dgw build -l <lenguaje> --out <carpeta>` escribe el código del schema para un cliente: el modelo, los repositorios y
los metamodelos de las [consultas tipadas](TypedQueries.md) (`node` por defecto; `java`, `kotlin`, `csharp`, `python`,
`go`, `rust`). La guía [Primeros pasos](../data-gateway/GettingStarted.md) hace lo mismo con Northwind y el IDE, y
[Configuración](../data-gateway/Configuration.md) tiene cada opción.

## 2. Elegir un cliente {#choose-a-client}

Todos los clientes tienen la misma API: consultas, scripts, transacciones, repositorios, consultas tipadas, el schema y
la administración. Ver [Clientes](../clients/index.md) y la página de cada uno:

| Cliente | Paquete | Página |
| --- | --- | --- |
| Línea de comandos | `dgw` | [dgw](../clients/cli/index.md) |
| Node.js | `@lambdaorm/data-gateway-client-node` (npm) | [Node.js](../clients/node/index.md) |
| Java, Kotlin | `io.github.lambda-orm:data-gateway-client` (Maven) | [Java](../clients/java/index.md) |
| C# | `LambdaOrm.DataGateway.Client` (NuGet) | [C#](../clients/csharp/index.md) |
| Python | `lambdaorm-data-gateway-client` (PyPI) | [Python](../clients/python/index.md) |
| Go | `github.com/lambda-orm/data-gateway/packages/client-go` | [Go](../clients/go/index.md) |
| Rust | `lambdaorm-data-gateway-client` (crates.io) | [Rust](../clients/rust/index.md) |

Cualquier otro lenguaje puede llamar a la [API REST](../data-gateway/Rest.md), y un agente de IA al
[servidor MCP](../data-gateway/Mcp.md).

## 3. Los patrones {#patterns}

El mismo dominio de ejemplo (Northwind) sobre distintas infraestructuras y formas de trabajar. Para que los schemas sean
breves se omiten las propiedades, claves, índices y relaciones de las entidades, y los mappings; los schemas completos
están en los labs.

| Patrón | Qué muestra |
| --- | --- |
| [Una sola fuente](SingleSource.md) | el dominio en una base de datos |
| [Varias fuentes](MultipleSources.md) | el dominio en tres bases de datos, la misma consulta |
| [CQRS](Cqrs.md) | lee de una fuente, escribe en otras, sincronizadas por un listener |
| [CQRS con Kafka](CqrsKafka.md) | lo mismo, a través de una cola (solo la gateway de Node) |
| [Repositorio](Repository.md) | los repositorios que escribe `dgw build` |
| [Transacción](Transaction.md) | varias consultas que se confirman o se deshacen juntas |
| [Script](Script.md) | un caso de uso en una llamada y una transacción |
| [Cambios de los datos](DataEvents.md) | las escrituras anunciadas: listeners, outbox, suscripciones |
| [Consultas tipadas](TypedQueries.md) | consultas que comprueba el compilador, y consultas con nombre |

## Labs por cliente {#labs-by-client}

Los [labs de la Data Gateway](https://github.com/lambda-orm/data-gateway-labs) están completos y se pueden ejecutar:
cada uno tiene su schema, su configuración, su `docker-compose.yaml` y el código de su aplicación, paso a paso. Ver
[Labs](../labs/index.md) para lo que muestra cada uno.

| Cliente | Labs | Qué tienen |
| --- | --- | --- |
| dgw | [labs/cli](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli) | simple, extender el modelo, dos stages, dos fuentes con la misma consulta, Northwind, varias fuentes, varios stages, CQRS, cliente (REST con `curl`), fetch, pull, introspect, incorporate |
| Node.js | [labs/node](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node) | básico, consultas, repositorio, consultas de repositorio, transacción, consulta tipada, fetch, pull, introspect, incorporate |
| Java | [labs/java](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java) | los mismos que Node.js, más JPA y Spring Data JPA |
| Kotlin | [labs/kotlin](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin) | los mismos que Node.js, con el cliente de Java |
| C# | [labs/csharp](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp) | los mismos que Node.js |
| Python | [labs/python](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python) | los mismos que Node.js |
| Go | [labs/go](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go) | los mismos que Node.js |
| Rust | [labs/rust](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust) | los mismos que Node.js |

## Consideraciones {#considerations}

- Las consultas se escriben contra el modelo del dominio y no dependen de la infraestructura. Un proyecto puede empezar
  con una infraestructura simple y cambiarla después sin tocar su código.
- Desarrollo, pruebas y producción pueden tener infraestructuras distintas (stages) con el mismo código.
- Una lectura omite las propiedades cuyo valor es `null`, `""` o `[]`; `includeNull` e `includeEmpty` en las opciones
  de la consulta las conservan (ver [Valores nulos y vacíos](../queries/Select.md#null-and-empty-values)).
- `@lambdaorm/lib`, la librería de λORM para Node, y su línea de comandos `lambdaorm` están deprecadas: use la Data
  Gateway, sus clientes y `dgw`.
