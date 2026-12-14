# Cliente de Node.js {#node}

[`@lambdaorm/data-gateway-client-node`](https://www.npmjs.com/package/@lambdaorm/data-gateway-client-node) (0.10.0) es
el cliente de Node.js del Data Gateway: una API sobre todos los transportes, elegido por el esquema de la cadena de
conexión, con las consultas, los repositorios y los tipos del modelo de λORM. La misma consulta da el mismo resultado,
y el mismo error el mismo código, sea cual sea el transporte. Ocupa el lugar de `@lambdaorm/client` y de la librería
`@lambdaorm/lib`, que están obsoletos: la aplicación ya no abre las bases de datos, lo hace el gateway.

## Instalar {#install}

```sh
npm install @lambdaorm/data-gateway-client-node
```

Necesita Node 22 o posterior, y funciona desde un módulo ES (`import`) y desde CommonJS (`require`). Sus únicas
dependencias son `@lambdaorm/base` (los tipos de λORM: `Queryable`, `QueryOptions`, `Metadata`…) y `3xpr`; un modelo
del dominio no necesita nada más. El código está en
[packages/client-node](https://github.com/lambda-orm/data-gateway/tree/main/packages/client-node) del repositorio del
gateway, con licencia MIT.

## Versiones y compatibilidad {#versions}

El cliente funciona con el gateway en Rust (`flaviorita/data-gateway`, 9.0 o posterior: 9.0 es su primera versión en
Rust). Algunas operaciones necesitan una versión posterior; lo que el gateway no tiene responde un error, nunca una
diferencia silenciosa.

| Funcionalidad | Cliente | Gateway |
| --- | --- | --- |
| `execute`, `executeScript`, `plan`, los metadatos, `schema.*`, `stage.*`, consultas con nombre | 0.1.0 | 9.0 |
| Repositorios (`Repository`, `ReadRepository`, `WriteRepository`) | 0.3.0 | 9.0 |
| `general.ping()`, `general.schemas()`, `schema.typings()` | 0.5.0 | 9.0 |
| `stream()`, `streamBatches()` | 0.6.0 | 9.0 |
| El cliente de administración (`createAdmin`) | 0.7.0 | 9.0 |
| `user` y `password` (Basic) | 0.8.0 | 9.0 |
| Transacciones interactivas, `traceparent`, `GatewayError.category`, `entity` y `action` | 0.8.0 | 9.6 |
| `whoami()`, `queries()`, `schema.typings()` sobre WebSocket y MCP | 0.8.0 | 9.6 |
| Las funciones de λORM tipadas para las lambdas (`count`, `desc`…), `normalize()` | 0.9.0 | 9.6 |
| El cliente de administración sobre el MCP de management (`{ transport: 'mcp' }`) | 0.10.0 | 9.6 |

El gateway en Rust sirve REST (`http://`), WebSocket (`ws://`) y MCP Streamable HTTP (`mcp+http://`). El cliente
también habla `mcp+sse://` y `mcp+ws://`, los transportes del gateway sobre Node, que está archivado. Lo que el gateway
en Rust (9.7.0) aún no hace responde el estado 501 (`NotImplementedError`): las suscripciones (`subscribe`), las
consultas encoladas (`executeQueued`), las aprobaciones (`approval`) y los archivos (`files`). Ver
[Node y Rust](../../data-gateway/Rust.md#not-yet).

## Paso a paso {#step-by-step}

Estos pasos usan el gateway de [Primeros pasos](../../data-gateway/GettingStarted.md) (Northwind: `docker compose up -d`
y los datos importados). Sus claves son `reader-demo-key` (lee) y `backend-demo-key` (también escribe).

**1. El proyecto.**

```sh
mkdir shop && cd shop
npm init -y && npm pkg set type=module
npm install @lambdaorm/data-gateway-client-node
npm install -D typescript tsx @types/node
```

**2. Dónde está el gateway.** La cadena de conexión y la credencial quedan fuera del código, en el entorno:

```sh
export DATA_GATEWAY_URL=http://localhost:8080/
export DATA_GATEWAY_API_KEY=reader-demo-key
```

**3. Una conexión para la aplicación.** `src/gateway.ts` la abre la primera vez que se necesita:

```ts
import { connect, DataGatewayClient } from '@lambdaorm/data-gateway-client-node'

let client: Promise<DataGatewayClient> | undefined

/** the connection of the application (DATA_GATEWAY_URL, DATA_GATEWAY_API_KEY): opened once, then shared */
export const gateway = (): Promise<DataGatewayClient> =>
	(client ??= connect().catch(error => { client = undefined; throw error }))

export const closeGateway = async (): Promise<void> => {
	if (client) await (await client).close()
}
```

**4. Las consultas.** `src/products.ts`: una consulta es el texto de una expresión de λORM, con sus valores aparte, en
sus datos:

```ts
import { GatewayError } from '@lambdaorm/data-gateway-client-node'
import { gateway } from './gateway.js'

export interface Product { name: string, price: number }

export const expensiveProducts = async (minPrice: number): Promise<Product[]> =>
	(await gateway()).execute<Product[]>(
		'Products.filter(p => p.price > minPrice).map(p => ({ name: p.name, price: p.price })).sort(p => desc(p.price)).page(1, 3)',
		{ minPrice })

/** false when the category already exists */
export const addCategory = async (name: string): Promise<boolean> => {
	try {
		await (await gateway()).execute('Categories.insert()', { name })
		return true
	} catch (error) {
		if (error instanceof GatewayError && error.code === 'unique') return false
		throw error
	}
}
```

**5. Ejecutarlo.** `src/index.ts`:

```ts
import { GatewayError } from '@lambdaorm/data-gateway-client-node'
import { closeGateway } from './gateway.js'
import { addCategory, expensiveProducts } from './products.js'

try {
	console.log(await expensiveProducts(50))
	console.log(await addCategory('Beverages'))
} catch (error) {
	if (!(error instanceof GatewayError)) throw error
	console.error(`${error.code}: ${error.message}`)
} finally {
	await closeGateway()
}
```

```sh
npx tsx src/index.ts
```

```text
[
  { name: 'Côte de Blaye', price: 263.5 },
  { name: 'Thüringer Rostbratwurst', price: 123.79 },
  { name: 'Mishi Kobe Niku', price: 97 }
]
forbidden: "reader" may not write Categories (shop.reader, stage default)
```

La lectura funciona; la escritura se rechaza antes de llegar a la base de datos, con el código `forbidden`. Con la
clave que escribe (`DATA_GATEWAY_API_KEY=backend-demo-key npx tsx src/index.ts`), `addCategory('Beverages')` responde
`false`: la categoría existe, y el cliente da el código `unique` sea cual sea la base de datos.

**6. Otro transporte.** Solo cambia la cadena de conexión:

```sh
DATA_GATEWAY_URL=ws://localhost:8083/ npx tsx src/index.ts          # WebSocket
DATA_GATEWAY_URL=mcp+http://localhost:8081/ npx tsx src/index.ts    # MCP
```

## Lo que exporta {#exports}

| Exportación | Qué es |
| --- | --- |
| `connect(url?, options?)`, `DataGatewayClient` | la conexión a un esquema ([Conexión](Connection.md)) |
| `ConnectOptions`, `parseConnection`, `ConnectionTarget` | las opciones de una conexión, y cómo se lee una cadena de conexión |
| `schema`, `stage`, `general`, `files` del cliente (`SchemaOperations`, `StageOperations`, `GeneralOperations`, `FileOperations`) | el esquema, los stages, el gateway y los archivos ([Consultas](Queries.md), [Streams y archivos](Streams.md)) |
| `Transaction` | una transacción interactiva ([Transacciones](Transactions.md)) |
| `Repository`, `ReadRepository`, `WriteRepository`, `RepositoryOptions` | los repositorios ([Repositorios](Repositories.md)) |
| `count`, `sum`, `avg`, `desc`, `upper`, `year`… | las funciones de λORM, tipadas, para las lambdas de una consulta |
| `queryText`, `lambdaText`, `cleanLambda`, `Query` | el texto de una consulta escrita como función |
| `createAdmin`, `AdminClient`, `apiKey`, `basic`, `bearer` y sus tipos | el cliente de administración ([Administración](Admin.md)) |
| `GatewayError`, `GatewayErrorCode`, `errorCode` | los errores ([Errores](Errors.md)) |
| `isApprovalPending`, `ApprovalPending` | una escritura que espera a una persona ([Consultas](Queries.md#approvals)) |
| `Queryable`, `OneToMany`, `ManyToOne`, `OneToOne`, `QueryOptions`, `ScriptOptions`, `QueryPlan`, `Metadata`, `MetadataModel`, `MetadataParameter`, `MetadataConstraint` | de `@lambdaorm/base`: los tipos de un modelo y de las opciones y metadatos de una consulta |

## Esta sección {#map}

| Página | |
| --- | --- |
| [Conexión](Connection.md) | la cadena de conexión, los transportes y cómo elegir uno, la credencial (API key, token, Basic), las opciones, la traza, el cierre |
| [Consultas](Queries.md) | `execute` y sus datos, los resultados, las opciones de una consulta, una consulta como función, plan y metadatos, consultas con nombre, scripts, el esquema y los stages |
| [Streams y archivos](Streams.md) | lecturas en streaming, los archivos del gateway, las notificaciones y suscripciones |
| [Repositorios y consultas tipadas](Repositories.md) | `dgw build`, el modelo y los repositorios generados, `query()`, las funciones de λORM |
| [Transacciones](Transactions.md) | transacciones interactivas, sus opciones y errores, los scripts como alternativa |
| [Administración](Admin.md) | el cliente de administración: sesiones, workspaces, el `lambdaORM.yaml`, los comandos como jobs, el código, sobre REST o MCP |
| [Errores](Errors.md) | `GatewayError`, sus códigos y qué hacer con cada uno |
| [Labs](Labs.md) | los labs de Node, uno por uno |

La página general de los [clientes](../index.md) compara los clientes lado a lado; [dgw](../cli/index.md) es la línea
de comandos.
