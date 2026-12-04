# Consultas tipadas {#typed-queries}

Declare as consultas de uma aplicação em um projeto do esquema, com um nome, e o λORM dá a cada uma o tipo TypeScript
do seu resultado e uma função tipada que a executa. Use-as quando o código precisa saber em tempo de compilação o que
uma consulta retorna, incluindo os includes e os enums.

## Declarar as consultas {#declaring-the-queries}

Uma consulta é um elemento de um [projeto](../schema/SchemaDefinition-Application.md#queries) (até o λORM 6 elas ficavam
em `application.queries`):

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

Elas são validadas quando o esquema é carregado: o nome deve ser um identificador, uma única vez na aplicação, e a
consulta deve compilar. Um erro nomeia a consulta: `Invalid queries: Iot.deviceWithType: …`. A `signature` dá o
[nome](../schema/SchemaDefinition-Application.md#names) pelo qual ela é chamada (`Iot.deviceWithType`) e os seus
parâmetros, que devem ser os da consulta e recebem os seus tipos. Sem namespace, ou sem signature, a consulta é global:
`deviceWithType`. Antes do @lambdaorm/lib 7.0.0 era sempre `<project>.<name>`.

`orm.executeQuery('Iot.deviceWithType', { code: 'd1' })` executa uma consulta pelo seu nome.

## Gerar os tipos {#generating-the-types}

[`lambdaorm build`](../cli/Commands/Build.md) escreve `queries.ts` no caminho do domínio (por padrão `src/domain`), ao
lado de `model.ts`. O λORM gerencia o arquivo e o reescreve a cada build; com `--view`, os tipos são os que a
[view](../schema/Views.md) (ou seu [papel](../schema/Roles.md)) vê.

```ts
/** a device with its type and category */
export interface IotDeviceWithType {
  code: string
  brand: string | null          // sem required: pode não ter valor
  status: Status                // o enum de model.ts
  deviceType: {                 // um include de uma linha: pode faltar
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

Há uma classe por namespace (`IotQueries`); as consultas globais ficam em `Queries`, e os seus tipos não têm prefixo
(`DeviceWithType`). Um [script](Script.md#a-script-with-a-name-in-a-project) de um projeto tem um método na classe do
seu namespace, com os seus parâmetros e o tipo do seu resultado (`any` quando a sua signature não o dá).

Como os tipos são construídos:

- Uma propriedade `required` ou que faz parte da chave primária nunca é `null`; qualquer outro campo, incluindo os
  calculados, pode ser `null`.
- Uma propriedade com um enum do domínio tem o tipo do enum de `model.ts`.
- Um include de uma linha pode ser `null`; um include de uma lista é um array, nunca `null`.
- `json` é `any` e `vector` é `number[]`.

## Com o cliente Node.js {#with-the-nodejs-client}

`lambdaorm build` escreve `queries.ts` só para a biblioteca: `-l client-node`, que o escrevia para `@lambdaorm/client`,
foi removido no @lambdaorm/cli 3.0.0. Com um [Data Gateway](../data-gateway/index.md), o
[cliente Node](../data-gateway/ClientNode.md) dá o modelo do resultado de uma consulta com `model(query)`, compilada pelo
gateway com a view de quem chama, e `execute<T>(query, data)` dá o resultado com o tipo que você declara.

## De onde vêm os tipos {#where-the-types-come-from}

Os tipos vêm de `orm.model(query)` (também [`lambdaorm model`](../cli/Commands/Model.md)), que descreve o resultado de
uma consulta: de cada campo seu `name` e seu `type`, se sempre tem valor (`required`), seu `enum`, e os campos dos
includes em `children` (o tipo de uma lista termina em `[]`). Os parâmetros vêm de `orm.parameters(query)`. Veja
[Metadados de consultas](../queries/Metadata.md).
