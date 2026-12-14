# Labs {#labs}

Die [Node-Labs](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node) von
[data-gateway-labs](https://github.com/lambda-orm/data-gateway-labs): jedes ein Gateway und eine Datenbank in docker
compose, und eine Node-Anwendung, die sie mit diesem Client nutzt. Jedes README geht Schritt für Schritt vor, von einem
leeren Ordner aus: Jede Datei wird ausgeschrieben, und die Ausgabe jedes Befehls wird gezeigt.

## Wie sie laufen {#run}

Was sie brauchen: [Node](https://nodejs.org) 22 oder neuer, Docker, und für die Labs 01 bis 06
[`dgw`](../cli/index.md#install) (`go install github.com/lambda-orm/data-gateway/packages/cli/cmd/dgw@latest`).

Jedes Lab hat dieselbe Form:

- eine `.env` mit den Variablen der Datenbank, der Verbindung der Quelle (`CNN_POSTGRES`, `CNN_MARIADB`) und dem
  API-Schlüssel der Anwendung (`LAB_API_KEY`);
- die `lambdaORM.yaml` des Schemas `lab`, im Gateway mit ihrer `.env` (und `orm_state/`) eingebunden;
- eine `data-gateway.config.yaml`, die `lab` aus `/workspace/lab` bedient, mit einem Benutzer `lab` der Rolle
  `lab.default.owner`, der mit dem API-Schlüssel hereinkommt, dem Datenport auf 9291 und `management` auf 9292:

```yaml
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

- eine `docker-compose.yaml` mit der Datenbank und `flaviorita/data-gateway:latest` (die Konfiguration in
  `/config/data-gateway.config.yaml`);
- ein TypeScript-Projekt (`npm install @lambdaorm/data-gateway-client-node`, `tsc`), dessen `src/index.ts` das Lab ist.

Die Schritte der Labs 01 bis 06:

```sh
docker compose up -d
set -a; . ./.env; set +a
dgw profile set lab --url http://localhost:9291/lab --admin-url http://localhost:9292 --api-key-env LAB_API_KEY
dgw profile use lab
dgw login
dgw build --out src/countries/domain     # model.ts and the repositories
dgw push                                 # the tables
wget https://raw.githubusercontent.com/lambda-orm/data-gateway-labs/main/source/countries/data.json
npx tsc && node build/index.js
dgw drop --confirm default && dgw logout && docker compose down
```

Die Labs 10 bis 13 erledigen die Administration aus der Anwendung, mit dem [Admin-Client](Admin.md): ohne `dgw`.

| Lab | Datenbank | Zeigt |
| --- | --- | --- |
| [01 Basic](#basic) | PostgreSQL | ein Schema bedienen, `dgw build`, eine als Funktion geschriebene Abfrage |
| [02 Queries](#queries) | PostgreSQL | include, map, sort, page, gruppieren |
| [03 Repository](#repository) | PostgreSQL | die Repositories von `dgw build` |
| [04 Repository Query](#repository-query) | PostgreSQL | `query()` eines Repositorys |
| [05 Transaction](#transaction) | PostgreSQL | mehrere Schreibvorgänge in einem Skript |
| [06 Typed query](#typed-query) | PostgreSQL | Lambdas typisiert durch das Modell, die Funktionen von λORM |
| [10 Fetch and read](#fetch-and-read) | MariaDB | `structure` und `fetch` mit dem Admin-Client |
| [11 Pull](#pull) | MariaDB | `pull`: seine Vorschau und sein Job |
| [12 Introspect](#introspect) | MariaDB | `introspect`: Entitäten und Tabellen aus Daten |
| [13 Incorporate](#incorporate) | MariaDB | `incorporate`: Entitäten, Tabellen und Daten aus Daten |

## 01 Basic {#basic}

[labs/node/01-basic](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/01-basic): wie man ein
Schema (`Countries` und `States` auf PostgreSQL) mit dem Gateway bedient, seine Tabellen mit `dgw push` anlegt, seinen
Code mit `dgw build` erzeugt und es aus Node abfragt. Die Abfragen sind Funktionen, typisiert durch das Modell; der
Client sendet ihren Text:

```ts
const client = await connect('http://localhost:9291/lab', { apiKey: process.env.LAB_API_KEY })
const data = JSON.parse(fs.readFileSync('data.json', 'utf-8'))
await client.execute(() => Countries.bulkInsert().include(p => p.states), data)
const result = await client.execute(() => Countries.filter(p => p.iso3 === 'ARG')
	.include(p => p.states.map(p => p.name).filter(p => p.name.startsWith('C'))))
await client.execute(() => States.deleteAll())
await client.execute(() => Countries.deleteAll())
```

## 02 Queries {#queries}

[labs/node/02-queries](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/02-queries): mehrere
Lesevorgänge, als Funktionen und als Text: die Beziehungen einer Entität, einige ihrer Felder, eine Ordnung, eine Seite
und eine Gruppierung.

```ts
let result = await client.execute(() => Countries.include(p => p.states.map(p => p.name)).sort(p => p.name).page(1, 3))
result = await client.execute(() => Countries.include(p => p.states.map(p => [p.name, p.latitude, p.longitude])).sort(p => p.name).page(1, 2))
result = await client.execute('Countries.map(p => { region: p.region, count: count(p.iso3) }).sort(p => desc(p.count))')
```

## 03 Repository {#repository}

[labs/node/03-repository](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/03-repository): die
Repositories, die `dgw build` schreibt, auf der Verbindung: ein Land mit seinen Bundesstaaten einfügen, lesen,
aktualisieren und löschen ([Repositories](Repositories.md#repository)).

```ts
const countries = new CountryRepository(client)
const states = new StateRepository(client)
await countries.insert(country, p => p.states)
const arg = await countries.first({}, p => p.iso3 === 'ARG')
arg.name = `${arg.name}1`
await countries.update(arg)
await states.deleteAll({}, p => p.countryCode === 'ARG')
await countries.delete(arg)
console.log(`countries left: ${(await countries.list({})).length}`)
```

## 04 Repository Query {#repository-query}

[labs/node/04-repository-query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/04-repository-query):
Abfragen eines Repositorys, mit `query()` aus ihren Klauseln gebaut: ein Bulk-Insert mit seinen Beziehungen, ein
Filter, eine Projektion und eine Ordnung, und die Löschungen ([Typisierte Abfragen](Repositories.md#typed)).

```ts
await countries.query().bulkInsert().include(p => p.states).execute(data)
const result = await countries.query()
	.filter(p => p.name.startsWith('A'))
	.map(p => ({ country: p.name, code: p.iso3 }))
	.sort(p => p.country)
	.execute({})
await new StateRepository(client).query().deleteAll().execute({})
```

## 05 Transaction {#transaction}

[labs/node/05-transaction](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/05-transaction):
mehrere Schreibvorgänge in einer Transaktion mit einem Skript von λORM (`executeScript`), und ein Skript, das nach dem
Schreiben fehlschlägt und nichts hinterlässt. Das Gateway hat `scripts: { enabled: true }`
([Transaktionen](Transactions.md#scripts)).

```ts
const insertAndFail = `
	orm.execute("Countries.insert()", country);
	throw { status: 422, message: "something went wrong after the insert" }
`
const inserted = await client.executeScript(insertAndRename, { country })
try {
	await client.executeScript(insertAndFail, { country: { name: 'Brazil', iso3: 'BRA' } })
} catch (error: any) {
	console.log(`rolled back: ${error.message}`)
}
```

```text
committed: [{"name":"Argentina!","iso3":"ARG","states":[…]}]
rolled back: something went wrong after the insert
Brazil is there: false
```

## 06 Typed query {#typed-query}

[labs/node/06-typed-query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/06-typed-query): die
Abfragen eines Repositorys als Lambdas, typisiert durch `QryCountry` und `QryState`, ihre Werte als Variablen der Daten,
ein Include mit eigenem Filter und eigener Ordnung, `count` in einem `having` und einem `map`, und Löschungen. Es gibt
den Text von λORM (`normalize()`) und den Satz (`sentence()`) einer Abfrage aus. Es braucht das Gateway 9.6.0 und den
Client 0.9.0 oder neuer.

```ts
declare const letter: string, iso3: string, minimum: number

const byLetter = countries.query().filter(p => p.name.startsWith(letter)).map(p => ({ country: p.name, code: p.iso3 })).sort(p => p.country)
console.log(byLetter.normalize())
console.log((await byLetter.sentence()).sentence)
const totals = await states.query()
	.having(p => count(p.id) > minimum)
	.map(p => ({ country: p.country.name, states: count(p.id) }))
	.sort(p => desc(p.states))
	.execute({ minimum: 30 })
```

## 10 Fetch and read {#fetch-and-read}

[labs/node/10-fetch](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/10-fetch): Die Anwendung
administriert das Gateway: `createAdmin` und eine Sitzung mit dem API-Schlüssel, was λORM von einer MariaDB mit den
Tabellen von Northwind liest (`structure`: Tabellen, Spalten, Typen, Schlüssel und Beziehungen), und die Unterschiede
zwischen der Datenbank und dem Schema (`fetch`, als Job). Die Tabellen werden mit dem Skript von Northwind angelegt
([Fetch](../../schema/SchemaSynchronization-Fetch.md)).

```ts
const admin = createAdmin('http://localhost:9292')
await admin.login(apiKey(process.env.LAB_API_KEY!))
const structure = await admin.structure('lab')
const fetch = await admin.command('lab', 'fetch')
for (const mapping of fetch.result as any[]) {
	for (const entity of mapping.entities) console.log(`${entity.name}: ${entity.differences.join(', ')}`)
}
await admin.logout()
```

## 11 Pull {#pull}

[labs/node/11-pull](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/11-pull): der Befehl `pull`
aus der Anwendung: seine Vorschau (das Diff der `lambdaORM.yaml`) und sein Job. Das Gateway schreibt die
`lambdaORM.yaml` unter Beibehaltung ihrer Kommentare, und danach findet ein `fetch` keinen Unterschied
([Pull](../../schema/SchemaSynchronization-Pull.md)).

```ts
const preview = await admin.preview('lab', 'pull')
console.log(`pull will change the lambdaORM.yaml: +${(preview.diff as any).added} -${(preview.diff as any).removed} lines`)
const pulled = await admin.command('lab', 'pull')
const fetch = await admin.command('lab', 'fetch')
```

## 12 Introspect {#introspect}

[labs/node/12-introspect](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/12-introspect): der
Befehl `introspect` aus der Anwendung: die Entitäten der Daten von `countries.json` im Schema, und ihre Tabellen
([Introspect](../../schema/SchemaSynchronization-Introspect.md)).

```ts
const data = JSON.parse(fs.readFileSync('countries.json', 'utf-8'))
const preview = await admin.preview('lab', 'introspect', { data, name: 'Countries' })
console.log('rows:', JSON.stringify(preview.rows))
const job = await admin.command('lab', 'introspect', { data, name: 'Countries' })
```

## 13 Incorporate {#incorporate}

[labs/node/13-incorporate](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/13-incorporate): der
Befehl `incorporate`: die Entitäten der Daten im Schema, ihre Tabellen und die Daten, und danach eine Abfrage der
übernommenen Daten mit dem Client ([Incorporate](../../schema/SchemaSynchronization-Incorporate.md)).

```ts
const job = await admin.command('lab', 'incorporate', { data, name: 'Countries' })
const client = await connect('http://localhost:9291/lab', { apiKey: process.env.LAB_API_KEY })
const argentina = await client.execute('Countries.include(p => [p.region, p.timezones]).filter(p => p.name == name)', { name: 'Argentina' })
```

Die Labs der übrigen Clients und von `dgw` stehen in [Labs](../../labs/index.md).
