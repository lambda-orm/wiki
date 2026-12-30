# Repositórios e consultas tipadas {#repositories}

Um repositório é a entrada para uma entidade: os métodos de λORM (`insert`, `update`, `delete`, `list`, `first`,
`query()`…), cada um uma consulta que o gateway executa com as permissões da credencial. Suas consultas são lambdas de
TypeScript tipadas pelo modelo do esquema: o compilador verifica cada propriedade, e os valores vão para os dados,
nunca para o texto. [`dgw build`](../cli/Build.md) escreve o modelo e os repositórios.

## dgw build {#build}

O gateway gera o código do domínio de um esquema para este cliente; `dgw` o escreve em uma pasta:

```sh
dgw build --out src/countries/domain
ls src/countries/domain
# model.ts  repositoryCountry.ts  repositoryState.ts
```

| Flag | |
| --- | --- |
| `--out`, `-O` | a pasta desta máquina onde escrever o código |
| `-m`, `--model` | só o modelo (`model.ts`, `queries.ts`) |
| `-r`, `--repositories` | só os repositórios (ambos quando nenhum é dado) |
| `--view <view.role>` | o domínio desse papel: suas entidades e propriedades, e seus repositórios com essa view |
| `--all-roles` | com `--view`, cada papel da view na sua própria pasta |
| `--write` | escrevê-lo também no workspace do esquema (`<paths.src>/node/<paths.domain>`) |

`-l node` é a linguagem padrão. O comando precisa da ação `sourceCode.write` e de uma sessão de management
(`dgw login`); o cliente de administração faz o mesmo com [`build`](Admin.md#build).

| Arquivo | O que tem | Escrito |
| --- | --- | --- |
| `model.ts` | uma classe por entidade (suas propriedades opcionais, suas listas como arrays), uma interface `Qry<Entity>` por entidade para suas consultas, os enums, e um `Queryable` por entidade (`Countries`) para as consultas escritas como funções | toda vez: é de λORM |
| `queries.ts` | quando o esquema tem [consultas nomeadas](Queries.md#named-queries): seus tipos e uma classe por namespace que as chama | toda vez |
| `repository<Entity>.ts` | um repositório por entidade, sobre o cliente | uma vez: depois é seu, e `--write` não o sobrescreve |

O que `model.ts` tem para `Countries` e `States` do lab:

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
// … State e QryState
export let Countries: Queryable<QryCountry>
export let States: Queryable<QryState>
```

E `repositoryCountry.ts`:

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

**Por papel.** Com `--view shop.seller` o código é o domínio que esse papel vê: as propriedades que ele não escreve são
`readonly`, uma entidade que ele só lê recebe um `ReadRepository` e uma que só escreve um `WriteRepository`, e os
repositórios usam essa view por padrão (`options = { view: 'shop.seller' }`). `--all-roles --view shop` escreve uma
pasta por papel da view.

## O repositório {#repository}

`new Repository<TEntity, TQuery>(name, client, options?)`: o nome da entidade, a conexão, e `RepositoryOptions`
`{ stage?, view? }` para suas consultas (nenhuma: as da conexão). Os repositórios gerados recebem `(client, options?)`.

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

| Método | O que executa | Responde |
| --- | --- | --- |
| `insert(entity, include?)` | `Entity.insert()`, com as relações de `include` | os dados inseridos |
| `bulkInsert(entities, include?)` | `Entity.bulkInsert()` | os dados inseridos |
| `update(entity, include?)` | `Entity.update()`, pela sua chave primária | linhas alteradas |
| `updateAll(data, map, filter?, include?)` | `Entity.updateAll(map).filter(filter)` | linhas alteradas |
| `merge(entity, include?)`, `upsert(entity, include?)` | `Entity.merge()`, `Entity.upsert()` | linhas alteradas |
| `delete(entity, include?)` | `Entity.delete()`, pela sua chave primária | linhas excluídas |
| `bulkDelete(entities, include?)` | `Entity.bulkDelete()` | o número de linhas apagadas (`number`; gateway ≥ 9.38.7) |
| `bulkMerge(entities, include?)` | `Entity.bulkMerge()` | o que λORM responde |
| `deleteAll(data, filter?, include?)` | `Entity.deleteAll().filter(filter)`: sem filtro, todas as linhas | linhas excluídas |
| `list(data, filter?, include?)` | `Entity.filter(filter).include(include)` | as entidades |
| `distinct(data, filter?, include?)` | `Entity.distinct()…` | as linhas |
| `first(data, filter?, include?)`, `last(…)` | `Entity.first()…`, `Entity.last()…` | a entidade, ou `null` |
| `execute(query, data?)` | o nome da entidade e o texto de `query` depois dele (`.filter(p => p.id == id)`) | seu resultado |
| `query()` | uma consulta tipada da entidade, construída pelas suas cláusulas | um `Queryable<TQuery>` |

`filter`, `include` e `map` são lambdas sobre `TQuery`; `data` tem os valores das suas variáveis. `include` nomeia
relações, com suas próprias cláusulas: `p => p.states`, `p => [p.region, p.timezones]`,
`p => p.states.filter(s => s.name.startsWith(letter)).sort(s => s.name)`.

**`ReadRepository`** tem só `list`, `distinct`, `first`, `last` e `query()`; **`WriteRepository`** só `insert`,
`bulkInsert`, `update` e `delete`: as entidades que um papel só lê ou só escreve. Seu construtor é o de `Repository`.

## Consultas tipadas {#typed}

`query()` dá uma consulta da entidade construída pelas suas cláusulas, como em λORM: `filter`, `include`, `map`,
`having`, `sort`, `page`, `first`, `last`, `distinct` para ler, e `insert`, `bulkInsert`, `update`, `updateAll`,
`merge`, `upsert`, `delete`, `bulkDelete`, `bulkMerge`, `deleteAll` para escrever. Cada passo permite só as cláusulas
que podem segui-lo (depois de `sort`, só `page`). O fim da cadeia:

| Método | |
| --- | --- |
| `execute(data)` | a executa: suas linhas, ou o que a escrita responde |
| `normalize()` | seu texto de λORM, como o gateway o recebe |
| `sentence()` | o que executaria (`QueryPlan`: o `plan` do gateway) |
| `model()`, `parameters()`, `constraints()`, `metadata()` | seus [metadados](Queries.md#metadata) |

```ts
import { count, desc } from '@lambdaorm/data-gateway-client-node'

// as variáveis das consultas, declaradas para o compilador: seus valores estão nos dados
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

As regras de uma lambda:

- **O que vai é seu texto.** Um nome que não é da entidade é uma variável dos dados: declare-o com `declare const`
  para o compilador, e dê seu valor em `execute(data)`. Um valor local escrito na lambda (`p.name == name`, com `name`
  uma constante do programa) vai como o nome `name`, não como seu valor.
- **Só o que λORM tem.** Os métodos de uma string ou de um número em uma lambda (`startsWith`, `includes`…) e os
  operadores são os da [linguagem de consultas](../../queries/Query-Language.md); `==` e `===` são o mesmo.
- O que um compilador escreve para um import (`(0, lib_1.count)(p.id)`, `model_1.Countries`, `import_x.count`) é
  removido antes de a consulta ir, em cada cláusula.

## As funções de λORM {#functions}

As funções de λORM são exportadas, tipadas, para escrevê-las nas lambdas: o cliente escreve seu texto e o gateway as
executa, nos seus bancos de dados. Chamadas fora de uma consulta, lançam um erro.

| Tipo | Funções |
| --- | --- |
| Agregados | `count`, `sum`, `avg`, `max`, `min` |
| Ordem | `asc`, `desc` |
| Nulos e comparações | `nvl`, `isNull`, `isNotNull`, `between`, `like` |
| Strings | `upper`, `lower`, `concat`, `substr`, `trim`, `replace`, `lpad`, `rpad`, `strCount` |
| Números | `round`, `abs`, `ceil`, `floor`, `trunc`, `toNumber` |
| Datas | `year`, `month`, `day`, `weekday`, `hour`, `today`, `now`, `addDay`, `addMonth`, `addYear`, `dayDiff`, `dateToString` |

```ts
import { nvl, Repository, upper, year } from '@lambdaorm/data-gateway-client-node'
import { Order, QryOrder } from './domain/model'

declare const from: number
const orders = await new Repository<Order, QryOrder>('Orders', client).query()
	.filter(p => year(p.orderDate) >= from)
	.map(p => ({ id: p.id, customer: upper(p.customer.name), region: nvl(p.shipRegion, '-') }))
	.execute({ from: 1997 })
```

Os demais [operadores e funções](../../queries/operatorsAndFunctions/OperatorsAndFunctions.md) de λORM podem ser
escritos em uma consulta como texto.

## Um modelo à mão {#model}

O modelo não precisa ser gerado: `Queryable`, `OneToMany`, `ManyToOne` e `OneToOne` são exportados, e um repositório
aceita qualquer par de tipos:

```ts
import { connect, Repository, OneToMany } from '@lambdaorm/data-gateway-client-node'

interface Customer { id?: string, name?: string, country?: string, orders?: Order[] }
interface QryCustomer { id: string, name: string, country: string, orders: OneToMany<QryOrder> & QryOrder[] }

const customers = new Repository<Customer, QryCustomer>('Customers', gateway, { view: 'crm.sales' })
declare const country: string
const spanish = await customers.list({ country: 'Spain' }, p => p.country == country, p => p.orders)
```

Mais: [Repository](../../usage/Repository.md) e [Consultas tipadas](../../usage/TypedQueries.md) em Uso, e os labs
[Repository](Labs.md#repository), [Repository Query](Labs.md#repository-query) e [Typed query](Labs.md#typed-query).
