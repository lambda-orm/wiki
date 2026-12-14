# Labs {#labs}

Os [labs de Node](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node) de
[data-gateway-labs](https://github.com/lambda-orm/data-gateway-labs): cada um um gateway e um banco de dados em docker
compose, e uma aplicação Node que os usa com este cliente. Cada README vai passo a passo, a partir de uma pasta vazia:
cada arquivo é escrito, e a saída de cada comando é mostrada.

## Como rodam {#run}

O que precisam: [Node](https://nodejs.org) 22 ou posterior, Docker, e para os labs 01 a 06
[`dgw`](../cli/index.md#install) (`go install github.com/lambda-orm/data-gateway/packages/cli/cmd/dgw@latest`).

Todos os labs têm a mesma forma:

- um `.env` com as variáveis do banco de dados, a conexão da fonte (`CNN_POSTGRES`, `CNN_MARIADB`) e a API key da
  aplicação (`LAB_API_KEY`);
- o `lambdaORM.yaml` do esquema `lab`, montado no gateway com seu `.env` (e `orm_state/`);
- um `data-gateway.config.yaml` que serve `lab` a partir de `/workspace/lab`, com um usuário `lab` de papel
  `lab.default.owner` que entra com a API key, a porta de dados em 9291 e `management` em 9292:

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

- um `docker-compose.yaml` com o banco de dados e `flaviorita/data-gateway:latest` (a configuração em
  `/config/data-gateway.config.yaml`);
- um projeto TypeScript (`npm install @lambdaorm/data-gateway-client-node`, `tsc`) cujo `src/index.ts` é o lab.

Os passos dos labs 01 a 06:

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

Os labs 10 a 13 fazem a administração a partir da aplicação, com o [cliente de administração](Admin.md): sem `dgw`.

| Lab | Banco de dados | Mostra |
| --- | --- | --- |
| [01 Basic](#basic) | PostgreSQL | servir um esquema, `dgw build`, uma consulta escrita como função |
| [02 Queries](#queries) | PostgreSQL | include, map, sort, page, agrupar |
| [03 Repository](#repository) | PostgreSQL | os repositórios de `dgw build` |
| [04 Repository Query](#repository-query) | PostgreSQL | `query()` de um repositório |
| [05 Transaction](#transaction) | PostgreSQL | várias escritas em um script |
| [06 Typed query](#typed-query) | PostgreSQL | lambdas tipadas pelo modelo, as funções de λORM |
| [10 Fetch and read](#fetch-and-read) | MariaDB | `structure` e `fetch` com o cliente de administração |
| [11 Pull](#pull) | MariaDB | `pull`: seu preview e seu job |
| [12 Introspect](#introspect) | MariaDB | `introspect`: entidades e tabelas a partir de dados |
| [13 Incorporate](#incorporate) | MariaDB | `incorporate`: entidades, tabelas e dados a partir de dados |

## 01 Basic {#basic}

[labs/node/01-basic](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/01-basic): como servir um
esquema (`Countries` e `States` sobre PostgreSQL) com o gateway, criar suas tabelas com `dgw push`, gerar seu código com
`dgw build`, e consultá-lo a partir do Node. As consultas são funções tipadas pelo modelo; o cliente envia seu texto:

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

[labs/node/02-queries](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/02-queries): várias leituras,
como funções e como texto: as relações de uma entidade, alguns de seus campos, uma ordem, uma página e um agrupamento.

```ts
let result = await client.execute(() => Countries.include(p => p.states.map(p => p.name)).sort(p => p.name).page(1, 3))
result = await client.execute(() => Countries.include(p => p.states.map(p => [p.name, p.latitude, p.longitude])).sort(p => p.name).page(1, 2))
result = await client.execute('Countries.map(p => { region: p.region, count: count(p.iso3) }).sort(p => desc(p.count))')
```

## 03 Repository {#repository}

[labs/node/03-repository](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/03-repository): os
repositórios que `dgw build` escreve, sobre a conexão: inserir um país com seus estados, lê-lo, atualizá-lo e
excluí-lo ([Repositórios](Repositories.md#repository)).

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
consultas de um repositório construídas pelas suas cláusulas com `query()`: um bulk insert com suas relações, um
filtro, uma projeção e uma ordem, e as exclusões ([Consultas tipadas](Repositories.md#typed)).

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
várias escritas em uma transação com um script de λORM (`executeScript`), e um script que falha depois de escrever,
que não deixa nada. O gateway tem `scripts: { enabled: true }` ([Transações](Transactions.md#scripts)).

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

[labs/node/06-typed-query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/06-typed-query): as
consultas de um repositório como lambdas tipadas por `QryCountry` e `QryState`, seus valores como variáveis dos dados,
um include com seu próprio filtro e ordem, `count` em um `having` e um `map`, e exclusões. Imprime o texto de λORM
(`normalize()`) e a sentença (`sentence()`) de uma consulta. Precisa do gateway 9.6.0 e do cliente 0.9.0 ou
posteriores.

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

[labs/node/10-fetch](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/10-fetch): a aplicação
administra o gateway: `createAdmin` e uma sessão com a API key, o que λORM lê de um MariaDB com as tabelas do Northwind
(`structure`: tabelas, colunas, tipos, chaves e relações), e as diferenças entre o banco de dados e o esquema (`fetch`,
como job). As tabelas são criadas com o script do Northwind ([Fetch](../../schema/SchemaSynchronization-Fetch.md)).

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

[labs/node/11-pull](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/11-pull): o comando `pull`
a partir da aplicação: seu preview (o diff do `lambdaORM.yaml`) e seu job. O gateway escreve o `lambdaORM.yaml`
mantendo seus comentários, e depois um `fetch` não encontra diferenças
([Pull](../../schema/SchemaSynchronization-Pull.md)).

```ts
const preview = await admin.preview('lab', 'pull')
console.log(`pull will change the lambdaORM.yaml: +${(preview.diff as any).added} -${(preview.diff as any).removed} lines`)
const pulled = await admin.command('lab', 'pull')
const fetch = await admin.command('lab', 'fetch')
```

## 12 Introspect {#introspect}

[labs/node/12-introspect](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/12-introspect): o
comando `introspect` a partir da aplicação: as entidades dos dados de `countries.json` no esquema, e suas tabelas
([Introspect](../../schema/SchemaSynchronization-Introspect.md)).

```ts
const data = JSON.parse(fs.readFileSync('countries.json', 'utf-8'))
const preview = await admin.preview('lab', 'introspect', { data, name: 'Countries' })
console.log('rows:', JSON.stringify(preview.rows))
const job = await admin.command('lab', 'introspect', { data, name: 'Countries' })
```

## 13 Incorporate {#incorporate}

[labs/node/13-incorporate](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/13-incorporate): o
comando `incorporate`: as entidades dos dados no esquema, suas tabelas e os dados, e depois uma consulta dos dados
incorporados com o cliente ([Incorporate](../../schema/SchemaSynchronization-Incorporate.md)).

```ts
const job = await admin.command('lab', 'incorporate', { data, name: 'Countries' })
const client = await connect('http://localhost:9291/lab', { apiKey: process.env.LAB_API_KEY })
const argentina = await client.execute('Countries.include(p => [p.region, p.timezones]).filter(p => p.name == name)', { name: 'Argentina' })
```

Os labs dos demais clientes e do `dgw` estão em [Labs](../../labs/index.md).
