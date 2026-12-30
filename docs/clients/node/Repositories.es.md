# Repositorios y consultas tipadas {#repositories}

Un repositorio es la entrada a una entidad: los métodos de λORM (`insert`, `update`, `delete`, `list`, `first`,
`query()`…), cada uno una consulta que el gateway ejecuta con los permisos de la credencial. Sus consultas son lambdas
de TypeScript tipadas por el modelo del esquema: el compilador comprueba cada propiedad, y los valores van a los datos,
nunca al texto. [`dgw build`](../cli/Build.md) escribe el modelo y los repositorios.

## dgw build {#build}

El gateway genera el código del dominio de un esquema para este cliente; `dgw` lo escribe en una carpeta:

```sh
dgw build --out src/countries/domain
ls src/countries/domain
# model.ts  repositoryCountry.ts  repositoryState.ts
```

| Flag | |
| --- | --- |
| `--out`, `-O` | la carpeta de esta máquina donde escribir el código |
| `-m`, `--model` | solo el modelo (`model.ts`, `queries.ts`) |
| `-r`, `--repositories` | solo los repositorios (ambos cuando no se da ninguno) |
| `--view <view.role>` | el dominio de ese rol: sus entidades y propiedades, y sus repositorios con esa view |
| `--all-roles` | con `--view`, cada rol de la view en su propia carpeta |
| `--write` | escribirlo también en el workspace del esquema (`<paths.src>/node/<paths.domain>`) |

`-l node` es el lenguaje por defecto. El comando necesita la acción `sourceCode.write` y una sesión de management
(`dgw login`); el cliente de administración hace lo mismo con [`build`](Admin.md#build).

| Archivo | Qué tiene | Se escribe |
| --- | --- | --- |
| `model.ts` | una clase por entidad (sus propiedades opcionales, sus listas como arrays), una interfaz `Qry<Entity>` por entidad para sus consultas, los enums, y un `Queryable` por entidad (`Countries`) para las consultas escritas como funciones | cada vez: es de λORM |
| `queries.ts` | cuando el esquema tiene [consultas con nombre](Queries.md#named-queries): sus tipos y una clase por namespace que las llama | cada vez |
| `repository<Entity>.ts` | un repositorio por entidad, sobre el cliente | una vez: luego es suyo, y `--write` no lo sobrescribe |

Lo que tiene `model.ts` para `Countries` y `States` del lab:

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
// … State y QryState
export let Countries: Queryable<QryCountry>
export let States: Queryable<QryState>
```

Y `repositoryCountry.ts`:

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

**Por rol.** Con `--view shop.seller` el código es el dominio que ve ese rol: las propiedades que no escribe son
`readonly`, una entidad que solo lee recibe un `ReadRepository` y una que solo escribe un `WriteRepository`, y los
repositorios usan esa view por defecto (`options = { view: 'shop.seller' }`). `--all-roles --view shop` escribe una
carpeta por rol de la view.

## El repositorio {#repository}

`new Repository<TEntity, TQuery>(name, client, options?)`: el nombre de la entidad, la conexión, y `RepositoryOptions`
`{ stage?, view? }` para sus consultas (ninguna: las de la conexión). Los repositorios generados toman
`(client, options?)`.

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

| Método | Qué ejecuta | Responde |
| --- | --- | --- |
| `insert(entity, include?)` | `Entity.insert()`, con las relaciones de `include` | los datos insertados |
| `bulkInsert(entities, include?)` | `Entity.bulkInsert()` | los datos insertados |
| `update(entity, include?)` | `Entity.update()`, por su clave primaria | filas cambiadas |
| `updateAll(data, map, filter?, include?)` | `Entity.updateAll(map).filter(filter)` | filas cambiadas |
| `merge(entity, include?)`, `upsert(entity, include?)` | `Entity.merge()`, `Entity.upsert()` | filas cambiadas |
| `delete(entity, include?)` | `Entity.delete()`, por su clave primaria | filas borradas |
| `bulkDelete(entities, include?)` | `Entity.bulkDelete()` | el número de filas borradas (`number`; gateway ≥ 9.38.7) |
| `bulkMerge(entities, include?)` | `Entity.bulkMerge()` | lo que responde λORM |
| `deleteAll(data, filter?, include?)` | `Entity.deleteAll().filter(filter)`: sin filtro, todas las filas | filas borradas |
| `list(data, filter?, include?)` | `Entity.filter(filter).include(include)` | las entidades |
| `distinct(data, filter?, include?)` | `Entity.distinct()…` | las filas |
| `first(data, filter?, include?)`, `last(…)` | `Entity.first()…`, `Entity.last()…` | la entidad, o `null` |
| `execute(query, data?)` | el nombre de la entidad y el texto de `query` tras él (`.filter(p => p.id == id)`) | su resultado |
| `query()` | una consulta tipada de la entidad, construida por sus cláusulas | un `Queryable<TQuery>` |

`filter`, `include` y `map` son lambdas sobre `TQuery`; `data` tiene los valores de sus variables. `include` nombra
relaciones, con sus propias cláusulas: `p => p.states`, `p => [p.region, p.timezones]`,
`p => p.states.filter(s => s.name.startsWith(letter)).sort(s => s.name)`.

**`ReadRepository`** tiene solo `list`, `distinct`, `first`, `last` y `query()`; **`WriteRepository`** solo `insert`,
`bulkInsert`, `update` y `delete`: las entidades que un rol solo lee o solo escribe. Su constructor es el de
`Repository`.

## Consultas tipadas {#typed}

`query()` da una consulta de la entidad construida por sus cláusulas, como en λORM: `filter`, `include`, `map`,
`having`, `sort`, `page`, `first`, `last`, `distinct` para leer, e `insert`, `bulkInsert`, `update`, `updateAll`,
`merge`, `upsert`, `delete`, `bulkDelete`, `bulkMerge`, `deleteAll` para escribir. Cada paso permite solo las
cláusulas que pueden seguirlo (tras `sort`, solo `page`). El final de la cadena:

| Método | |
| --- | --- |
| `execute(data)` | la ejecuta: sus filas, o lo que responde la escritura |
| `normalize()` | su texto de λORM, tal como lo recibe el gateway |
| `sentence()` | lo que ejecutaría (`QueryPlan`: el `plan` del gateway) |
| `model()`, `parameters()`, `constraints()`, `metadata()` | sus [metadatos](Queries.md#metadata) |

```ts
import { count, desc } from '@lambdaorm/data-gateway-client-node'

// las variables de las consultas, declaradas para el compilador: sus valores están en los datos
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

Las reglas de una lambda:

- **Lo que va es su texto.** Un nombre que no es de la entidad es una variable de los datos: declárelo con
  `declare const` para el compilador, y dé su valor en `execute(data)`. Un valor local escrito en la lambda
  (`p.name == name`, con `name` una constante del programa) va como el nombre `name`, no como su valor.
- **Solo lo que λORM tiene.** Los métodos de un string o un número en una lambda (`startsWith`, `includes`…) y los
  operadores son los del [lenguaje de consultas](../../queries/Query-Language.md); `==` y `===` son lo mismo.
- Lo que un compilador escribe para un import (`(0, lib_1.count)(p.id)`, `model_1.Countries`, `import_x.count`) se
  quita antes de que la consulta vaya, en cada cláusula.

## Las funciones de λORM {#functions}

Las funciones de λORM se exportan, tipadas, para escribirlas en las lambdas: el cliente escribe su texto y el gateway
las ejecuta, en sus bases de datos. Llamadas fuera de una consulta, lanzan un error.

| Tipo | Funciones |
| --- | --- |
| Agregados | `count`, `sum`, `avg`, `max`, `min` |
| Orden | `asc`, `desc` |
| Nulos y comparaciones | `nvl`, `isNull`, `isNotNull`, `between`, `like` |
| Strings | `upper`, `lower`, `concat`, `substr`, `trim`, `replace`, `lpad`, `rpad`, `strCount` |
| Números | `round`, `abs`, `ceil`, `floor`, `trunc`, `toNumber` |
| Fechas | `year`, `month`, `day`, `weekday`, `hour`, `today`, `now`, `addDay`, `addMonth`, `addYear`, `dayDiff`, `dateToString` |

```ts
import { nvl, Repository, upper, year } from '@lambdaorm/data-gateway-client-node'
import { Order, QryOrder } from './domain/model'

declare const from: number
const orders = await new Repository<Order, QryOrder>('Orders', client).query()
	.filter(p => year(p.orderDate) >= from)
	.map(p => ({ id: p.id, customer: upper(p.customer.name), region: nvl(p.shipRegion, '-') }))
	.execute({ from: 1997 })
```

Los demás [operadores y funciones](../../queries/operatorsAndFunctions/OperatorsAndFunctions.md) de λORM pueden
escribirse en una consulta como texto.

## Un modelo a mano {#model}

El modelo no tiene que ser generado: `Queryable`, `OneToMany`, `ManyToOne` y `OneToOne` se exportan, y un repositorio
toma cualquier par de tipos:

```ts
import { connect, Repository, OneToMany } from '@lambdaorm/data-gateway-client-node'

interface Customer { id?: string, name?: string, country?: string, orders?: Order[] }
interface QryCustomer { id: string, name: string, country: string, orders: OneToMany<QryOrder> & QryOrder[] }

const customers = new Repository<Customer, QryCustomer>('Customers', gateway, { view: 'crm.sales' })
declare const country: string
const spanish = await customers.list({ country: 'Spain' }, p => p.country == country, p => p.orders)
```

Más: [Repository](../../usage/Repository.md) y [Consultas tipadas](../../usage/TypedQueries.md) en Uso, y los labs
[Repository](Labs.md#repository), [Repository Query](Labs.md#repository-query) y [Typed query](Labs.md#typed-query).
