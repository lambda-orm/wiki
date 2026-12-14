# Labs {#labs}

Los [labs de Node](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node) de
[data-gateway-labs](https://github.com/lambda-orm/data-gateway-labs): cada uno un gateway y una base de datos en docker
compose, y una aplicación Node que los usa con este cliente. Cada README va paso a paso, desde una carpeta vacía: se
escribe cada archivo, y se muestra la salida de cada comando.

## Cómo se ejecutan {#run}

Lo que necesitan: [Node](https://nodejs.org) 22 o posterior, Docker, y para los labs 01 a 06
[`dgw`](../cli/index.md#install) (`go install github.com/lambda-orm/data-gateway/packages/cli/cmd/dgw@latest`).

Todos los labs tienen la misma forma:

- un `.env` con las variables de la base de datos, la conexión de la fuente (`CNN_POSTGRES`, `CNN_MARIADB`) y la API
  key de la aplicación (`LAB_API_KEY`);
- el `lambdaORM.yaml` del esquema `lab`, montado en el gateway con su `.env` (y `orm_state/`);
- un `data-gateway.config.yaml` que sirve `lab` desde `/workspace/lab`, con un usuario `lab` de rol
  `lab.default.owner` que entra con la API key, el puerto de datos en 9291 y `management` en 9292:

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

- un `docker-compose.yaml` con la base de datos y `flaviorita/data-gateway:latest` (la configuración en
  `/config/data-gateway.config.yaml`);
- un proyecto TypeScript (`npm install @lambdaorm/data-gateway-client-node`, `tsc`) cuyo `src/index.ts` es el lab.

Los pasos de los labs 01 a 06:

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

Los labs 10 a 13 hacen la administración desde la aplicación, con el [cliente de administración](Admin.md): sin
`dgw`.

| Lab | Base de datos | Muestra |
| --- | --- | --- |
| [01 Basic](#basic) | PostgreSQL | servir un esquema, `dgw build`, una consulta escrita como función |
| [02 Queries](#queries) | PostgreSQL | include, map, sort, page, agrupar |
| [03 Repository](#repository) | PostgreSQL | los repositorios de `dgw build` |
| [04 Repository Query](#repository-query) | PostgreSQL | `query()` de un repositorio |
| [05 Transaction](#transaction) | PostgreSQL | varias escrituras en un script |
| [06 Typed query](#typed-query) | PostgreSQL | lambdas tipadas por el modelo, las funciones de λORM |
| [10 Fetch and read](#fetch-and-read) | MariaDB | `structure` y `fetch` con el cliente de administración |
| [11 Pull](#pull) | MariaDB | `pull`: su preview y su job |
| [12 Introspect](#introspect) | MariaDB | `introspect`: entidades y tablas a partir de datos |
| [13 Incorporate](#incorporate) | MariaDB | `incorporate`: entidades, tablas y datos a partir de datos |

## 01 Basic {#basic}

[labs/node/01-basic](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/01-basic): cómo servir un
esquema (`Countries` y `States` sobre PostgreSQL) con el gateway, crear sus tablas con `dgw push`, generar su código con
`dgw build`, y consultarlo desde Node. Las consultas son funciones tipadas por el modelo; el cliente envía su texto:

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

[labs/node/02-queries](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/02-queries): varias lecturas,
como funciones y como texto: las relaciones de una entidad, algunos de sus campos, un orden, una página y un grupo.

```ts
let result = await client.execute(() => Countries.include(p => p.states.map(p => p.name)).sort(p => p.name).page(1, 3))
result = await client.execute(() => Countries.include(p => p.states.map(p => [p.name, p.latitude, p.longitude])).sort(p => p.name).page(1, 2))
result = await client.execute('Countries.map(p => { region: p.region, count: count(p.iso3) }).sort(p => desc(p.count))')
```

## 03 Repository {#repository}

[labs/node/03-repository](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/03-repository): los
repositorios que escribe `dgw build`, sobre la conexión: insertar un país con sus estados, leerlo, actualizarlo y
borrarlo ([Repositorios](Repositories.md#repository)).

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
consultas de un repositorio construidas por sus cláusulas con `query()`: un bulk insert con sus relaciones, un filtro,
una proyección y un orden, y los borrados ([Consultas tipadas](Repositories.md#typed)).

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
varias escrituras en una transacción con un script de λORM (`executeScript`), y un script que falla después de
escribir, que no deja nada. El gateway tiene `scripts: { enabled: true }` ([Transacciones](Transactions.md#scripts)).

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

[labs/node/06-typed-query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/06-typed-query): las
consultas de un repositorio como lambdas tipadas por `QryCountry` y `QryState`, sus valores como variables de los
datos, un include con su propio filtro y orden, `count` en un `having` y un `map`, y borrados. Imprime el texto de λORM
(`normalize()`) y la sentencia (`sentence()`) de una consulta. Necesita el gateway 9.6.0 y el cliente 0.9.0 o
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

[labs/node/10-fetch](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/10-fetch): la aplicación
administra el gateway: `createAdmin` y una sesión con la API key, lo que λORM lee de un MariaDB con las tablas de
Northwind (`structure`: tablas, columnas, tipos, claves y relaciones), y las diferencias entre la base de datos y el
esquema (`fetch`, como job). Las tablas se crean con el script de Northwind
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

[labs/node/11-pull](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/11-pull): el comando `pull`
desde la aplicación: su preview (el diff del `lambdaORM.yaml`) y su job. El gateway escribe el `lambdaORM.yaml`
manteniendo sus comentarios, y después un `fetch` no encuentra diferencias
([Pull](../../schema/SchemaSynchronization-Pull.md)).

```ts
const preview = await admin.preview('lab', 'pull')
console.log(`pull will change the lambdaORM.yaml: +${(preview.diff as any).added} -${(preview.diff as any).removed} lines`)
const pulled = await admin.command('lab', 'pull')
const fetch = await admin.command('lab', 'fetch')
```

## 12 Introspect {#introspect}

[labs/node/12-introspect](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/12-introspect): el
comando `introspect` desde la aplicación: las entidades de los datos de `countries.json` en el esquema, y sus tablas
([Introspect](../../schema/SchemaSynchronization-Introspect.md)).

```ts
const data = JSON.parse(fs.readFileSync('countries.json', 'utf-8'))
const preview = await admin.preview('lab', 'introspect', { data, name: 'Countries' })
console.log('rows:', JSON.stringify(preview.rows))
const job = await admin.command('lab', 'introspect', { data, name: 'Countries' })
```

## 13 Incorporate {#incorporate}

[labs/node/13-incorporate](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/13-incorporate): el
comando `incorporate`: las entidades de los datos en el esquema, sus tablas y los datos, y luego una consulta de los
datos incorporados con el cliente ([Incorporate](../../schema/SchemaSynchronization-Incorporate.md)).

```ts
const job = await admin.command('lab', 'incorporate', { data, name: 'Countries' })
const client = await connect('http://localhost:9291/lab', { apiKey: process.env.LAB_API_KEY })
const argentina = await client.execute('Countries.include(p => [p.region, p.timezones]).filter(p => p.name == name)', { name: 'Argentina' })
```

Los labs de los demás clientes y de `dgw` están en [Labs](../../labs/index.md).
