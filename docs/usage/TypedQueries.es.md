# Consultas tipadas {#typed-queries}

Una consulta es un texto de λORM, pero no hace falta escribirla como texto. A través de una Data Gateway hay dos formas
de que el compilador compruebe las consultas de una aplicación:

- las **consultas tipadas de un repositorio**: construidas con el modelo o el metamodelo de una entidad, que
  [`dgw build`](../clients/cli/index.md) escribe para cada lenguaje;
- las **consultas con nombre** de un proyecto del schema: la gateway las ejecuta por su nombre, y `dgw build` escribe,
  para Node.js, el tipo de su resultado y una función tipada para cada una.

## Consultas tipadas de un repositorio {#typed-queries-of-a-repository}

En Node.js, las lambdas del `query()` de un repositorio están tipadas por el modelo de `dgw build` (`QryCountry`,
`QryState`): el compilador comprueba cada propiedad. Una lambda se envía como su texto, así que los nombres que no son de
la entidad (`letter`, `minimum`) son variables de λORM: sus valores van en los datos de `execute`, nunca en el texto.

```typescript
import { connect, count, desc } from '@lambdaorm/data-gateway-client-node'
import { CountryRepository } from './countries/domain/repositoryCountry'
import { StateRepository } from './countries/domain/repositoryState'

declare const letter: string
declare const minimum: number

const client = await connect('http://localhost:9291/lab', { apiKey: process.env.LAB_API_KEY })
const countries = new CountryRepository(client)
const states = new StateRepository(client)

const byLetter = countries.query()
	.filter(p => p.name.startsWith(letter))
	.map(p => ({ country: p.name, code: p.iso3 }))
	.sort(p => p.country)
console.log(byLetter.normalize())            // its text of λORM, as the gateway receives it
const rows: { country: string, code: string }[] = await byLetter.execute({ letter: 'A' })

const totals = await states.query()
	.having(p => count(p.id) > minimum)
	.map(p => ({ country: p.country.name, states: count(p.id) }))
	.sort(p => desc(p.states))
	.execute({ minimum: 30 })
```

En Java, `dgw build -l java` escribe el metamodelo de cada entidad junto a su clase (`QProduct.java`), y
`repository.query(QProduct::new)` construye la consulta con él. Cada valor que encuentra va a los datos como variable:

```java
var expensive = products.query(QProduct::new)
	.filter(p -> p.price.gt(minPrice).and(p.category().name.eq("Beverages")))
	.include(p -> p.category())
	.sort(p -> Many.of(p.category().name, p.price.desc()))
	.page(1, 20)
	.list();
// Products.filter(p => p.price > _v1 && p.category.name == _v2).include(p => p.category)…
```

Los demás clientes tienen lo mismo, con el metamodelo que `dgw build` escribe para ellos:
`products.Query(p => new QProduct(p))` en [C#](../clients/csharp/index.md), `gateway.Typed(repository, domain.NewQProduct)`
en [Go](../clients/go/index.md), el metamodelo con los operadores del lenguaje en [Python](../clients/python/index.md), y el módulo
`typed` en [Rust](../clients/rust/index.md). Las expresiones son solo las de λORM: comparaciones, `and`, `or`, `not`, `in`,
`between`, las funciones de textos, números y fechas, y los agregados. Los metamodelos necesitan la gateway 9.6 o
posterior.

## Consultas con nombre {#named-queries}

Una consulta puede ser un elemento de un [proyecto](../schema/SchemaDefinition-Application.md#queries) del schema, con
un nombre. Un cliente (o un agente de IA) usa entonces una consulta preparada en lugar de escribir la suya, y nunca ve
su texto:

```yaml
# projects/iot.yaml
name: Iot
content:
  - name: deviceWithType
    type: query
    description: a device with its type and category
    signature: Iot.deviceWithType(code:string)
    body: 'Devices.filter(p => p.code == code).include(p => p.deviceType.include(t => t.category))'
```

Se comprueban al cargar el schema: el nombre tiene que ser un identificador, único en la aplicación, y la consulta tiene
que compilar. La `signature` da el [nombre](../schema/SchemaDefinition-Application.md#names) con que se la llama
(`Iot.deviceWithType`) y sus parámetros, que tienen que ser los de la consulta y les dan sus tipos. Sin namespace, o sin
signature, la consulta es global: `deviceWithType`.

La gateway las sirve por su nombre ([consultas con nombre](../data-gateway/Rest.md#named-queries)):

```sh
dgw queries                                  # the ones the credential can use, with their parameters and model
dgw query Iot.deviceWithType -v code=d1
curl -s -X POST http://localhost:9291/lab/queries/Iot.deviceWithType -H "Content-Type: application/json" \
  -H "X-Api-Key: $LAB_API_KEY" -d '{ "data": { "code": "d1" } }'
```

En los clientes, `queries()` y `query(name, data, options)`.

### Sus tipos en Node.js {#their-types-in-nodejs}

`dgw build` (el lenguaje `node`) escribe `queries.ts` junto a `model.ts`: el tipo del resultado de cada consulta y una
clase por namespace cuyos métodos las ejecutan sobre la conexión a la gateway. El archivo se reescribe en cada build;
con `--view`, los tipos son los que ve la [vista](../schema/Views.md) (o su [rol](../schema/Roles.md)).

```ts
/** a device with its type and category */
export interface IotDeviceWithType {
  code: string
  brand: string | null          // not required: it may have no value
  status: Status                // the enum of model.ts
  deviceType: {                 // an include of one row: it may be missing
    code: string
    category: { code: string; name: string } | null
  } | null
}
export interface IotDeviceWithTypeParams { code?: string }
/** The queries of the namespace Iot, with the type of their result */
export class IotQueries {
  constructor (client: DataGatewayClient, options?: QueryOptions)
  deviceWithType (params?: IotDeviceWithTypeParams): Promise<IotDeviceWithType[]>   // client.query("Iot.deviceWithType", …)
}
```

```ts
import { connect } from '@lambdaorm/data-gateway-client-node'
import { IotQueries } from './domain/queries'

const client = await connect('http://localhost:9291/lab', { apiKey: process.env.LAB_API_KEY })
const queries = new IotQueries(client, { stage: 'default' })
const devices = await queries.deviceWithType({ code: 'd1' })   // IotDeviceWithType[]
```

Hay una clase por namespace (`IotQueries`); las consultas globales están en `Queries`, y sus tipos no tienen prefijo
(`DeviceWithType`). Cómo se construyen los tipos:

- Una propiedad `required` o parte de la clave primaria nunca es `null`; cualquier otro campo, también los calculados,
  puede ser `null`.
- Una propiedad con una enumeración del dominio tiene el tipo enum de `model.ts`.
- Un include de una fila puede ser `null`; un include de una lista es un array, nunca `null`.
- `json` es `any` y `vector` es `number[]`.

## De dónde salen los tipos {#where-the-types-come-from}

Los tipos salen del modelo de una consulta: por cada campo su `name` y su `type`, si siempre tiene valor (`required`),
su `enum`, y los campos de los includes en `children` (el tipo de una lista termina en `[]`). Cada cliente lo da con
`model(query)` y sus parámetros con `parameters(query)`, y `dgw model` y `dgw parameters` los imprimen. Ver
[Metadatos de consultas](../queries/Metadata.md).

## Labs {#labs}

`06-typed-query` de cada cliente: las consultas de un repositorio escritas con el modelo o el metamodelo, comprobadas
por el compilador, con includes con sus propias cláusulas, agregados con having, y borrados. Por ejemplo
[node/06-typed-query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/06-typed-query),
[java/06-typed-query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/06-typed-query) y
[python/06-typed-query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python/06-typed-query).
