# Consultas tipadas {#typed-queries}

Se declaran las consultas de una aplicación en un proyecto del esquema, con un nombre, y λORM le da a cada una el tipo
TypeScript de su resultado y una función tipada que la ejecuta. Conviene usarlas cuando el código debe saber en tiempo de
compilación qué devuelve una consulta, incluidos los includes y los enums.

## Declarar las consultas {#declaring-the-queries}

Una consulta es un elemento de un [proyecto](../schema/SchemaDefinition-Application.md#queries) (hasta λORM 6 estaban en
`application.queries`):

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

Se validan al cargar el esquema: el nombre debe ser un identificador, una sola vez en la aplicación, y la consulta debe
compilar. Un error nombra la consulta: `Invalid queries: Iot.deviceWithType: …`. La `signature` da el
[nombre](../schema/SchemaDefinition-Application.md#names) con el que se llama (`Iot.deviceWithType`) y sus parámetros,
que deben ser los de la consulta y toman sus tipos. Sin namespace, o sin signature, la consulta es global:
`deviceWithType`. Antes de @lambdaorm/lib 7.0.0 era siempre `<project>.<name>`.

`orm.executeQuery('Iot.deviceWithType', { code: 'd1' })` ejecuta una consulta por su nombre.

## Generar los tipos {#generating-the-types}

[`lambdaorm build`](../cli/Commands/Build.md) escribe `queries.ts` en la ruta del dominio (por defecto `src/domain`),
junto a `model.ts`. λORM gestiona el archivo y lo reescribe en cada build; con `--view`, los tipos son los que ve la
[vista](../schema/Views.md) (o su [rol](../schema/Roles.md)).

```ts
/** a device with its type and category */
export interface IotDeviceWithType {
  code: string
  brand: string | null          // sin required: puede no tener valor
  status: Status                // el enum de model.ts
  deviceType: {                 // un include de una fila: puede faltar
    code: string
    category: { code: string; name: string } | null
  } | null
}
export interface IotDeviceWithTypeParams { code?: string }
/** The queries of the namespace Iot, with the type of their result */
export class IotQueries {
  constructor (orm?: IOrm, options?: QueryOptions)
  deviceWithType (params?: IotDeviceWithTypeParams): Promise<IotDeviceWithType[]>   // orm.executeQuery("Iot.deviceWithType", …)
}
```

Uso:

```ts
import { orm } from '@lambdaorm/lib'
import { IotQueries } from './domain/queries'

await orm.init()
const queries = new IotQueries(orm, { stage: 'default' })
const devices = await queries.deviceWithType({ code: 'd1' })   // IotDeviceWithType[]
```

Hay una clase por namespace (`IotQueries`); las consultas globales están en `Queries`, y sus tipos no tienen prefijo
(`DeviceWithType`). Un [script](Script.md#a-script-with-a-name-in-a-project) de un proyecto tiene un método en la clase
de su namespace, con sus parámetros y el tipo de su resultado (`any` cuando su signature no lo da).

Cómo se construyen los tipos:

- Una propiedad `required` o que forma parte de la clave primaria nunca es `null`; cualquier otro campo, incluidos los
  calculados, puede ser `null`.
- Una propiedad con un enum del dominio tiene el tipo del enum de `model.ts`.
- Un include de una fila puede ser `null`; un include de una lista es un arreglo, nunca `null`.
- `json` es `any` y `vector` es `number[]`.

## Con el cliente de Node.js {#with-the-nodejs-client}

`lambdaorm build` escribe `queries.ts` solo para la librería: `-l client-node`, que lo escribía para `@lambdaorm/client`,
se eliminó en @lambdaorm/cli 3.0.0. Con un [Data Gateway](../data-gateway/index.md), el
[cliente de Node](../data-gateway/ClientNode.md) da el modelo del resultado de una consulta con `model(query)`, compilada
por el gateway con la vista de quien llama, y `execute<T>(query, data)` da el resultado con el tipo que se declara.

## De dónde vienen los tipos {#where-the-types-come-from}

Los tipos vienen de `orm.model(query)` (también [`lambdaorm model`](../cli/Commands/Model.md)), que describe el
resultado de una consulta: de cada campo su `name` y su `type`, si siempre tiene valor (`required`), su `enum`, y los
campos de los includes en `children` (el tipo de una lista termina en `[]`). Los parámetros vienen de
`orm.parameters(query)`. Ver [Metadatos de consultas](../queries/Metadata.md).
