# Cliente de Node.js {#node}

[`@lambdaorm/data-gateway-client-node`](https://www.npmjs.com/package/@lambdaorm/data-gateway-client-node) (0.10.0) es
el cliente de Node.js del Data Gateway: una API sobre todos los transportes, elegido por el esquema de la cadena de
conexión, con las consultas, los repositorios y los tipos del modelo de λORM. Necesita Node 22 o posterior. Ocupa el
lugar de `@lambdaorm/client` y de la librería `@lambdaorm/lib`, que están obsoletos.

```sh
npm install @lambdaorm/data-gateway-client-node
```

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

## Conectar {#connect}

`connect(url?, options?)` da un `DataGatewayClient`; `close()` lo cierra. La [cadena de conexión](../index.md#connection)
elige el transporte.

| Opción | Entorno | |
| --- | --- | --- |
| — | `DATA_GATEWAY_URL` | la cadena de conexión cuando `connect()` no recibe ninguna |
| `apiKey` | `DATA_GATEWAY_API_KEY` | enviada como `X-Api-Key` (o la cabecera de `apiKeyHeader`) |
| `token` | `DATA_GATEWAY_TOKEN` | enviado como `Authorization: Bearer <token>`; una función (`() => idp.accessToken()`) se consulta en cada petición |
| `user`, `password` | `DATA_GATEWAY_USER`, `DATA_GATEWAY_PASSWORD` | un usuario del gateway y su contraseña, como `Authorization: Basic` |
| `headers`, `timeout`, `stage` | | otras cabeceras, los milisegundos de cada operación (30000), el stage de cada consulta |
| `traceparent` | | una función que da el contexto W3C de la traza de cada petición |
| `onTruncated` | | MCP: una lista cortada en `mcp.maxRows` es el error `truncated` (por defecto), o `'return'` sus filas |

## Consultas {#queries}

| | |
| --- | --- |
| `execute(query, data?, options?)` | ejecuta una consulta: sus filas, o lo que responde una escritura |
| `executeScript(script, data?, options?)` | un script de λORM en una transacción (`scripts.enabled`) |
| `queries()`, `query(name, data?, options?)` | las consultas con nombre que la credencial puede usar, y una por su nombre |
| `plan`, `metadata`, `model`, `parameters`, `constraints` | lo que una consulta ejecutaría, leería, devolvería, necesitaría y comprobaría |
| `schema.entities()`, `schema.entity(name)`, `schema.search(text)`, `schema.describe(entities)`, … | el schema tal como lo cargó el gateway |
| `stage.exists(s)`, `stage.export(s)`, `stage.import(s, data)` | los datos de un stage |
| `general.version()`, `general.health()`, `general.ping()`, `general.schemas()`, `schema.typings()`, `whoami()` | [el gateway](../index.md#gateway-files) |

Una consulta también puede ser una función cuyo texto es una: `gateway.execute(() => Products.filter(p => p.price > 10))`.
Las opciones son las `QueryOptions` ([las opciones](../index.md#options)): `stage`, `view`, `context`, `includeNull`,
`includeEmpty`, `batchSize`.

## Repositorios {#repositories}

`Repository<TEntity, TQuery>` tiene los métodos de λORM (`insert`, `bulkInsert`, `update`, `updateAll`, `merge`,
`upsert`, `delete`, `bulkDelete`, `bulkMerge`, `deleteAll`, `list`, `distinct`, `first`, `last`, `query()`), cada uno
una consulta que el gateway ejecuta con los permisos de la credencial. `ReadRepository` y `WriteRepository` tienen solo
los que leen o escriben. [`dgw build`](../cli/index.md#build) escribe el modelo y un repositorio por entidad:

```sh
dgw build --out src/countries/domain    # model.ts, repositoryCountry.ts, repositoryState.ts
```

```ts
import { connect } from '@lambdaorm/data-gateway-client-node'
import { CountryRepository } from './countries/domain/repositoryCountry'

declare const iso3: string   // a variable of the data, declared for the compiler
const client = await connect('http://localhost:9291/lab', { apiKey: process.env.LAB_API_KEY })
const countries = new CountryRepository(client)
await countries.insert(argentina, p => p.states)
const arg = await countries.first({ iso3: 'ARG' }, p => p.iso3 == iso3, p => p.states)
```

## Consultas tipadas {#typed}

Las consultas de un repositorio son lambdas de TypeScript, tipadas por el modelo (`QryCountry`): el compilador
comprueba cada propiedad, y los valores van a los datos como variables, declaradas para el compilador, nunca al texto.
Las funciones de λORM se exportan tipadas (`count`, `sum`, `avg`, `max`, `min`, `asc`, `desc`, `nvl`, `upper`,
`round`, `year`…): el cliente escribe su texto y el gateway las ejecuta. `normalize()` da el texto de λORM que recibe
el gateway.

```ts
import { count, desc } from '@lambdaorm/data-gateway-client-node'

declare const letter: string, minimum: number

const byLetter = countries.query()
	.filter(p => p.name.startsWith(letter))
	.map(p => ({ country: p.name, code: p.iso3 }))
	.sort(p => p.country)
console.log(byLetter.normalize())
const rows = await byLetter.execute({ letter: 'A' })

const totals = await states.query()
	.having(p => count(p.id) > minimum)
	.map(p => ({ country: p.country.name, states: count(p.id) }))
	.sort(p => desc(p.states))
	.execute({ minimum: 30 })
```

## Transacciones {#transactions}

`executeScript` ejecuta un script de λORM en una transacción. Una transacción interactiva (gateway ≥ 9.6,
`transactions.enabled` y la acción `transaction`) queda abierta entre llamadas, como `orm.transaction` de la librería:

```ts
await gateway.transaction(async tx => {
	const category = await tx.execute('Categories.insert()', { name: 'Drinks' })
	await tx.execute('Products.insert()', { name: 'Mate', categoryId: category.id, price: 10 })
})   // committed when the work ends, rolled back when it throws

const tx = await gateway.begin()   // or by hand: tx.execute(), tx.commit(), tx.rollback()
```

## Streams {#stream}

`stream(query, data, options)` lee una consulta en streaming (REST y WebSocket): sus filas a medida que el gateway las
lee, nunca el resultado entero en memoria, `options.batchSize` filas por lote. Salir del bucle detiene la lectura en el
gateway; `streamBatches()` las da de a un lote ([streaming](../index.md#stream)).

```ts
for await (const p of gateway.stream<Product>('Products.map(p => ({ name: p.name, price: p.price }))', {}, { batchSize: 500 })) {
	console.log(p.name, p.price)
}
```

## Cliente de administración {#admin}

`createAdmin(url, options?)` es el cliente del puerto `management`: sesiones, workspaces y su `lambdaORM.yaml`, los
comandos de λORM como jobs, `build` y `structure`. Por REST por defecto; con `{ transport: 'mcp' }` por el MCP de
management ([el cliente de administración](../index.md#admin)). Las herramientas que escriben necesitan
`mcp.adminWrites: true` en el gateway; sin él fallan con `forbidden`.

```ts
import { apiKey, createAdmin } from '@lambdaorm/data-gateway-client-node'

const admin = createAdmin('http://localhost:9292', { transport: 'mcp' })
await admin.login(apiKey(process.env.LAB_API_KEY!))    // the session: always REST
const { text, version } = await admin.readSchema('lab')  // the tool admin_schema_get
const job = await admin.command('lab', 'push', { stage: 'default' })
console.log(await admin.tools())
```

## Errores {#errors}

Toda operación que falla lanza un `GatewayError`, con un `code` que es el mismo en todos los transportes
([los códigos](../index.md#errors)): `errorName`, `status`, `dbCode`, `category`, `entity`, `action` y `suggestions`
dicen más.

```ts
try {
	await gateway.execute('Categories.insert()', { name: 'Beverages' })
} catch (error) {
	if (error instanceof GatewayError && error.code === 'unique') { /* already exists */ }
}
```

## Labs {#labs}

Los [labs de Node](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node), cada uno un gateway en docker
compose y una aplicación que lo usa:

| Lab | |
| --- | --- |
| [Basic](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/01-basic) | servir un schema, `dgw build`, una primera consulta |
| [Queries](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/02-queries) | include, sort, page, map, group |
| [Repository](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/03-repository) | los repositorios que escribe `dgw build` |
| [Repository Query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/04-repository-query) | las consultas de un repositorio por sus cláusulas |
| [Transaction](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/05-transaction) | varias escrituras en un script |
| [Typed query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/06-typed-query) | lambdas tipadas por el modelo |
| [Fetch and read](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/10-fetch) | las bases de datos frente al schema |
| [Pull](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/11-pull) | el schema desde las bases de datos |
| [Introspect](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/12-introspect) | el schema desde un archivo de datos |
| [Incorporate](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/13-incorporate) | el schema, las tablas y los datos desde un archivo de datos |
