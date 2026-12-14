# Labs {#labs}

The [Node labs](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node) of
[data-gateway-labs](https://github.com/lambda-orm/data-gateway-labs): each one a gateway and a database in docker
compose, and a Node application that uses them with this client. Each README goes step by step, from an empty folder:
every file is written out, and the output of each command is shown.

## How they run {#run}

What they need: [Node](https://nodejs.org) 22 or later, Docker, and for the labs 01 to 06
[`dgw`](../cli/index.md#install) (`go install github.com/lambda-orm/data-gateway/packages/cli/cmd/dgw@latest`).

Every lab has the same shape:

- a `.env` with the variables of the database, the connection of the source (`CNN_POSTGRES`, `CNN_MARIADB`) and the
  API key of the application (`LAB_API_KEY`);
- the `lambdaORM.yaml` of the schema `lab`, mounted in the gateway with its `.env` (and `orm_state/`);
- a `data-gateway.config.yaml` that serves `lab` from `/workspace/lab`, with a user `lab` of role `lab.default.owner`
  that comes in with the API key, the data port on 9291 and `management` on 9292:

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

- a `docker-compose.yaml` with the database and `flaviorita/data-gateway:latest` (the configuration in
  `/config/data-gateway.config.yaml`);
- a TypeScript project (`npm install @lambdaorm/data-gateway-client-node`, `tsc`) whose `src/index.ts` is the lab.

The steps of the labs 01 to 06:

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

The labs 10 to 13 do the administration from the application, with the [admin client](Admin.md): no `dgw`.

| Lab | Database | Shows |
| --- | --- | --- |
| [01 Basic](#basic) | PostgreSQL | serve a schema, `dgw build`, a query written as a function |
| [02 Queries](#queries) | PostgreSQL | include, map, sort, page, group |
| [03 Repository](#repository) | PostgreSQL | the repositories of `dgw build` |
| [04 Repository Query](#repository-query) | PostgreSQL | `query()` of a repository |
| [05 Transaction](#transaction) | PostgreSQL | several writes in one script |
| [06 Typed query](#typed-query) | PostgreSQL | lambdas typed by the model, the functions of λORM |
| [10 Fetch and read](#fetch-and-read) | MariaDB | `structure` and `fetch` with the admin client |
| [11 Pull](#pull) | MariaDB | `pull`: its preview and its job |
| [12 Introspect](#introspect) | MariaDB | `introspect`: entities and tables from data |
| [13 Incorporate](#incorporate) | MariaDB | `incorporate`: entities, tables and data from data |

## 01 Basic {#basic}

[labs/node/01-basic](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/01-basic): how to serve a
schema (`Countries` and `States` on PostgreSQL) with the gateway, create its tables with `dgw push`, generate its code
with `dgw build`, and query it from Node. The queries are functions typed by the model; the client sends their text:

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

[labs/node/02-queries](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/02-queries): several reads,
as functions and as text: the relations of an entity, some of their fields, an order, a page, and a group.

```ts
let result = await client.execute(() => Countries.include(p => p.states.map(p => p.name)).sort(p => p.name).page(1, 3))
result = await client.execute(() => Countries.include(p => p.states.map(p => [p.name, p.latitude, p.longitude])).sort(p => p.name).page(1, 2))
result = await client.execute('Countries.map(p => { region: p.region, count: count(p.iso3) }).sort(p => desc(p.count))')
```

## 03 Repository {#repository}

[labs/node/03-repository](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/03-repository): the
repositories `dgw build` writes, on the connection: insert a country with its states, read it, update it and delete
it ([Repositories](Repositories.md#repository)).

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
queries of a repository built by their clauses with `query()`: a bulk insert with its relations, a filter, a
projection and an order, and the deletes ([Typed queries](Repositories.md#typed)).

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
several writes in one transaction with a script of λORM (`executeScript`), and a script that fails after it wrote,
which leaves nothing. The gateway has `scripts: { enabled: true }` ([Transactions](Transactions.md#scripts)).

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

[labs/node/06-typed-query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/06-typed-query): the
queries of a repository as lambdas typed by `QryCountry` and `QryState`, their values as variables of the data, an
include with its own filter and order, `count` in a `having` and a `map`, and deletes. It prints the text of λORM
(`normalize()`) and the sentence (`sentence()`) of a query. It needs the gateway 9.6.0 and the client 0.9.0 or later.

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

[labs/node/10-fetch](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/10-fetch): the application
administers the gateway: `createAdmin` and a session with the API key, what λORM reads of a MariaDB with the tables of
Northwind (`structure`: tables, columns, types, keys and relations), and the differences between the database and the
schema (`fetch`, as a job). The tables are created with the script of Northwind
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

[labs/node/11-pull](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/11-pull): the command `pull`
from the application: its preview (the diff of the `lambdaORM.yaml`) and its job. The gateway writes the
`lambdaORM.yaml` keeping its comments, and after it a `fetch` finds no difference
([Pull](../../schema/SchemaSynchronization-Pull.md)).

```ts
const preview = await admin.preview('lab', 'pull')
console.log(`pull will change the lambdaORM.yaml: +${(preview.diff as any).added} -${(preview.diff as any).removed} lines`)
const pulled = await admin.command('lab', 'pull')
const fetch = await admin.command('lab', 'fetch')
```

## 12 Introspect {#introspect}

[labs/node/12-introspect](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/12-introspect): the
command `introspect` from the application: the entities of the data of `countries.json` in the schema, and their
tables ([Introspect](../../schema/SchemaSynchronization-Introspect.md)).

```ts
const data = JSON.parse(fs.readFileSync('countries.json', 'utf-8'))
const preview = await admin.preview('lab', 'introspect', { data, name: 'Countries' })
console.log('rows:', JSON.stringify(preview.rows))
const job = await admin.command('lab', 'introspect', { data, name: 'Countries' })
```

## 13 Incorporate {#incorporate}

[labs/node/13-incorporate](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/13-incorporate): the
command `incorporate`: the entities of the data in the schema, their tables and the data, and then a query of the data
incorporated with the client ([Incorporate](../../schema/SchemaSynchronization-Incorporate.md)).

```ts
const job = await admin.command('lab', 'incorporate', { data, name: 'Countries' })
const client = await connect('http://localhost:9291/lab', { apiKey: process.env.LAB_API_KEY })
const argentina = await client.execute('Countries.include(p => [p.region, p.timezones]).filter(p => p.name == name)', { name: 'Argentina' })
```

The labs of the other clients and of `dgw` are in [Labs](../../labs/index.md).
