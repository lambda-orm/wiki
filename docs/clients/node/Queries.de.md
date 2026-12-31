# Abfragen {#queries}

Eine Abfrage ist der Text eines [λORM-Ausdrucks](../../queries/Query-Language.md); ihre Werte stehen getrennt in ihren
Daten, als Variablen. Das Gateway prüft sie gegen die Rolle der Anmeldedaten, übersetzt sie in den Dialekt jeder Quelle
und führt sie aus. Die Beispiele nutzen das Gateway aus [Erste Schritte](../../data-gateway/GettingStarted.md)
(Northwind).

## execute {#execute}

`execute<T = any>(query, data?, options?): Promise<T>` führt eine Abfrage aus und antwortet mit ihrem Ergebnis:

```ts
interface Product { name: string, price: number }

const products = await gateway.execute<Product[]>(
	'Products.filter(p => p.price > minPrice).map(p => ({ name: p.name, price: p.price })).sort(p => desc(p.price)).page(1, 3)',
	{ minPrice: 50 })
```

| Die Abfrage | Was sie antwortet |
| --- | --- |
| ein Lesen (`filter`, `map`, `include`, `first`…) | ihre Zeilen, ein Array |
| `insert()`, `bulkInsert()` | die eingefügten Daten |
| `update()`, `updateAll()`, `delete()`, `deleteAll()` | die Zahl der geänderten Zeilen (`0`, wenn nichts passte) |
| `bulkDelete()` | die Anzahl der gelöschten Zeilen (`number`; Gateway ≥ 9.38.7) |
| `merge()`, `upsert()`, `bulkMerge()` | was λORM für sie antwortet |

`T` ist nur, was der Code zu bekommen behauptet: Der Client prüft die Zeilen nicht. [`dgw build`](Repositories.md)
schreibt die Typen der Entitäten, und [`model()`](#metadata) sagt die Form eines Ergebnisses.

**Die Daten.** Jeder Name der Abfrage, der nicht zu einer Entität gehört, ist eine Variable, und ihr Wert steht in den
Daten. Bei einem Schreiben sind die Daten die Entität selbst:

```ts
await gateway.execute('Categories.insert()', { name: 'Drinks', description: 'Soft drinks' })
await gateway.execute('Products.update(p => ({ price: price })).filter(p => p.id == id)', { id: 1, price: 19 })
await gateway.execute('Orders.insert().include(p => p.details)', {
	customerId: 'ALFKI', orderDate: '2026-12-14', details: [{ productId: 1, unitPrice: 18, quantity: 2 }]
})
```

Ein Wert kommt nie in den Text: Der Text einer Abfrage kann so, wie er ist, protokolliert, gecacht und autorisiert
werden, und nichts, was der Benutzer schreibt, wird Teil davon. Die Operatoren und Funktionen sind die der
[Abfragesprache](../../queries/Query-Language.md); die Klauseln die von [Select](../../queries/Select.md),
[Include](../../queries/Include.md), [Grouping](../../queries/Grouping.md), [Insert](../../queries/Insert.md),
[Update](../../queries/Update.md) und [Delete](../../queries/Delete.md).

**Was ein Lesen weglässt.** Ein Lesen antwortet nicht mit den Eigenschaften, deren Wert `null`, `""` oder `[]` ist; die
Optionen `includeNull` und `includeEmpty` behalten sie.

## Die Optionen einer Abfrage {#options}

Das letzte Argument von `execute`, `stream`, `query`, `plan` und `executeScript` ist ein `QueryOptions` (aus
`@lambdaorm/base`):

| Option | |
| --- | --- |
| `stage` | die Stage, auf der die Abfrage läuft; standardmäßig die von `connect` oder die erste Stage des Schemas |
| `view` | die [View und Rolle](../../data-gateway/Security.md#choice) des Benutzers, `<view>.<role>`, unter denen der Anmeldedaten |
| `context` | Werte des [Kontexts](../../data-gateway/Security.md#context) der Abfrage: nur die Schlüssel, die das Schema den Client wählen lässt |
| `includeNull`, `includeEmpty` | ein Lesen behält die Eigenschaften, die `null` sind, oder `""` und `[]` |
| `maxRows` | die höchste Zeilenzahl eines Lesens, bis zum `maxRows` der Rolle: eine mehr ist der Fehler `invalid` (`TooManyRowsError`) |
| `batchSize` | die Zeilen jedes Batches eines [Streams](Streams.md) (1 bis 10 000) |

```ts
const rows = await gateway.execute('Customers.map(p => ({ id: p.id, region: p.region }))', {},
	{ stage: 'default', view: 'shop.reader', includeNull: true })
```

Was die Anmeldedaten nicht wählen dürfen (eine Stage, eine View oder ein Kontextschlüssel, die nicht ihre sind), lehnt
das Gateway ab; der Client sendet die Optionen, wie sie sind.

## Eine Abfrage als Funktion {#lambda}

Eine Abfrage kann als Funktion geschrieben werden, deren Rumpf die Abfrage ist; der Client sendet den Text ihres
Rumpfs:

```ts
import { Countries, States } from './countries/domain/model'

await client.execute(() => Countries.bulkInsert().include(p => p.states), data)
const result = await client.execute(() => Countries.filter(p => p.iso3 === 'ARG')
	.include(p => p.states.map(p => p.name).filter(p => p.name.startsWith('C'))))
```

`Countries` und `States` sind die `Queryable` des Modells, das [`dgw build`](Repositories.md#build) schreibt: Der
Compiler prüft die Eigenschaften, und die Funktion wird in Node nie ausgeführt. Was geht, ist ihr Text, also geht eine
Variable des Programms in der Lambda als ihr Name, nicht als ihr Wert: Deklarieren Sie sie für den Compiler und geben
Sie ihren Wert in den Daten.

```ts
declare const minimum: number   // nur für den Compiler: ihr Wert steht in den Daten
const rows = await client.execute(() => States.filter(p => p.id > minimum), { minimum: 30 })
```

Was ein Compiler für einen Import schreibt (`model_1.Countries` von tsc in CommonJS, `(0, lib_1.count)(p.id)`,
`import_x.count` von esbuild), wird entfernt, bevor die Abfrage geht. `queryText(query)` gibt den Text, der gesendet
würde; `lambdaText(source)` und `cleanLambda(text)` sind die Schritte, die es nutzt.

## Wie die Zeilen ankommen {#rows}

Seit 0.17.0, mit einem Gateway ≥ 9.50.0 und über `http(s)://`, kommen die Zeilen binär an (`application/vnd.lambdaorm.rows`): bei `execute`, den
benannten Abfragen, den Repositorys und den interaktiven Transaktionen. Die großen Lesungen und die Includes brauchen 20 bis 40 % weniger Zeit und weniger Speicher;
eine Zeile pro Aufruf, dasselbe. Es ist nichts zu ändern: Die Werte sind die des JSON (ein Datum ist weiterhin ein Text).

Ein älteres Gateway antwortet mit JSON, ebenso die Lesungen im Streaming, die Skripte, WebSocket und MCP.

## Plan und Metadaten {#metadata}

Was eine Abfrage täte, ohne sie auszuführen:

| Methode | Was sie antwortet |
| --- | --- |
| `plan(query, options?)` | die Sätze, die sie ausführen würde: `{ entity, dialect, source, sentence, children?, inMemory? }` (`QueryPlan`) |
| `model(query)` | die Form ihres Ergebnisses: `[{ name, type, required?, enum?, children? }]` (`MetadataModel[]`) |
| `parameters(query)` | die Variablen, die sie in ihren Daten braucht: `[{ name, type, children? }]` (`MetadataParameter[]`) |
| `constraints(query)` | die Constraints ihrer Entitäten: `{ entity, constraints, children? }` (`MetadataConstraint`) |
| `metadata(query)` | ihr analysierter Baum: jeder Satz mit Aktion, Entität, Spalten, Parametern und Constraints (`Metadata`) |

```ts
const query = 'Orders.filter(p => p.customerId == customerId).include(p => p.details)'
const plan = await gateway.plan(query)
console.log(plan.dialect, plan.sentence)            // PostgreSQL SELECT o.OrderID AS "id", …
for (const child of plan.children ?? []) console.log(child.entity, child.sentence)
console.log(await gateway.parameters(query))        // [ { name: 'customerId', type: 'string' } ]
console.log(await gateway.model(query))             // [ { name: 'id', type: 'integer' }, …, { name: 'details', type: 'Orders.details[]', children: […] } ]
```

Eine Abfrage über Quellen hinweg hat `inMemory`: was nach ihren Sätzen im Speicher läuft
([Über Quellen](../../queries/CrossSource.md)). Mehr in [Metadaten](../../queries/Metadata.md).

## Benannte Abfragen {#named-queries}

Die Abfragen der Projekte des Schemas (`application.projects`) können über ihren Namen aufgerufen werden,
`[<namespace>.]<query>`, mit ihren Parametern; der Client sieht nie ihren Text
([benannte Abfragen](../../data-gateway/Rest.md#named-queries)).

```ts
const list = await gateway.queries()   // die, die diese Anmeldedaten nutzen dürfen
for (const q of list) console.log(q.name, q.parameters.map(p => p.name), q.writes)
// Northwind.customersOf [ 'country' ] false

const customers = await gateway.query('Northwind.customersOf', { country: 'Germany' })
```

`queries()` antwortet `{ name, description?, parameters, model, writes }` für jede. `query(name, data?, options?)`
führt eine aus; über MCP ruft es das Tool `query_[<namespace>__]<query>` auf (ein Toolname hat keinen Punkt). Über das
Gateway führt `query()` nur die Elemente mit `type: query` aus. Ein Skript eines Projekts wird aus einem anderen
Skript mit `orm.executeQuery(name, data, options)` aufgerufen und ist gesperrt, bis seine Tests bestehen
([ein Skript in einem Projekt](../../usage/Script.md#a-script-with-a-name-in-a-project)).

[`dgw build`](Repositories.md#build) schreibt `queries.ts`, wenn das Schema benannte Abfragen hat: eine Klasse pro
Namespace mit einer Methode pro Abfrage, typisiert durch ihre Parameter und ihr Ergebnis:

```ts
import { NorthwindQueries } from './domain/queries'

const northwind = new NorthwindQueries(gateway)          // optional: QueryOptions jeder Abfrage
const customers = await northwind.customersOf({ country: 'Germany' })
```

## Skripte {#scripts}

`executeScript<T = any>(script, data?, options?): Promise<T>` führt ein [Skript von λORM](../../usage/Script.md) aus:
mehrere Abfragen und die Logik dazwischen, in einer Transaktion des Gateways. Es antwortet mit dem Wert seiner letzten
Anweisung; schlägt es fehl, bleibt nichts davon.

```ts
const script = `
	orm.execute("Countries.insert().include(p => p.states)", country);
	orm.execute("Countries.updateAll(p => ({ name: name })).filter(p => p.iso3 == iso3)", { name: "Argentina!", iso3: country.iso3 });
	orm.execute("Countries.filter(p => p.iso3 == iso3).include(p => p.states)", { iso3: country.iso3 })
`
const inserted = await client.executeScript(script, { country })
```

- Das Gateway braucht `scripts: { enabled: true }` in seiner Konfiguration und die Rolle die Aktion `script`; ohne sie
  ist der Fehler `forbidden`.
- `throw { status: 422, message: '…' }` im Skript rollt es zurück und ist der Fehler des Aufrufs, mit diesem Status
  (`422` ist der Code `invalid`, `404` ist `not_found`).
- Im Gateway hat ein Skript `orm.execute(query, data)` und `orm.executeQuery(name, data, options)`. Seine
  Grenzen kommen nur aus der Konfiguration (`scripts: { maxLength: 20000, timeoutMs: 30000, maxIterations: 100000 }`):
  `timeout` und `maxIterations` von `ScriptOptions` werden ignoriert.
- `stage` und `view` seiner Optionen sind die seiner Transaktion.

Ein Skript ist ein Aufruf; eine [interaktive Transaktion](Transactions.md) hält die Logik in der Anwendung.

## Schreiben, das auf eine Person wartet {#approvals}

Ein Schreiben kann [auf die Freigabe einer Person warten](../../data-gateway/Security.md#approvals): `execute`,
`query` oder `executeScript` antworten sofort `{ approval, status: 'pending', expiresAt, message }`, und
`approval(id)` sagt seinen Zustand (`pending`, `approved`, `done` mit seinem `result`, `failed`, `rejected` mit seinem
`reason`, `expired`):

```ts
import { isApprovalPending } from '@lambdaorm/data-gateway-client-node'

const result = await gateway.execute('Products.deleteAll()')
if (isApprovalPending(result)) console.log((await gateway.approval(result.approval)).status)
```

Die Freigaben sind im Gateway noch nicht verfügbar: `approval()` antwortet mit dem Status 501.

## Das Schema {#schema}

`gateway.schema` liest das Schema, wie das Gateway es geladen hat, gefiltert nach der Rolle der Anmeldedaten. Ein Name,
den es nicht gibt, schlägt mit dem Code `not_found` fehl.

| Methode | Was sie antwortet |
| --- | --- |
| `schema.schema()` | das ganze Schema |
| `schema.version()` | `{ version }` des Schemas |
| `schema.domain()` | die Domäne: Entitäten und Enums |
| `schema.entities()`, `schema.entity(name)` | die Entitäten, oder eine |
| `schema.enums()`, `schema.enum(name)` | die Enums, oder eines |
| `schema.sources()`, `schema.source(name)` | die Quellen: `{ name, dialect }` |
| `schema.mappings()`, `schema.mapping(name)`, `schema.entityMapping(mapping, entity)` | die Mappings, eines, oder eine Entität in einem |
| `schema.stages()`, `schema.stage(name)` | die Stages, oder eine |
| `schema.views()` | die Namen der Views |
| `schema.search(text)` | Entitäten, Eigenschaften und Beziehungen, deren Name den Text enthält, je eine Zeile: `{ matches, more?, hint?, didYouMean? }` |
| `schema.describe(entities)` | einige Entitäten, je zwei Zeilen: `{ entities, notFound? }`, die Namen, die es nicht gibt, mit den nächstliegenden |
| `schema.typings()` | die TypeScript-Deklarationen der Domäne, als Text |

`search` und `describe` sind für große Schemas: `Areas.type` sucht nur in `Areas`, mehr als 40 Treffer werden in
`more` gezählt, und wird nichts gefunden, kommen die nächstliegenden Namen in `didYouMean`.

```ts
import fs from 'fs'

const found = await gateway.schema.search('customer')
console.log(found.matches, found.didYouMean)
const { entities } = await gateway.schema.describe(['Orders', 'Customers'])
fs.writeFileSync('model.d.ts', await gateway.schema.typings())
```

## Die Stages {#stages}

`gateway.stage` bewegt die Daten einer Stage, mit den Aktionen `stage.export` und `stage.import` der Rolle:

```ts
if (await gateway.stage.exists('default')) {
	const data = await gateway.stage.export('default')    // die Zeilen jeder Entität (SchemaData)
	await gateway.stage.import('test', data)          // eine andere Stage des Schemas
}
```

Die Tabellen einer Stage anlegen, sie synchronisieren und die übrigen Befehle von λORM gehören zum
[Admin-Client](Admin.md#commands).

## Das Gateway {#gateway}

| Methode | Was sie antwortet |
| --- | --- |
| `general.version()` | `{ version }` des Gateways |
| `general.health()` | `{ message, time, uptime }` |
| `general.ping()` | `{ message: 'pong', time? }`: das Gateway antwortet, ohne das Schema zu prüfen (auf MCP das eigene `ping` von MCP) |
| `general.schemas()` | die Schemas des Gateways und ihr Zustand (`{ path, status, since?, restarts?, error? }`), auf einer Verbindung zu seiner Wurzel; REST und WebSocket |
| `whoami()` | die Anmeldedaten: `{ name, permissions, schema, scripts }` |

```ts
const root = await connect('http://localhost:8080')
for (const s of await root.general.schemas()) console.log(s.path, s.status)
```
