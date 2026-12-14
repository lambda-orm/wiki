# Consultas tipadas {#typed-queries}

Uma consulta é um texto do λORM, mas não precisa ser escrita como texto. Por meio de um Data Gateway há duas formas de
o compilador verificar as consultas de uma aplicação:

- as **consultas tipadas de um repositório**: construídas com o modelo ou o metamodelo de uma entidade, que o
  [`dgw build`](../clients/cli/index.md) escreve para cada linguagem;
- as **consultas com nome** de um projeto do schema: o gateway as executa pelo nome, e o `dgw build` escreve, para
  Node.js, o tipo do seu resultado e uma função tipada para cada uma.

## Consultas tipadas de um repositório {#typed-queries-of-a-repository}

Em Node.js, as lambdas do `query()` de um repositório são tipadas pelo modelo do `dgw build` (`QryCountry`,
`QryState`): o compilador verifica cada propriedade. Uma lambda é enviada como seu texto, então os nomes que não são da
entidade (`letter`, `minimum`) são variáveis do λORM: seus valores vão nos dados do `execute`, nunca no texto.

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

Em Java, o `dgw build -l java` escreve o metamodelo de cada entidade ao lado da sua classe (`QProduct.java`), e
`repository.query(QProduct::new)` constrói a consulta com ele. Cada valor que encontra vai para os dados como variável:

```java
var expensive = products.query(QProduct::new)
	.filter(p -> p.price.gt(minPrice).and(p.category().name.eq("Beverages")))
	.include(p -> p.category())
	.sort(p -> Many.of(p.category().name, p.price.desc()))
	.page(1, 20)
	.list();
// Products.filter(p => p.price > _v1 && p.category.name == _v2).include(p => p.category)…
```

Os outros clientes têm o mesmo, com o metamodelo que o `dgw build` escreve para eles:
`products.Query(p => new QProduct(p))` em [C#](../clients/csharp/index.md), `gateway.Typed(repository, domain.NewQProduct)`
em [Go](../clients/go/index.md), o metamodelo com os operadores da linguagem em [Python](../clients/python/index.md), e o módulo
`typed` em [Rust](../clients/rust/index.md). As expressões são só as do λORM: comparações, `and`, `or`, `not`, `in`,
`between`, as funções de textos, números e datas, e os agregados. Os metamodelos precisam do gateway 9.6 ou posterior.

## Consultas com nome {#named-queries}

Uma consulta pode ser um elemento de um [projeto](../schema/SchemaDefinition-Application.md#queries) do schema, com um
nome. Um cliente (ou um agente de IA) usa então uma consulta preparada em vez de escrever a sua, e nunca vê seu texto:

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

Elas são verificadas quando o schema carrega: o nome precisa ser um identificador, único na aplicação, e a consulta
precisa compilar. A `signature` dá o [nome](../schema/SchemaDefinition-Application.md#names) pelo qual ela é chamada
(`Iot.deviceWithType`) e seus parâmetros, que precisam ser os da consulta e recebem seus tipos. Sem namespace, ou sem
signature, a consulta é global: `deviceWithType`.

O gateway as serve pelo nome ([consultas com nome](../data-gateway/Rest.md#named-queries)):

```sh
dgw queries                                  # the ones the credential can use, with their parameters and model
dgw query Iot.deviceWithType -v code=d1
curl -s -X POST http://localhost:9291/lab/queries/Iot.deviceWithType -H "Content-Type: application/json" \
  -H "X-Api-Key: $LAB_API_KEY" -d '{ "data": { "code": "d1" } }'
```

Nos clientes, `queries()` e `query(name, data, options)`.

### Seus tipos em Node.js {#their-types-in-nodejs}

O `dgw build` (a linguagem `node`) escreve `queries.ts` ao lado de `model.ts`: o tipo do resultado de cada consulta e
uma classe por namespace cujos métodos as executam sobre a conexão com o gateway. O arquivo é reescrito a cada build;
com `--view`, os tipos são os que a [view](../schema/Views.md) (ou seu [papel](../schema/Roles.md)) vê.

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

Há uma classe por namespace (`IotQueries`); as consultas globais estão em `Queries`, e seus tipos não têm prefixo
(`DeviceWithType`). Como os tipos são construídos:

- Uma propriedade `required` ou parte da chave primária nunca é `null`; qualquer outro campo, inclusive os calculados,
  pode ser `null`.
- Uma propriedade com uma enumeração do domínio tem o tipo enum de `model.ts`.
- Um include de uma linha pode ser `null`; um include de uma lista é um array, nunca `null`.
- `json` é `any` e `vector` é `number[]`.

## De onde vêm os tipos {#where-the-types-come-from}

Os tipos vêm do modelo de uma consulta: para cada campo seu `name` e seu `type`, se sempre tem valor (`required`), seu
`enum`, e os campos dos includes em `children` (o tipo de uma lista termina em `[]`). Cada cliente o dá com
`model(query)` e seus parâmetros com `parameters(query)`, e `dgw model` e `dgw parameters` os imprimem. Veja
[Metadados de consultas](../queries/Metadata.md).

## Labs {#labs}

`06-typed-query` de cada cliente: as consultas de um repositório escritas com o modelo ou o metamodelo, verificadas pelo
compilador, com includes com suas próprias cláusulas, agregados com having, e exclusões. Por exemplo
[node/06-typed-query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/06-typed-query),
[java/06-typed-query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/06-typed-query) e
[python/06-typed-query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python/06-typed-query).
