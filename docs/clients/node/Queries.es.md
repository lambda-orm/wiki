# Consultas {#queries}

Una consulta es el texto de una [expresión de λORM](../../queries/Query-Language.md); sus valores van aparte, en sus
datos, como variables. El gateway la comprueba contra el rol de la credencial, la traduce al dialecto de cada fuente y
la ejecuta. Los ejemplos usan el gateway de [Primeros pasos](../../data-gateway/GettingStarted.md) (Northwind).

## execute {#execute}

`execute<T = any>(query, data?, options?): Promise<T>` ejecuta una consulta y responde su resultado:

```ts
interface Product { name: string, price: number }

const products = await gateway.execute<Product[]>(
	'Products.filter(p => p.price > minPrice).map(p => ({ name: p.name, price: p.price })).sort(p => desc(p.price)).page(1, 3)',
	{ minPrice: 50 })
```

| La consulta | Qué responde |
| --- | --- |
| una lectura (`filter`, `map`, `include`, `first`…) | sus filas, un array |
| `insert()`, `bulkInsert()` | los datos insertados |
| `update()`, `updateAll()`, `delete()`, `deleteAll()` | el número de filas cambiadas (`0` cuando nada coincidió) |
| `bulkDelete()` | el número de filas borradas (`number`; gateway ≥ 9.38.7) |
| `merge()`, `upsert()`, `bulkMerge()` | lo que λORM responde para ellas |

`T` es solo lo que el código dice que recibe: el cliente no comprueba las filas. [`dgw build`](Repositories.md) escribe
los tipos de las entidades, y [`model()`](#metadata) dice la forma de un resultado.

**Los datos.** Cada nombre de la consulta que no es de una entidad es una variable, y su valor está en los datos. Para
una escritura, los datos son la entidad misma:

```ts
await gateway.execute('Categories.insert()', { name: 'Drinks', description: 'Soft drinks' })
await gateway.execute('Products.update(p => ({ price: price })).filter(p => p.id == id)', { id: 1, price: 19 })
await gateway.execute('Orders.insert().include(p => p.details)', {
	customerId: 'ALFKI', orderDate: '2026-12-14', details: [{ productId: 1, unitPrice: 18, quantity: 2 }]
})
```

Un valor nunca va en el texto: el texto de una consulta puede registrarse, cachearse y autorizarse tal cual, y nada de
lo que escribe el usuario pasa a formar parte de él. Los operadores y funciones son los del
[lenguaje de consultas](../../queries/Query-Language.md); las cláusulas, las de [Select](../../queries/Select.md),
[Include](../../queries/Include.md), [Grouping](../../queries/Grouping.md), [Insert](../../queries/Insert.md),
[Update](../../queries/Update.md) y [Delete](../../queries/Delete.md).

**Lo que una lectura deja fuera.** Una lectura no responde las propiedades cuyo valor es `null`, `""` o `[]`; las
opciones `includeNull` e `includeEmpty` las mantienen.

## Las opciones de una consulta {#options}

El último argumento de `execute`, `stream`, `query`, `plan` y `executeScript` es un `QueryOptions` (de
`@lambdaorm/base`):

| Opción | |
| --- | --- |
| `stage` | el stage en el que corre la consulta; por defecto el de `connect`, o el primer stage del esquema |
| `view` | la [view y el rol](../../data-gateway/Security.md#choice) del usuario, `<view>.<role>`, entre los de la credencial |
| `context` | valores del [contexto](../../data-gateway/Security.md#context) de la consulta: solo las claves que el esquema deja elegir al cliente |
| `includeNull`, `includeEmpty` | una lectura mantiene las propiedades que son `null`, o `""` y `[]` |
| `maxRows` | el máximo de filas de una lectura, hasta el `maxRows` del rol: una más es el error `invalid` (`TooManyRowsError`) |
| `batchSize` | las filas de cada lote de un [stream](Streams.md) (1 a 10 000) |

```ts
const rows = await gateway.execute('Customers.map(p => ({ id: p.id, region: p.region }))', {},
	{ stage: 'default', view: 'shop.reader', includeNull: true })
```

Lo que la credencial no puede elegir (un stage, una view o una clave de contexto que no son suyos) lo rechaza el
gateway; el cliente envía las opciones tal cual.

## Una consulta como función {#lambda}

Una consulta puede escribirse como una función cuyo cuerpo es la consulta; el cliente envía el texto de su cuerpo:

```ts
import { Countries, States } from './countries/domain/model'

await client.execute(() => Countries.bulkInsert().include(p => p.states), data)
const result = await client.execute(() => Countries.filter(p => p.iso3 === 'ARG')
	.include(p => p.states.map(p => p.name).filter(p => p.name.startsWith('C'))))
```

`Countries` y `States` son los `Queryable` del modelo que escribe [`dgw build`](Repositories.md#build): el compilador
comprueba las propiedades, y la función nunca se ejecuta en Node. Lo que va es su texto, así que una variable del
programa en la lambda va como su nombre, no como su valor: declárela para el compilador y dé su valor en los datos.

```ts
declare const minimum: number   // solo para el compilador: su valor está en los datos
const rows = await client.execute(() => States.filter(p => p.id > minimum), { minimum: 30 })
```

Lo que un compilador escribe para un import (`model_1.Countries` de tsc en CommonJS, `(0, lib_1.count)(p.id)`,
`import_x.count` de esbuild) se quita antes de que la consulta vaya. `queryText(query)` da el texto que se enviaría;
`lambdaText(source)` y `cleanLambda(text)` son los pasos que usa.

## Cómo llegan las filas {#rows}

Desde la 0.17.0, con un gateway ≥ 9.50.0 y por `http(s)://`, las filas llegan en binario (`application/vnd.lambdaorm.rows`) en `execute`, las
consultas con nombre, los repositorios y las transacciones interactivas. Las lecturas grandes y los includes tardan entre un 20 y un 40 % menos, con menos memoria;
una fila en cada llamada, lo mismo. No hay nada que cambiar: los valores son los del JSON (las fechas siguen siendo textos).

Un gateway anterior responde JSON, y también las lecturas en streaming, los scripts, WebSocket y MCP.

## Plan y metadatos {#metadata}

Lo que haría una consulta, sin ejecutarla:

| Método | Qué responde |
| --- | --- |
| `plan(query, options?)` | las sentencias que ejecutaría: `{ entity, dialect, source, sentence, children?, inMemory? }` (`QueryPlan`) |
| `model(query)` | la forma de su resultado: `[{ name, type, required?, enum?, children? }]` (`MetadataModel[]`) |
| `parameters(query)` | las variables que necesita en sus datos: `[{ name, type, children? }]` (`MetadataParameter[]`) |
| `constraints(query)` | las restricciones de sus entidades: `{ entity, constraints, children? }` (`MetadataConstraint`) |
| `metadata(query)` | su árbol analizado: cada sentencia con su acción, entidad, columnas, parámetros y restricciones (`Metadata`) |

```ts
const query = 'Orders.filter(p => p.customerId == customerId).include(p => p.details)'
const plan = await gateway.plan(query)
console.log(plan.dialect, plan.sentence)            // PostgreSQL SELECT o.OrderID AS "id", …
for (const child of plan.children ?? []) console.log(child.entity, child.sentence)
console.log(await gateway.parameters(query))        // [ { name: 'customerId', type: 'string' } ]
console.log(await gateway.model(query))             // [ { name: 'id', type: 'integer' }, …, { name: 'details', type: 'Orders.details[]', children: […] } ]
```

Una consulta entre fuentes tiene `inMemory`: lo que corre en memoria después de sus sentencias
([Entre fuentes](../../queries/CrossSource.md)). Más en [Metadatos](../../queries/Metadata.md).

## Consultas con nombre {#named-queries}

Las consultas de los proyectos del esquema (`application.projects`) pueden llamarse por su nombre,
`[<namespace>.]<query>`, con sus parámetros; el cliente nunca ve su texto
([consultas con nombre](../../data-gateway/Rest.md#named-queries)).

```ts
const list = await gateway.queries()   // las que esta credencial puede usar
for (const q of list) console.log(q.name, q.parameters.map(p => p.name), q.writes)
// Northwind.customersOf [ 'country' ] false

const customers = await gateway.query('Northwind.customersOf', { country: 'Germany' })
```

`queries()` responde `{ name, description?, parameters, model, writes }` de cada una. `query(name, data?, options?)`
ejecuta una; sobre MCP llama a la herramienta `query_[<namespace>__]<query>` (un nombre de herramienta no tiene punto). A
través del gateway, `query()` ejecuta solo los elementos de `type: query`. Un script de un proyecto se llama
desde otro script con `orm.executeQuery(name, data, options)`, y está bloqueado hasta que pasan sus tests
([un script en un proyecto](../../usage/Script.md#a-script-with-a-name-in-a-project)).

[`dgw build`](Repositories.md#build) escribe `queries.ts` cuando el esquema tiene consultas con nombre: una clase por
namespace con un método por consulta, tipado por sus parámetros y su resultado:

```ts
import { NorthwindQueries } from './domain/queries'

const northwind = new NorthwindQueries(gateway)          // opcional: QueryOptions de cada consulta
const customers = await northwind.customersOf({ country: 'Germany' })
```

## Scripts {#scripts}

`executeScript<T = any>(script, data?, options?): Promise<T>` ejecuta un [script de λORM](../../usage/Script.md):
varias consultas y la lógica entre ellas, en una transacción del gateway. Responde el valor de su última sentencia;
cuando falla, no queda nada de él.

```ts
const script = `
	orm.execute("Countries.insert().include(p => p.states)", country);
	orm.execute("Countries.updateAll(p => ({ name: name })).filter(p => p.iso3 == iso3)", { name: "Argentina!", iso3: country.iso3 });
	orm.execute("Countries.filter(p => p.iso3 == iso3).include(p => p.states)", { iso3: country.iso3 })
`
const inserted = await client.executeScript(script, { country })
```

- El gateway necesita `scripts: { enabled: true }` en su configuración, y el rol la acción `script`; sin ellos el error
  es `forbidden`.
- `throw { status: 422, message: '…' }` en el script lo deshace y es el error de la llamada, con ese estado (`422` es
  el código `invalid`, `404` es `not_found`).
- En el gateway un script tiene `orm.execute(query, data)` y `orm.executeQuery(name, data, options)`. Sus
  límites vienen solo de la configuración (`scripts: { maxLength: 20000, timeoutMs: 30000, maxIterations: 100000 }`):
  el `timeout` y el `maxIterations` de `ScriptOptions` se ignoran.
- El `stage` y la `view` de sus opciones son los de su transacción.

Un script es una llamada; una [transacción interactiva](Transactions.md) mantiene la lógica en la aplicación.

## Escrituras que esperan a una persona {#approvals}

Una escritura puede [esperar a que una persona la apruebe](../../data-gateway/Security.md#approvals): `execute`,
`query` o `executeScript` responden `{ approval, status: 'pending', expiresAt, message }` enseguida, y `approval(id)`
dice su estado (`pending`, `approved`, `done` con su `result`, `failed`, `rejected` con su `reason`, `expired`):

```ts
import { isApprovalPending } from '@lambdaorm/data-gateway-client-node'

const result = await gateway.execute('Products.deleteAll()')
if (isApprovalPending(result)) console.log((await gateway.approval(result.approval)).status)
```

Las aprobaciones aún no están disponibles en el gateway: `approval()` responde el estado 501.

## El esquema {#schema}

`gateway.schema` lee el esquema tal como el gateway lo cargó, filtrado por el rol de la credencial. Un nombre que no
existe falla con el código `not_found`.

| Método | Qué responde |
| --- | --- |
| `schema.schema()` | el esquema entero |
| `schema.version()` | `{ version }` del esquema |
| `schema.domain()` | el dominio: entidades y enums |
| `schema.entities()`, `schema.entity(name)` | las entidades, o una |
| `schema.enums()`, `schema.enum(name)` | los enums, o uno |
| `schema.sources()`, `schema.source(name)` | las fuentes: `{ name, dialect }` |
| `schema.mappings()`, `schema.mapping(name)`, `schema.entityMapping(mapping, entity)` | los mappings, uno, o una entidad en uno |
| `schema.stages()`, `schema.stage(name)` | los stages, o uno |
| `schema.views()` | los nombres de las views |
| `schema.search(text)` | entidades, propiedades y relaciones cuyo nombre tiene el texto, una línea cada una: `{ matches, more?, hint?, didYouMean? }` |
| `schema.describe(entities)` | algunas entidades, dos líneas cada una: `{ entities, notFound? }`, los nombres que no existen con los más cercanos |
| `schema.typings()` | las declaraciones de TypeScript del dominio, como texto |

`search` y `describe` son para esquemas grandes: `Areas.type` busca solo en `Areas`, más de 40 coincidencias se cuentan
en `more`, y si no encuentra nada da los nombres más cercanos en `didYouMean`.

```ts
import fs from 'fs'

const found = await gateway.schema.search('customer')
console.log(found.matches, found.didYouMean)
const { entities } = await gateway.schema.describe(['Orders', 'Customers'])
fs.writeFileSync('model.d.ts', await gateway.schema.typings())
```

## Los stages {#stages}

`gateway.stage` mueve los datos de un stage, con las acciones `stage.export` y `stage.import` del rol:

```ts
if (await gateway.stage.exists('default')) {
	const data = await gateway.stage.export('default')    // las filas de cada entidad (SchemaData)
	await gateway.stage.import('test', data)          // otro stage del esquema
}
```

Crear las tablas de un stage, sincronizarlo y los demás comandos de λORM son del
[cliente de administración](Admin.md#commands).

## El gateway {#gateway}

| Método | Qué responde |
| --- | --- |
| `general.version()` | `{ version }` del gateway |
| `general.health()` | `{ message, time, uptime }` |
| `general.ping()` | `{ message: 'pong', time? }`: el gateway responde, sin comprobar el esquema (en MCP, el `ping` propio de MCP) |
| `general.schemas()` | los esquemas del gateway y su estado (`{ path, status, since?, restarts?, error? }`), en una conexión a su raíz; REST y WebSocket |
| `whoami()` | la credencial: `{ name, permissions, schema, scripts }` |

```ts
const root = await connect('http://localhost:8080')
for (const s of await root.general.schemas()) console.log(s.path, s.status)
```
