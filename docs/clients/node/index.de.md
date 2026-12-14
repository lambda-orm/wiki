# Node.js-Client {#node}

[`@lambdaorm/data-gateway-client-node`](https://www.npmjs.com/package/@lambdaorm/data-gateway-client-node) (0.10.0)
ist der Node.js-Client des Data Gateways: eine API über jeden Transport, gewählt durch das Schema der
Verbindungszeichenfolge, mit den Abfragen, den Repositories und den Typen des Modells von λORM. Er braucht Node 22
oder neuer. Er tritt an die Stelle von `@lambdaorm/client` und der Bibliothek `@lambdaorm/lib`, die veraltet sind.

```sh
npm install @lambdaorm/data-gateway-client-node
```

## Schritt für Schritt {#step-by-step}

Diese Schritte nutzen das Gateway aus [Erste Schritte](../../data-gateway/GettingStarted.md) (Northwind:
`docker compose up -d` und die Daten importiert). Seine Schlüssel sind `reader-demo-key` (liest) und
`backend-demo-key` (schreibt auch).

**1. Das Projekt.**

```sh
mkdir shop && cd shop
npm init -y && npm pkg set type=module
npm install @lambdaorm/data-gateway-client-node
npm install -D typescript tsx @types/node
```

**2. Wo das Gateway ist.** Die Verbindungszeichenfolge und die Zugangsdaten bleiben außerhalb des Codes, in der
Umgebung:

```sh
export DATA_GATEWAY_URL=http://localhost:8080/
export DATA_GATEWAY_API_KEY=reader-demo-key
```

**3. Eine Verbindung für die Anwendung.** `src/gateway.ts` öffnet sie beim ersten Bedarf:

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

**4. Die Abfragen.** `src/products.ts`: Eine Abfrage ist der Text eines λORM-Ausdrucks, ihre Werte getrennt, in ihren
Daten:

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

**5. Ausführen.** `src/index.ts`:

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

Das Lesen funktioniert; das Schreiben wird abgelehnt, bevor es die Datenbank erreicht, mit dem Code `forbidden`. Mit
dem Schlüssel, der schreibt (`DATA_GATEWAY_API_KEY=backend-demo-key npx tsx src/index.ts`), antwortet
`addCategory('Beverages')` mit `false`: Die Kategorie existiert, und der Client gibt den Code `unique`, egal welche
Datenbank.

**6. Ein anderer Transport.** Nur die Verbindungszeichenfolge ändert sich:

```sh
DATA_GATEWAY_URL=ws://localhost:8083/ npx tsx src/index.ts          # WebSocket
DATA_GATEWAY_URL=mcp+http://localhost:8081/ npx tsx src/index.ts    # MCP
```

## Verbinden {#connect}

`connect(url?, options?)` gibt einen `DataGatewayClient`; `close()` schließt ihn. Die
[Verbindungszeichenfolge](../index.md#connection) wählt den Transport.

| Option | Umgebung | |
| --- | --- | --- |
| — | `DATA_GATEWAY_URL` | die Verbindungszeichenfolge, wenn `connect()` keine bekommt |
| `apiKey` | `DATA_GATEWAY_API_KEY` | gesendet als `X-Api-Key` (oder der Header von `apiKeyHeader`) |
| `token` | `DATA_GATEWAY_TOKEN` | gesendet als `Authorization: Bearer <token>`; eine Funktion (`() => idp.accessToken()`) wird bei jeder Anfrage gefragt |
| `user`, `password` | `DATA_GATEWAY_USER`, `DATA_GATEWAY_PASSWORD` | ein Benutzer des Gateways und sein Passwort, als `Authorization: Basic` |
| `headers`, `timeout`, `stage` | | weitere Header, die Millisekunden jeder Operation (30000), der Stage jeder Abfrage |
| `traceparent` | | eine Funktion, die den W3C-Kontext des Traces jeder Anfrage liefert |
| `onTruncated` | | MCP: Eine bei `mcp.maxRows` abgeschnittene Liste ist der Fehler `truncated` (Standard), oder `'return'` ihre Zeilen |

## Abfragen {#queries}

| | |
| --- | --- |
| `execute(query, data?, options?)` | führt eine Abfrage aus: ihre Zeilen, oder was ein Schreibvorgang antwortet |
| `executeScript(script, data?, options?)` | ein Skript von λORM in einer Transaktion (`scripts.enabled`) |
| `queries()`, `query(name, data?, options?)` | die benannten Abfragen, die die Zugangsdaten nutzen dürfen, und eine über ihren Namen |
| `plan`, `metadata`, `model`, `parameters`, `constraints` | was eine Abfrage ausführen, lesen, zurückgeben, brauchen und prüfen würde |
| `schema.entities()`, `schema.entity(name)`, `schema.search(text)`, `schema.describe(entities)`, … | das Schema, wie das Gateway es geladen hat |
| `stage.exists(s)`, `stage.export(s)`, `stage.import(s, data)` | die Daten eines Stage |
| `general.version()`, `general.health()`, `general.ping()`, `general.schemas()`, `schema.typings()`, `whoami()` | [das Gateway](../index.md#gateway-files) |

Eine Abfrage kann auch eine Funktion sein, deren Text eine ist: `gateway.execute(() => Products.filter(p => p.price > 10))`.
Die Optionen sind die `QueryOptions` ([die Optionen](../index.md#options)): `stage`, `view`, `context`, `includeNull`,
`includeEmpty`, `batchSize`.

## Repositories {#repositories}

`Repository<TEntity, TQuery>` hat die Methoden von λORM (`insert`, `bulkInsert`, `update`, `updateAll`, `merge`,
`upsert`, `delete`, `bulkDelete`, `bulkMerge`, `deleteAll`, `list`, `distinct`, `first`, `last`, `query()`), jede eine
Abfrage, die das Gateway mit den Berechtigungen der Zugangsdaten ausführt. `ReadRepository` und `WriteRepository`
haben nur die lesenden bzw. schreibenden. [`dgw build`](../cli/index.md#build) schreibt das Modell und ein Repository pro
Entität:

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

## Typisierte Abfragen {#typed}

Die Abfragen eines Repositorys sind TypeScript-Lambdas, typisiert durch das Modell (`QryCountry`): Der Compiler prüft
jede Eigenschaft, und die Werte gehen als Variablen in die Daten, für den Compiler deklariert, nie in den Text. Die
Funktionen von λORM werden typisiert exportiert (`count`, `sum`, `avg`, `max`, `min`, `asc`, `desc`, `nvl`, `upper`,
`round`, `year`…): Der Client schreibt ihren Text, und das Gateway führt sie aus. `normalize()` gibt den Text von λORM,
den das Gateway erhält.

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

## Transaktionen {#transactions}

`executeScript` führt ein Skript von λORM in einer Transaktion aus. Eine interaktive Transaktion (Gateway ≥ 9.6,
`transactions.enabled` und die Aktion `transaction`) bleibt über mehrere Aufrufe offen, wie `orm.transaction` der
Bibliothek:

```ts
await gateway.transaction(async tx => {
	const category = await tx.execute('Categories.insert()', { name: 'Drinks' })
	await tx.execute('Products.insert()', { name: 'Mate', categoryId: category.id, price: 10 })
})   // committed when the work ends, rolled back when it throws

const tx = await gateway.begin()   // or by hand: tx.execute(), tx.commit(), tx.rollback()
```

## Streams {#stream}

`stream(query, data, options)` liest eine Abfrage im Streaming (REST und WebSocket): ihre Zeilen, so wie das Gateway
sie liest, nie das ganze Ergebnis im Speicher, `options.batchSize` Zeilen pro Stapel. Die Schleife zu verlassen stoppt
das Lesen im Gateway; `streamBatches()` gibt sie stapelweise ([Streaming](../index.md#stream)).

```ts
for await (const p of gateway.stream<Product>('Products.map(p => ({ name: p.name, price: p.price }))', {}, { batchSize: 500 })) {
	console.log(p.name, p.price)
}
```

## Admin-Client {#admin}

`createAdmin(url, options?)` ist der Client des Ports `management`: Sitzungen, Workspaces und ihre `lambdaORM.yaml`,
die Befehle von λORM als Jobs, `build` und `structure`. Standardmäßig über REST; mit `{ transport: 'mcp' }` über das
MCP von management ([der Admin-Client](../index.md#admin)). Die Tools, die schreiben, brauchen `mcp.adminWrites: true` im
Gateway; ohne das schlagen sie mit `forbidden` fehl.

```ts
import { apiKey, createAdmin } from '@lambdaorm/data-gateway-client-node'

const admin = createAdmin('http://localhost:9292', { transport: 'mcp' })
await admin.login(apiKey(process.env.LAB_API_KEY!))    // the session: always REST
const { text, version } = await admin.readSchema('lab')  // the tool admin_schema_get
const job = await admin.command('lab', 'push', { stage: 'default' })
console.log(await admin.tools())
```

## Fehler {#errors}

Jede fehlgeschlagene Operation wirft einen `GatewayError`, mit einem `code`, der auf jedem Transport gleich ist
([die Codes](../index.md#errors)): `errorName`, `status`, `dbCode`, `category`, `entity`, `action` und `suggestions`
sagen mehr.

```ts
try {
	await gateway.execute('Categories.insert()', { name: 'Beverages' })
} catch (error) {
	if (error instanceof GatewayError && error.code === 'unique') { /* already exists */ }
}
```

## Labs {#labs}

Die [Node-Labs](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node), jedes ein Gateway in docker
compose und eine Anwendung, die es nutzt:

| Lab | |
| --- | --- |
| [Basic](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/01-basic) | ein Schema bereitstellen, `dgw build`, eine erste Abfrage |
| [Queries](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/02-queries) | include, sort, page, map, group |
| [Repository](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/03-repository) | die Repositories, die `dgw build` schreibt |
| [Repository Query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/04-repository-query) | die Abfragen eines Repositorys über ihre Klauseln |
| [Transaction](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/05-transaction) | mehrere Schreibvorgänge in einem Skript |
| [Typed query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/06-typed-query) | Lambdas, typisiert durch das Modell |
| [Fetch and read](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/10-fetch) | die Datenbanken gegenüber dem Schema |
| [Pull](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/11-pull) | das Schema aus den Datenbanken |
| [Introspect](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/12-introspect) | das Schema aus einer Datendatei |
| [Incorporate](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/13-incorporate) | das Schema, die Tabellen und die Daten aus einer Datendatei |
