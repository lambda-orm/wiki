# Repositories and typed queries {#repositories}

A repository is the entry to one entity: the methods of λORM (`insert`, `update`, `delete`, `list`, `first`,
`query()`…), each one a query the gateway runs with the permissions of the credential. Its queries are lambdas of
TypeScript typed by the model of the schema: the compiler checks every property, and the values go to the data,
never into the text. [`dgw build`](../cli/Build.md) writes the model and the repositories.

## dgw build {#build}

The gateway generates the code of the domain of a schema for this client; `dgw` writes it in a folder:

```sh
dgw build --out src/countries/domain
ls src/countries/domain
# model.ts  repositoryCountry.ts  repositoryState.ts
```

| Flag | |
| --- | --- |
| `--out`, `-O` | the folder of this machine to write the code in |
| `-m`, `--model` | only the model (`model.ts`, `queries.ts`) |
| `-r`, `--repositories` | only the repositories (both when neither is given) |
| `--view <view.role>` | the domain of that role: its entities and properties, and its repositories with that view |
| `--all-roles` | with `--view`, each role of the view in its own folder |
| `--write` | also write it in the workspace of the schema (`<paths.src>/node/<paths.domain>`) |

`-l node` is the default language. The command needs the action `sourceCode.write` and a session of management
(`dgw login`); the admin client does the same with [`build`](Admin.md#build).

| File | What it has | Written |
| --- | --- | --- |
| `model.ts` | a class per entity (its properties optional, its lists as arrays), an interface `Qry<Entity>` per entity for its queries, the enums, and a `Queryable` per entity (`Countries`) for the queries written as functions | every time: it is λORM's |
| `queries.ts` | when the schema has [named queries](Queries.md#named-queries): their types and a class per namespace that calls them | every time |
| `repository<Entity>.ts` | a repository per entity, on the client | once: then it is yours, and `--write` doesn't overwrite it |

What `model.ts` has for the lab's `Countries` and `States`:

```ts
export class Country {
	constructor () {
		this.states = []
	}

	name?: string
	iso3?: string
	states: State[]
}
export interface QryCountry {
	name: string
	iso3: string
	states: ManyToOne<QryState> & State[]
}
// … State and QryState
export let Countries: Queryable<QryCountry>
export let States: Queryable<QryState>
```

And `repositoryCountry.ts`:

```ts
import { Repository, DataGatewayClient, RepositoryOptions } from '@lambdaorm/data-gateway-client-node'
import { Country, QryCountry } from './model'
export class CountryRepository extends Repository<Country, QryCountry> {
	constructor (client: DataGatewayClient, options: RepositoryOptions = {}) {
		super('Countries', client, options)
	}
	// Add your code here
}
```

**By role.** With `--view shop.seller` the code is the domain that role sees: the properties it doesn't write are
`readonly`, an entity it only reads gets a `ReadRepository` and one it only writes a `WriteRepository`, and the
repositories default to that view (`options = { view: 'shop.seller' }`). `--all-roles --view shop` writes one folder
per role of the view.

## The repository {#repository}

`new Repository<TEntity, TQuery>(name, client, options?)`: the name of the entity, the connection, and
`RepositoryOptions` `{ stage?, view? }` for its queries (none: those of the connection). The generated repositories
take `(client, options?)`.

```ts
import { connect } from '@lambdaorm/data-gateway-client-node'
import { Country } from './countries/domain/model'
import { CountryRepository } from './countries/domain/repositoryCountry'
import { StateRepository } from './countries/domain/repositoryState'

const client = await connect('http://localhost:9291/lab', { apiKey: process.env.LAB_API_KEY })
const countries = new CountryRepository(client)
const states = new StateRepository(client, { stage: 'default' })

const country: Country = { name: 'Argentina', iso3: 'ARG', states: [{ id: 1, name: 'Bs As' }, { id: 2, name: 'Cordoba' }] }
await countries.insert(country, p => p.states)
const arg = await countries.first({}, p => p.iso3 === 'ARG')
if (arg) {
	arg.name = 'Argentina!'
	await countries.update(arg)
}
await states.deleteAll({}, p => p.countryCode === 'ARG')
await countries.delete(arg!)
```

| Method | What it runs | Answers |
| --- | --- | --- |
| `insert(entity, include?)` | `Entity.insert()`, with the relations of `include` | the data inserted |
| `bulkInsert(entities, include?)` | `Entity.bulkInsert()` | the data inserted |
| `update(entity, include?)` | `Entity.update()`, by its primary key | rows changed |
| `updateAll(data, map, filter?, include?)` | `Entity.updateAll(map).filter(filter)` | rows changed |
| `merge(entity, include?)`, `upsert(entity, include?)` | `Entity.merge()`, `Entity.upsert()` | rows changed |
| `delete(entity, include?)` | `Entity.delete()`, by its primary key | rows deleted |
| `bulkDelete(entities, include?)` | `Entity.bulkDelete()` | the number of rows deleted (`number`; gateway ≥ 9.38.7) |
| `bulkMerge(entities, include?)` | `Entity.bulkMerge()` | what λORM answers |
| `deleteAll(data, filter?, include?)` | `Entity.deleteAll().filter(filter)`: without a filter, every row | rows deleted |
| `list(data, filter?, include?)` | `Entity.filter(filter).include(include)` | the entities |
| `distinct(data, filter?, include?)` | `Entity.distinct()…` | the rows |
| `first(data, filter?, include?)`, `last(…)` | `Entity.first()…`, `Entity.last()…` | the entity, or `null` |
| `execute(query, data?)` | the entity's name and the text of `query` after it (`.filter(p => p.id == id)`) | its result |
| `query()` | a typed query of the entity, built by its clauses | a `Queryable<TQuery>` |

`filter`, `include` and `map` are lambdas over `TQuery`; `data` has the values of their variables. `include` names
relations, with their own clauses: `p => p.states`, `p => [p.region, p.timezones]`,
`p => p.states.filter(s => s.name.startsWith(letter)).sort(s => s.name)`.

**`ReadRepository`** has only `list`, `distinct`, `first`, `last` and `query()`; **`WriteRepository`** only `insert`,
`bulkInsert`, `update` and `delete`: the entities a role only reads or only writes. Their constructor is the one of
`Repository`.

## Typed queries {#typed}

`query()` gives a query of the entity built by its clauses, as in λORM: `filter`, `include`, `map`, `having`, `sort`,
`page`, `first`, `last`, `distinct` to read, and `insert`, `bulkInsert`, `update`, `updateAll`, `merge`, `upsert`,
`delete`, `bulkDelete`, `bulkMerge`, `deleteAll` to write. Each step allows only the clauses that can follow it (after
`sort`, only `page`). The end of the chain:

| Method | |
| --- | --- |
| `execute(data)` | runs it: its rows, or what the write answers |
| `normalize()` | its text of λORM, as the gateway receives it |
| `sentence()` | what it would run (`QueryPlan`: the `plan` of the gateway) |
| `model()`, `parameters()`, `constraints()`, `metadata()` | its [metadata](Queries.md#metadata) |

```ts
import { count, desc } from '@lambdaorm/data-gateway-client-node'

// the variables of the queries, declared for the compiler: their values are in the data
declare const letter: string, iso3: string, minimum: number

const byLetter = countries.query()
	.filter(p => p.name.startsWith(letter))
	.map(p => ({ country: p.name, code: p.iso3 }))
	.sort(p => p.country)
console.log(byLetter.normalize())               // Countries.filter(p => p.name.startsWith(letter)).map(…).sort(p => p.country)
console.log((await byLetter.sentence()).sentence)
const rows: { country: string, code: string }[] = await byLetter.execute({ letter: 'A' })

const [argentina]: Country[] = await countries.query()
	.filter(p => p.iso3 == iso3)
	.include(p => p.states.filter(s => s.name.startsWith(letter)).sort(s => s.name))
	.execute({ iso3: 'ARG', letter: 'B' })

const totals = await states.query()
	.having(p => count(p.id) > minimum)
	.map(p => ({ country: p.country.name, states: count(p.id) }))
	.sort(p => desc(p.states))
	.execute({ minimum: 30 })

await countries.query().bulkInsert().include(p => p.states).execute(data)
await states.query().deleteAll().execute({})
```

The rules of a lambda:

- **What goes is its text.** A name that isn't of the entity is a variable of the data: `declare const` it for the
  compiler, and give its value in `execute(data)`. A local value written in the lambda (`p.name == name`, with `name` a
  constant of the program) goes as the name `name`, not as its value.
- **Only what λORM has.** The methods of a string or a number in a lambda (`startsWith`, `includes`…) and the operators
  are those of [the query language](../../queries/Query-Language.md); `==` and `===` are the same.
- What a compiler writes for an import (`(0, lib_1.count)(p.id)`, `model_1.Countries`, `import_x.count`) is taken away
  before the query goes, in every clause.

## The functions of λORM {#functions}

The functions of λORM are exported, typed, to write them in the lambdas: the client writes their text and the gateway
runs them, in its databases. Called outside a query, they throw.

| Kind | Functions |
| --- | --- |
| Aggregates | `count`, `sum`, `avg`, `max`, `min` |
| Order | `asc`, `desc` |
| Nulls and comparisons | `nvl`, `isNull`, `isNotNull`, `between`, `like` |
| Strings | `upper`, `lower`, `concat`, `substr`, `trim`, `replace`, `lpad`, `rpad`, `strCount` |
| Numbers | `round`, `abs`, `ceil`, `floor`, `trunc`, `toNumber` |
| Dates | `year`, `month`, `day`, `weekday`, `hour`, `today`, `now`, `addDay`, `addMonth`, `addYear`, `dayDiff`, `dateToString` |

```ts
import { nvl, Repository, upper, year } from '@lambdaorm/data-gateway-client-node'
import { Order, QryOrder } from './domain/model'

declare const from: number
const orders = await new Repository<Order, QryOrder>('Orders', client).query()
	.filter(p => year(p.orderDate) >= from)
	.map(p => ({ id: p.id, customer: upper(p.customer.name), region: nvl(p.shipRegion, '-') }))
	.execute({ from: 1997 })
```

The others of the [operators and functions](../../queries/operatorsAndFunctions/OperatorsAndFunctions.md) of λORM can be written in a
query as text.

## A model by hand {#model}

The model doesn't have to be generated: `Queryable`, `OneToMany`, `ManyToOne` and `OneToOne` are exported, and a
repository takes any pair of types:

```ts
import { connect, Repository, OneToMany } from '@lambdaorm/data-gateway-client-node'

interface Customer { id?: string, name?: string, country?: string, orders?: Order[] }
interface QryCustomer { id: string, name: string, country: string, orders: OneToMany<QryOrder> & QryOrder[] }

const customers = new Repository<Customer, QryCustomer>('Customers', gateway, { view: 'crm.sales' })
declare const country: string
const spanish = await customers.list({ country: 'Spain' }, p => p.country == country, p => p.orders)
```

More: [Repository](../../usage/Repository.md) and [Typed queries](../../usage/TypedQueries.md) in Usage, and the labs
[Repository](Labs.md#repository), [Repository Query](Labs.md#repository-query) and [Typed query](Labs.md#typed-query).
