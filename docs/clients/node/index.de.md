# Node.js-Client {#node}

[`@lambdaorm/data-gateway-client-node`](https://www.npmjs.com/package/@lambdaorm/data-gateway-client-node) (0.10.0)
ist der Node.js-Client des Data Gateways: eine API über jeden Transport, gewählt durch das Schema der
Verbindungszeichenfolge, mit den Abfragen, den Repositories und den Typen des Modells von λORM. Dieselbe Abfrage gibt
dasselbe Ergebnis und derselbe Fehler denselben Code, egal über welchen Transport. Er tritt an die Stelle von
`@lambdaorm/client` und der Bibliothek `@lambdaorm/lib`, die veraltet sind: Die Anwendung öffnet die Datenbanken nicht
mehr, das Gateway tut es.

## Installation {#install}

```sh
npm install @lambdaorm/data-gateway-client-node
```

Er braucht Node 22 oder neuer und funktioniert aus einem ES-Modul (`import`) und aus CommonJS (`require`). Seine
einzigen Abhängigkeiten sind `@lambdaorm/base` (die Typen von λORM: `Queryable`, `QueryOptions`, `Metadata`…) und
`3xpr`; ein Modell der Domäne braucht nichts weiter. Der Quellcode liegt in
[packages/client-node](https://github.com/lambda-orm/data-gateway/tree/main/packages/client-node) des Repositorys des
Gateways, unter der MIT-Lizenz.

## Versionen und Kompatibilität {#versions}

Der Client arbeitet mit dem Gateway in Rust (`flaviorita/data-gateway`, 9.0 oder neuer: 9.0 ist seine erste Version in
Rust). Einige Operationen brauchen eine spätere Version; was das Gateway nicht hat, antwortet mit einem Fehler, nie mit
einem stillen Unterschied.

| Funktion | Client | Gateway |
| --- | --- | --- |
| `execute`, `executeScript`, `plan`, die Metadaten, `schema.*`, `stage.*`, benannte Abfragen | 0.1.0 | 9.0 |
| Repositories (`Repository`, `ReadRepository`, `WriteRepository`) | 0.3.0 | 9.0 |
| `general.ping()`, `general.schemas()`, `schema.typings()` | 0.5.0 | 9.0 |
| `stream()`, `streamBatches()` | 0.6.0 | 9.0 |
| Der Admin-Client (`createAdmin`) | 0.7.0 | 9.0 |
| `user` und `password` (Basic) | 0.8.0 | 9.0 |
| Interaktive Transaktionen, `traceparent`, `GatewayError.category`, `entity` und `action` | 0.8.0 | 9.6 |
| `whoami()`, `queries()`, `schema.typings()` über WebSocket und MCP | 0.8.0 | 9.6 |
| Die Funktionen von λORM typisiert für die Lambdas (`count`, `desc`…), `normalize()` | 0.9.0 | 9.6 |
| Der Admin-Client über das MCP von management (`{ transport: 'mcp' }`) | 0.10.0 | 9.6 |

Das Gateway in Rust bedient REST (`http://`), WebSocket (`ws://`) und MCP Streamable HTTP (`mcp+http://`). Der Client
spricht auch `mcp+sse://` und `mcp+ws://`, die Transporte des Gateways auf Node, das archiviert ist. Was das Gateway in
Rust (9.7.0) noch nicht kann, antwortet mit dem Status 501 (`NotImplementedError`): die Abonnements (`subscribe`), die
eingereihten Abfragen (`executeQueued`), die Freigaben (`approval`) und die Dateien (`files`). Siehe
[Node und Rust](../../data-gateway/Rust.md#not-yet).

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

## Was er exportiert {#exports}

| Export | Was es ist |
| --- | --- |
| `connect(url?, options?)`, `DataGatewayClient` | die Verbindung zu einem Schema ([Verbindung](Connection.md)) |
| `ConnectOptions`, `parseConnection`, `ConnectionTarget` | die Optionen einer Verbindung, und wie eine Verbindungszeichenfolge gelesen wird |
| `schema`, `stage`, `general`, `files` des Clients (`SchemaOperations`, `StageOperations`, `GeneralOperations`, `FileOperations`) | das Schema, die Stages, das Gateway und die Dateien ([Abfragen](Queries.md), [Streams und Dateien](Streams.md)) |
| `Transaction` | eine interaktive Transaktion ([Transaktionen](Transactions.md)) |
| `Repository`, `ReadRepository`, `WriteRepository`, `RepositoryOptions` | die Repositories ([Repositories](Repositories.md)) |
| `count`, `sum`, `avg`, `desc`, `upper`, `year`… | die Funktionen von λORM, typisiert, für die Lambdas einer Abfrage |
| `queryText`, `lambdaText`, `cleanLambda`, `Query` | der Text einer als Funktion geschriebenen Abfrage |
| `createAdmin`, `AdminClient`, `apiKey`, `basic`, `bearer` und ihre Typen | der Admin-Client ([Administration](Admin.md)) |
| `GatewayError`, `GatewayErrorCode`, `errorCode` | die Fehler ([Fehler](Errors.md)) |
| `isApprovalPending`, `ApprovalPending` | ein Schreiben, das auf eine Person wartet ([Abfragen](Queries.md#approvals)) |
| `Queryable`, `OneToMany`, `ManyToOne`, `OneToOne`, `QueryOptions`, `ScriptOptions`, `QueryPlan`, `Metadata`, `MetadataModel`, `MetadataParameter`, `MetadataConstraint` | aus `@lambdaorm/base`: die Typen eines Modells und der Optionen und Metadaten einer Abfrage |

## Dieser Abschnitt {#map}

| Seite | |
| --- | --- |
| [Verbindung](Connection.md) | die Verbindungszeichenfolge, die Transporte und wie man einen wählt, die Anmeldedaten (API-Schlüssel, Token, Basic), die Optionen, der Trace, das Schließen |
| [Abfragen](Queries.md) | `execute` und seine Daten, die Ergebnisse, die Optionen einer Abfrage, eine Abfrage als Funktion, Plan und Metadaten, benannte Abfragen, Skripte, das Schema und die Stages |
| [Streams und Dateien](Streams.md) | Lesen im Streaming, die Dateien des Gateways, die Benachrichtigungen und Abonnements |
| [Repositories und typisierte Abfragen](Repositories.md) | `dgw build`, das erzeugte Modell und die Repositories, `query()`, die Funktionen von λORM |
| [Transaktionen](Transactions.md) | interaktive Transaktionen, ihre Optionen und Fehler, Skripte als Alternative |
| [Administration](Admin.md) | der Admin-Client: Sitzungen, Workspaces, die `lambdaORM.yaml`, die Befehle als Jobs, der Code, über REST oder MCP |
| [Fehler](Errors.md) | `GatewayError`, seine Codes und was mit jedem zu tun ist |
| [Labs](Labs.md) | die Node-Labs, eines nach dem anderen |

Die allgemeine Seite der [Clients](../index.md) vergleicht die Clients nebeneinander; [dgw](../cli/index.md) ist die
Kommandozeile.
