# λORM Data Gateway {#orm-data-gateway}

[![Docker image](https://img.shields.io/docker/v/flaviorita/data-gateway?sort=semver&label=flaviorita%2Fdata-gateway)](https://hub.docker.com/r/flaviorita/data-gateway)
[![License: Elastic 2.0](https://img.shields.io/badge/License-Elastic%202.0-blue.svg)](https://github.com/lambda-orm/data-gateway/blob/main/LICENSE)

**Da a tus agentes de IA y a tus servicios acceso a tus datos, con permisos y sin entregarles la base de datos.**

El Data Gateway es un **servicio que se ubica entre quienes usan los datos y las bases de datos que los guardan**. Los
servicios escritos en cualquier lenguaje, los agentes de IA y las personas no se conectan a las bases de datos: llaman
al gateway, por REST, WebSocket o [MCP](data-gateway/Mcp.md), y ven **un único dominio** (`Customers`, `Orders`,
`Products`) sin saber qué base de datos guarda cada entidad, su dialecto ni sus credenciales. El gateway decide, en un
solo lugar, quién ve y quién cambia qué, traduce cada consulta para cada fuente y devuelve el resultado.

!!! warning "A cada agente, solo los datos que necesita"
    Un agente de IA debe acceder a los datos **por medio de una [vista](schema/Views.md) y un [rol](schema/Roles.md)
    hechos para él**, acotados a lo que su tarea realmente necesita. **Los datos personales y sensibles no deben
    quedar expuestos a los agentes**: exclúyelos de la vista, o enmascáralos cuando el agente necesite reconocerlos.
    Todo lo que un agente lee llega también al proveedor de su modelo.

    **Justamente para esto el Data Gateway cuenta con vistas y roles**: la vista define qué entidades y propiedades
    existen y cuáles se enmascaran; el rol, qué filas se leen y qué se puede escribir. Se definen una sola vez, en el
    esquema, y el gateway los aplica en cada consulta, pida lo que pida el agente.

    Con un ejemplo y gráficos: [Vistas y roles](data-gateway/ViewsAndRoles.md).

![El Data Gateway entre los agentes de IA y servicios que usan los datos y las bases de datos y APIs que los guardan](data-gateway/images/position-v4.svg)

En el ejemplo, dos agentes de IA usan MCP, y un servicio en Java, uno en Go, una aplicación web y un reporte en C# usan
las APIs REST y WebSocket. Ninguno tiene una conexión a PostgreSQL, SQL Server, Oracle, MongoDB ni a la API de envíos:
solo la tiene el gateway. Para ellos es una caja negra con un dominio adentro.

Por dentro, el gateway corre [λORM](data-gateway/LambdaOrm.md), su motor: λORM convierte cada consulta del dominio
en las consultas de cada fuente, une sus resultados y aplica las vistas y los roles. Su lenguaje de consultas, sus
esquemas y sus dialectos están documentados en este wiki: [Consultas](queries/Query-Language.md) y
[Esquema](schema/Schema.md).

Por qué poner un gateway en medio, qué aporta en seguridad, rendimiento y operación, y la misma consulta desde cada
canal y sobre tres bases de datos: [Por qué un data gateway](data-gateway/Why.md).

## Un agente sobre tus datos {#ai-agents}

El gateway habla [MCP](data-gateway/Mcp.md): un agente explora el dominio y lo consulta con el rol de su usuario.

```sh
claude mcp add --transport http northwind http://gateway:8081/northwind/mcp --header "X-Api-Key: $KEY"
```

> *"¿Qué productos cuestan más de 50?"*: el agente lee el dominio del esquema desde las herramientas y llama a
> `orm_execute` con `Products.filter(p => p.price > 50).map(p => [p.name, p.price])`. Con un rol que solo lee, no
> puede cambiar nada.

Un agente nunca hace más de lo que permite su rol, así que **lo importante es qué vista y qué rol le das**:

- **Solo lo que necesita.** La vista lista las entidades y propiedades de su tarea, y el rol dice qué filas lee y si puede
  escribir. Lo que la vista no incluye no existe para el agente.
- **Sin datos personales ni sensibles.** Lo que el agente no necesita se excluye (`exclude: true`); lo que solo necesita
  reconocer se enmascara: `ana@example.com` se lee como `a**@example.com`. Marca los datos personales en el dominio con
  `pii`: `pii: mask` en la vista solo enmascara lo que está marcado.
- **Nunca el rol `default.owner`**, que lee y escribe todo el dominio.

```yaml
infrastructure:
  views:
    - name: support
      pii: mask                                    # enmascara lo que el dominio marca con pii
      entities:
        - name: Customers
          properties:
            - { name: "*" }
            - { name: taxId, exclude: true }       # no existe para el agente
        - { name: Orders }                         # y ninguna otra entidad
      roles:
        - name: agent
          entities:
            - { name: Customers, read: true }      # solo lee
            - { name: Orders, read: true }
```

Cómo elegir qué ve cada agente: [Roles y usuarios de los agentes](ai/Roles.md#view-or-role). Qué quitar y qué
enmascarar: [Seguridad con IA](ai/Security.md#mask). Para conectar uno, y ver su conexión en el IDE: [IA](ai/index.md).

## Sobre los productos que ya usas {#known-products}

λORM trae los esquemas de **411 productos conocidos**, muchos de ellos open source: Keycloak, Grafana, Odoo, Moodle, Gitea… Con uno de ellos,
un agente o un servicio consulta los datos de un producto que ya tienes instalado, con los roles que le des y sin
modelar sus tablas: [Productos conocidos](schema/KnownSchemas.md). Un ejemplo completo, paso a paso:
[Un agente sobre Keycloak](ai/Keycloak.md).

## Un lenguaje de consultas {#query-language}

Una consulta es una **expresión lambda** sobre el dominio: el código que escribirías sobre un array de objetos, con las
relaciones seguidas por su nombre. Los pedidos de los clientes de un país, con el nombre del cliente y las líneas de
cada pedido con su producto, los más nuevos primero:

```typescript
Orders
  .filter(p => p.customer.country == country && p.orderDate >= since)
  .include(p => [p.customer.map(c => c.name), p.details.include(d => d.product.map(q => q.name))])
  .sort(p => desc(p.orderDate))
  .page(1, 10)
```

- **Ya lo conoces.** Si usas `filter` y `map` sobre un array, sabes consultar tu negocio
  ([lo que es igual y lo que cambia](queries/Query-Language.md#what-changes)).
- **Es un texto: corre desde cualquier lado.** La escribes una vez, y el mismo texto corre
  desde las librerías cliente de Node.js, Java, Python, Go, C# y Rust, desde [`dgw`](clients/cli/index.md), desde HTTP
  (la [API REST](data-gateway/Rest.md), o [WebSocket](data-gateway/WebSocket.md)) y desde [MCP](data-gateway/Mcp.md)
  para agentes de IA
  ([la misma consulta, desde todas partes](data-gateway/Why.md#the-same-query-from-everywhere)).
- **Se escribe con ayuda.** En TypeScript, el editor completa entidades, propiedades y funciones, y el compilador
  encuentra los errores. El [IDE](ide/Queries.md) también completa y comprueba, y su
  [asistente](ide/QueryWizard.md) escribe la consulta a partir de un diagrama.
- **Simple.** Sin SQL en strings y sin joins que escribir: `p.customer.country` sigue una relación, y el join se
  deduce del esquema. La misma consulta en Prisma, SQLAlchemy, Entity Framework Core o Hasura es más larga
  ([Comparación](data-gateway/Comparison.md)).
- **Rápida.** Se compila una vez y se guarda; la base de datos hace los filtros, joins, agrupaciones y páginas; una
  relación es una consulta por nivel, nunca una por fila; una lectura grande va en streaming
  ([Rendimiento](Performance.md)).
- **Sobre cualquier base de datos, o varias.** λORM, el motor dentro del gateway, la convierte en SQL, en un pipeline
  de agregación de MongoDB, o en llamadas a una API, incluso cuando las entidades de una consulta están en **fuentes
  distintas**.

Llega a bases de datos relacionales, data warehouses, documentos, clave-valor, series temporales, búsqueda de texto y
APIs (REST, gRPC, MCP). Los dialectos: [Motores](schema/Engines.md#dialects).

**λORM y el Data Gateway están escritos en Rust**: un binario en la imagen de Docker
[`flaviorita/data-gateway`](https://hub.docker.com/r/flaviorita/data-gateway), con λORM adentro.

## Inicio rápido {#quick-start}

Con Docker (y Docker Compose), el ejemplo northwind de [Primeros pasos](data-gateway/GettingStarted.md): PostgreSQL,
el gateway y su IDE.

```sh
mkdir -p northwind/workspace && cd northwind
W=https://lambda-orm.github.io/wiki/data-gateway/northwind
curl -sO $W/docker-compose.yml
curl -sO $W/data-gateway.config.yaml
curl -sO $W/data.json
curl -s $W/lambdaORM.yaml -o workspace/lambdaORM.yaml
docker compose up -d
```

Crea las tablas con [`dgw`](clients/cli/index.md#install) e importa los datos:

```sh
export BACKEND_KEY=backend-demo-key
dgw profile set northwind --url http://localhost:8080 --admin-url http://localhost:9090 --api-key-env BACKEND_KEY
dgw profile use northwind && dgw login
dgw push --schema /
curl -X POST http://localhost:8080/stages/default/import -H "X-Api-Key: $BACKEND_KEY" \
  -H "Content-Type: application/json" -d @data.json
```

Y consúltalo, desde donde sea:

```sh
curl -X POST http://localhost:8080/execute -H "X-Api-Key: reader-demo-key" -H "Content-Type: application/json" \
  -d '{"query": "Products.filter(p => p.price > minPrice).map(p => [p.name, p.price])", "data": {"minPrice": 50}}'
```

El IDE está en `http://localhost:8090`. La guía explica cada paso, MCP y WebSocket:
[Primeros pasos](data-gateway/GettingStarted.md).

## ¿Es para ti? {#is-it-for-you}

**Sí, cuando** varias aplicaciones, en varios lenguajes, o agentes de IA comparten datos que están en una o varias
bases de datos, y quieres un modelo, un lenguaje de consultas y un juego de permisos para todos.

**Probablemente no, cuando:**

- Tu aplicación está en un lenguaje, habla con una base de datos, y quieres el ORM de su ecosistema, sus migraciones y
  su comunidad: un ORM.
- Quieres una API GraphQL con subscriptions, o una plataforma gestionada con auth y storage: Hasura o Supabase.
- Tus datos son un PostgreSQL y su seguridad ya son sus roles y su row level security: PostgREST.
- Estás en Azure con SQL Server o Cosmos DB: Data API builder.

## El ecosistema {#the-ecosystem}

| Proyecto | Publicado como | Qué es |
| --- | --- | --- |
| [Data Gateway](data-gateway/GettingStarted.md) | Docker [`flaviorita/data-gateway`](https://hub.docker.com/r/flaviorita/data-gateway) | el gateway en Rust, con [λORM](data-gateway/LambdaOrm.md) adentro: los esquemas por REST, MCP y WebSocket |
| [Data Gateway IDE](ide/index.md) | Docker [`flaviorita/data-gateway-ide`](https://hub.docker.com/r/flaviorita/data-gateway-ide) · [escritorio: Linux, Windows, macOS](ide/Download.md) | el IDE de los gateways: conexiones, explorador, consultas, diagramas, administración |
| [dgw](clients/cli/index.md) | [binarios para Linux, Windows, macOS](Downloads.md#dgw) · `go install` | la línea de comandos de un Data Gateway: terminales, scripts y pipelines |
| [Clientes](clients/index.md) | npm, Maven Central, NuGet, PyPI, el proxy de Go, crates.io ([Descargas](Downloads.md#clients)) | el cliente de un Data Gateway en Node.js, Java (y JPA), C#, Python, Go y Rust: una API sobre REST, WebSocket y MCP |
| [Componentes de UI](ide/Embedding.md) | [`@lambdaorm/ui`](https://www.npmjs.com/package/@lambdaorm/ui) | componentes de React: el editor de consultas, los resultados, el explorador y los diagramas |

Todo lo que se instala o se descarga, en una página: [Descargas](Downloads.md). El código del gateway, su IDE, sus
clientes y `dgw` está en [github.com/lambda-orm/data-gateway](https://github.com/lambda-orm/data-gateway).

## Por dónde seguir {#where-to-go-next}

| Quiero… | Empieza aquí |
| --- | --- |
| entender por qué, y qué aporta | [Por qué un data gateway](data-gateway/Why.md), [Características](Features.md) |
| levantar un gateway sobre una base de datos, paso a paso | [Primeros pasos](data-gateway/GettingStarted.md) |
| explorar y administrar los esquemas desde un navegador o el escritorio | [IDE](ide/index.md) |
| usar el gateway desde mi código o una terminal | [Clientes](clients/index.md) |
| aprender el lenguaje de consultas | [Consultas](queries/Query-Language.md) |
| definir el dominio, las fuentes y los stages | [Esquema](schema/Schema.md) |
| ver ejemplos completos, para cada cliente | [Uso](usage/Usage.md) y los [laboratorios](labs/index.md) |
| configurar, asegurar y desplegar el gateway | [Configuración](data-gateway/Configuration.md), [Seguridad](data-gateway/Security.md), [Operación](data-gateway/Operations.md) |
| saber qué está probado, y cómo pedir ayuda | [Pruebas, versiones y soporte](data-gateway/Support.md) |

## Comunidad {#community}

Las preguntas, ideas y comentarios son bienvenidos en [GitHub Discussions](https://github.com/lambda-orm/wiki/discussions).
Los problemas y pedidos van en los
[issues](https://github.com/lambda-orm/data-gateway/issues): [Pruebas, versiones y soporte](data-gateway/Support.md).

## Licencia {#license}

El Data Gateway, su IDE y λORM son source-available bajo la [Elastic License 2.0](https://github.com/lambda-orm/data-gateway/blob/main/LICENSE) (ELv2): se pueden usar,
modificar y redistribuir gratis, también en productos comerciales y en producción, pero no ofrecer a terceros como
servicio gestionado (hosted o managed). Para ofrecerlos como servicio gestionado, escribir al autor en
[GitHub Discussions](https://github.com/lambda-orm/wiki/discussions). `dgw` tiene la misma licencia; los clientes, la Apache License 2.0. Qué permite la licencia: [Licencia](usage/License.md).
