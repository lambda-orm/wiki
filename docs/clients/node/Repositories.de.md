# Repositories und typisierte Abfragen {#repositories}

Ein Repository ist der Zugang zu einer Entität: die Methoden von λORM (`insert`, `update`, `delete`, `list`, `first`,
`query()`…), jede eine Abfrage, die das Gateway mit den Berechtigungen der Anmeldedaten ausführt. Seine Abfragen sind
TypeScript-Lambdas, typisiert durch das Modell des Schemas: Der Compiler prüft jede Eigenschaft, und die Werte gehen in
die Daten, nie in den Text. [`dgw build`](../cli/Build.md) schreibt das Modell und die Repositories.

## dgw build {#build}

Das Gateway erzeugt den Code der Domäne eines Schemas für diesen Client; `dgw` schreibt ihn in einen Ordner:

```sh
dgw build --out src/countries/domain
ls src/countries/domain
# model.ts  repositoryCountry.ts  repositoryState.ts
```

| Flag | |
| --- | --- |
| `--out`, `-O` | der Ordner dieser Maschine, in den der Code geschrieben wird |
| `-m`, `--model` | nur das Modell (`model.ts`, `queries.ts`) |
| `-r`, `--repositories` | nur die Repositories (beides, wenn keines angegeben ist) |
| `--view <view.role>` | die Domäne dieser Rolle: ihre Entitäten und Eigenschaften, und ihre Repositories mit dieser View |
| `--all-roles` | mit `--view` jede Rolle der View in einem eigenen Ordner |
| `--write` | es auch in den Workspace des Schemas schreiben (`<paths.src>/node/<paths.domain>`) |

`-l node` ist die Standardsprache. Der Befehl braucht die Aktion `sourceCode.write` und eine Sitzung von management
(`dgw login`); der Admin-Client tut dasselbe mit [`build`](Admin.md#build).

| Datei | Was sie enthält | Geschrieben |
| --- | --- | --- |
| `model.ts` | eine Klasse pro Entität (ihre Eigenschaften optional, ihre Listen als Arrays), ein Interface `Qry<Entity>` pro Entität für ihre Abfragen, die Enums, und ein `Queryable` pro Entität (`Countries`) für die als Funktionen geschriebenen Abfragen | jedes Mal: sie gehört λORM |
| `queries.ts` | wenn das Schema [benannte Abfragen](Queries.md#named-queries) hat: ihre Typen und eine Klasse pro Namespace, die sie aufruft | jedes Mal |
| `repository<Entity>.ts` | ein Repository pro Entität, auf dem Client | einmal: danach gehört es Ihnen, und `--write` überschreibt es nicht |

Was `model.ts` für `Countries` und `States` des Labs enthält:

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
// … State und QryState
export let Countries: Queryable<QryCountry>
export let States: Queryable<QryState>
```

Und `repositoryCountry.ts`:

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

**Nach Rolle.** Mit `--view shop.seller` ist der Code die Domäne, die diese Rolle sieht: Die Eigenschaften, die sie
nicht schreibt, sind `readonly`, eine Entität, die sie nur liest, bekommt ein `ReadRepository` und eine, die sie nur
schreibt, ein `WriteRepository`, und die Repositories nutzen standardmäßig diese View (`options = { view: 'shop.seller'
}`). `--all-roles --view shop` schreibt einen Ordner pro Rolle der View.

## Das Repository {#repository}

`new Repository<TEntity, TQuery>(name, client, options?)`: der Name der Entität, die Verbindung, und
`RepositoryOptions` `{ stage?, view? }` für seine Abfragen (keine: die der Verbindung). Die erzeugten Repositories
nehmen `(client, options?)`.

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

| Methode | Was sie ausführt | Antwortet |
| --- | --- | --- |
| `insert(entity, include?)` | `Entity.insert()`, mit den Beziehungen von `include` | die eingefügten Daten |
| `bulkInsert(entities, include?)` | `Entity.bulkInsert()` | die eingefügten Daten |
| `update(entity, include?)` | `Entity.update()`, über den Primärschlüssel | geänderte Zeilen |
| `updateAll(data, map, filter?, include?)` | `Entity.updateAll(map).filter(filter)` | geänderte Zeilen |
| `merge(entity, include?)`, `upsert(entity, include?)` | `Entity.merge()`, `Entity.upsert()` | geänderte Zeilen |
| `delete(entity, include?)` | `Entity.delete()`, über den Primärschlüssel | gelöschte Zeilen |
| `bulkDelete(entities, include?)` | `Entity.bulkDelete()` | die Anzahl der gelöschten Zeilen (`number`; Gateway ≥ 9.38.7) |
| `bulkMerge(entities, include?)` | `Entity.bulkMerge()` | was λORM antwortet |
| `deleteAll(data, filter?, include?)` | `Entity.deleteAll().filter(filter)`: ohne Filter jede Zeile | gelöschte Zeilen |
| `list(data, filter?, include?)` | `Entity.filter(filter).include(include)` | die Entitäten |
| `distinct(data, filter?, include?)` | `Entity.distinct()…` | die Zeilen |
| `first(data, filter?, include?)`, `last(…)` | `Entity.first()…`, `Entity.last()…` | die Entität oder `null` |
| `execute(query, data?)` | der Name der Entität und der Text von `query` dahinter (`.filter(p => p.id == id)`) | ihr Ergebnis |
| `query()` | eine typisierte Abfrage der Entität, aus ihren Klauseln gebaut | ein `Queryable<TQuery>` |

`filter`, `include` und `map` sind Lambdas über `TQuery`; `data` enthält die Werte ihrer Variablen. `include` nennt
Beziehungen, mit eigenen Klauseln: `p => p.states`, `p => [p.region, p.timezones]`,
`p => p.states.filter(s => s.name.startsWith(letter)).sort(s => s.name)`.

**`ReadRepository`** hat nur `list`, `distinct`, `first`, `last` und `query()`; **`WriteRepository`** nur `insert`,
`bulkInsert`, `update` und `delete`: die Entitäten, die eine Rolle nur liest oder nur schreibt. Ihr Konstruktor ist der
von `Repository`.

## Typisierte Abfragen {#typed}

`query()` gibt eine Abfrage der Entität, aus ihren Klauseln gebaut, wie in λORM: `filter`, `include`, `map`, `having`,
`sort`, `page`, `first`, `last`, `distinct` zum Lesen, und `insert`, `bulkInsert`, `update`, `updateAll`, `merge`,
`upsert`, `delete`, `bulkDelete`, `bulkMerge`, `deleteAll` zum Schreiben. Jeder Schritt erlaubt nur die Klauseln, die
ihm folgen können (nach `sort` nur `page`). Das Ende der Kette:

| Methode | |
| --- | --- |
| `execute(data)` | führt sie aus: ihre Zeilen, oder was das Schreiben antwortet |
| `normalize()` | ihr Text von λORM, wie das Gateway ihn empfängt |
| `sentence()` | was sie ausführen würde (`QueryPlan`: der `plan` des Gateways) |
| `model()`, `parameters()`, `constraints()`, `metadata()` | ihre [Metadaten](Queries.md#metadata) |

```ts
import { count, desc } from '@lambdaorm/data-gateway-client-node'

// die Variablen der Abfragen, für den Compiler deklariert: ihre Werte stehen in den Daten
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

Die Regeln einer Lambda:

- **Was geht, ist ihr Text.** Ein Name, der nicht zur Entität gehört, ist eine Variable der Daten: Deklarieren Sie ihn
  mit `declare const` für den Compiler und geben Sie seinen Wert in `execute(data)`. Ein lokaler Wert in der Lambda
  (`p.name == name`, mit `name` als Konstante des Programms) geht als der Name `name`, nicht als sein Wert.
- **Nur was λORM hat.** Die Methoden eines Strings oder einer Zahl in einer Lambda (`startsWith`, `includes`…) und die
  Operatoren sind die der [Abfragesprache](../../queries/Query-Language.md); `==` und `===` sind dasselbe.
- Was ein Compiler für einen Import schreibt (`(0, lib_1.count)(p.id)`, `model_1.Countries`, `import_x.count`), wird
  entfernt, bevor die Abfrage geht, in jeder Klausel.

## Die Funktionen von λORM {#functions}

Die Funktionen von λORM werden typisiert exportiert, um sie in den Lambdas zu schreiben: Der Client schreibt ihren Text
und das Gateway führt sie aus, in seinen Datenbanken. Außerhalb einer Abfrage aufgerufen, werfen sie einen Fehler.

| Art | Funktionen |
| --- | --- |
| Aggregate | `count`, `sum`, `avg`, `max`, `min` |
| Ordnung | `asc`, `desc` |
| Nullwerte und Vergleiche | `nvl`, `isNull`, `isNotNull`, `between`, `like` |
| Strings | `upper`, `lower`, `concat`, `substr`, `trim`, `replace`, `lpad`, `rpad`, `strCount` |
| Zahlen | `round`, `abs`, `ceil`, `floor`, `trunc`, `toNumber` |
| Datumswerte | `year`, `month`, `day`, `weekday`, `hour`, `today`, `now`, `addDay`, `addMonth`, `addYear`, `dayDiff`, `dateToString` |

```ts
import { nvl, Repository, upper, year } from '@lambdaorm/data-gateway-client-node'
import { Order, QryOrder } from './domain/model'

declare const from: number
const orders = await new Repository<Order, QryOrder>('Orders', client).query()
	.filter(p => year(p.orderDate) >= from)
	.map(p => ({ id: p.id, customer: upper(p.customer.name), region: nvl(p.shipRegion, '-') }))
	.execute({ from: 1997 })
```

Die übrigen [Operatoren und Funktionen](../../queries/operatorsAndFunctions/OperatorsAndFunctions.md) von λORM können
als Text in eine Abfrage geschrieben werden.

## Ein Modell von Hand {#model}

Das Modell muss nicht erzeugt werden: `Queryable`, `OneToMany`, `ManyToOne` und `OneToOne` werden exportiert, und ein
Repository nimmt jedes Typpaar:

```ts
import { connect, Repository, OneToMany } from '@lambdaorm/data-gateway-client-node'

interface Customer { id?: string, name?: string, country?: string, orders?: Order[] }
interface QryCustomer { id: string, name: string, country: string, orders: OneToMany<QryOrder> & QryOrder[] }

const customers = new Repository<Customer, QryCustomer>('Customers', gateway, { view: 'crm.sales' })
declare const country: string
const spanish = await customers.list({ country: 'Spain' }, p => p.country == country, p => p.orders)
```

Mehr: [Repository](../../usage/Repository.md) und [Typisierte Abfragen](../../usage/TypedQueries.md) in Verwendung, und
die Labs [Repository](Labs.md#repository), [Repository Query](Labs.md#repository-query) und
[Typed query](Labs.md#typed-query).
