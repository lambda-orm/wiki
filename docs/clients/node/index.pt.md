# Cliente Node.js {#node}

[`@lambdaorm/data-gateway-client-node`](https://www.npmjs.com/package/@lambdaorm/data-gateway-client-node) (0.10.0) é
o cliente Node.js do Data Gateway: uma API sobre todos os transportes, escolhido pelo esquema da string de conexão, com
as consultas, os repositórios e os tipos do modelo de λORM. A mesma consulta dá o mesmo resultado, e o mesmo erro o
mesmo código, qualquer que seja o transporte. Ocupa o lugar de `@lambdaorm/client` e da biblioteca `@lambdaorm/lib`,
que estão obsoletos: a aplicação não abre mais os bancos de dados, quem abre é o gateway.

## Instalar {#install}

```sh
npm install @lambdaorm/data-gateway-client-node
```

Precisa do Node 22 ou posterior, e funciona a partir de um módulo ES (`import`) e de CommonJS (`require`). Suas únicas
dependências são `@lambdaorm/base` (os tipos de λORM: `Queryable`, `QueryOptions`, `Metadata`…) e `3xpr`; um modelo do
domínio não precisa de mais nada. O código está em
[packages/client-node](https://github.com/lambda-orm/data-gateway/tree/main/packages/client-node) do repositório do
gateway, sob a licença MIT.

## Versões e compatibilidade {#versions}

O cliente funciona com o gateway em Rust (`flaviorita/data-gateway`, 9.0 ou posterior: 9.0 é sua primeira versão em
Rust). Algumas operações precisam de uma versão posterior; o que o gateway não tem responde um erro, nunca uma
diferença silenciosa.

| Recurso | Cliente | Gateway |
| --- | --- | --- |
| `execute`, `executeScript`, `plan`, os metadados, `schema.*`, `stage.*`, consultas nomeadas | 0.1.0 | 9.0 |
| Repositórios (`Repository`, `ReadRepository`, `WriteRepository`) | 0.3.0 | 9.0 |
| `general.ping()`, `general.schemas()`, `schema.typings()` | 0.5.0 | 9.0 |
| `stream()`, `streamBatches()` | 0.6.0 | 9.0 |
| O cliente de administração (`createAdmin`) | 0.7.0 | 9.0 |
| `user` e `password` (Basic) | 0.8.0 | 9.0 |
| Transações interativas, `traceparent`, `GatewayError.category`, `entity` e `action` | 0.8.0 | 9.6 |
| `whoami()`, `queries()`, `schema.typings()` sobre WebSocket e MCP | 0.8.0 | 9.6 |
| As funções de λORM tipadas para as lambdas (`count`, `desc`…), `normalize()` | 0.9.0 | 9.6 |
| O cliente de administração sobre o MCP de management (`{ transport: 'mcp' }`) | 0.10.0 | 9.6 |

O gateway em Rust serve REST (`http://`), WebSocket (`ws://`) e MCP Streamable HTTP (`mcp+http://`). O cliente também
fala `mcp+sse://` e `mcp+ws://`, os transportes do gateway sobre Node, que está arquivado. O que o gateway em Rust
(9.7.0) ainda não faz responde o status 501 (`NotImplementedError`): as assinaturas (`subscribe`), as consultas
enfileiradas (`executeQueued`), as aprovações (`approval`) e os arquivos (`files`). Veja
[Node e Rust](../../data-gateway/Rust.md#not-yet).

## Passo a passo {#step-by-step}

Estes passos usam o gateway de [Primeiros passos](../../data-gateway/GettingStarted.md) (Northwind: `docker compose up -d`
e os dados importados). Suas chaves são `reader-demo-key` (lê) e `backend-demo-key` (também escreve).

**1. O projeto.**

```sh
mkdir shop && cd shop
npm init -y && npm pkg set type=module
npm install @lambdaorm/data-gateway-client-node
npm install -D typescript tsx @types/node
```

**2. Onde está o gateway.** A string de conexão e a credencial ficam fora do código, no ambiente:

```sh
export DATA_GATEWAY_URL=http://localhost:8080/
export DATA_GATEWAY_API_KEY=reader-demo-key
```

**3. Uma conexão para a aplicação.** `src/gateway.ts` a abre na primeira vez que é necessária:

```ts
import { connect, DataGatewayClient } from '@lambdaorm/data-gateway-client-node'

let client: Promise<DataGatewayClient> | undefined

/** the connection of the application (DATA_GATEWAY_URL, DATA_GATEWAY_API_KEY): opened once, then shared */
export const gateway = (): Promise<DataGatewayClient> =>
	(client ??= connect().catch(error => { client = undefined; throw error }))

export const closeGateway = async (): Promise<void> => {
	if (client) await (await client).close()
}
```

**4. As consultas.** `src/products.ts`: uma consulta é o texto de uma expressão de λORM, com seus valores à parte, nos
seus dados:

```ts
import { GatewayError } from '@lambdaorm/data-gateway-client-node'
import { gateway } from './gateway.js'

export interface Product { name: string, price: number }

export const expensiveProducts = async (minPrice: number): Promise<Product[]> =>
	(await gateway()).execute<Product[]>(
		'Products.filter(p => p.price > minPrice).map(p => ({ name: p.name, price: p.price })).sort(p => desc(p.price)).page(1, 3)',
		{ minPrice })

/** false when the category already exists */
export const addCategory = async (name: string): Promise<boolean> => {
	try {
		await (await gateway()).execute('Categories.insert()', { name })
		return true
	} catch (error) {
		if (error instanceof GatewayError && error.code === 'unique') return false
		throw error
	}
}
```

**5. Executar.** `src/index.ts`:

```ts
import { GatewayError } from '@lambdaorm/data-gateway-client-node'
import { closeGateway } from './gateway.js'
import { addCategory, expensiveProducts } from './products.js'

try {
	console.log(await expensiveProducts(50))
	console.log(await addCategory('Beverages'))
} catch (error) {
	if (!(error instanceof GatewayError)) throw error
	console.error(`${error.code}: ${error.message}`)
} finally {
	await closeGateway()
}
```

```sh
npx tsx src/index.ts
```

```text
[
  { name: 'Côte de Blaye', price: 263.5 },
  { name: 'Thüringer Rostbratwurst', price: 123.79 },
  { name: 'Mishi Kobe Niku', price: 97 }
]
forbidden: "reader" may not write Categories (shop.reader, stage default)
```

A leitura funciona; a escrita é recusada antes de chegar ao banco de dados, com o código `forbidden`. Com a chave que
escreve (`DATA_GATEWAY_API_KEY=backend-demo-key npx tsx src/index.ts`), `addCategory('Beverages')` responde `false`: a
categoria existe, e o cliente dá o código `unique` seja qual for o banco de dados.

**6. Outro transporte.** Só muda a string de conexão:

```sh
DATA_GATEWAY_URL=ws://localhost:8083/ npx tsx src/index.ts          # WebSocket
DATA_GATEWAY_URL=mcp+http://localhost:8081/ npx tsx src/index.ts    # MCP
```

## O que exporta {#exports}

| Exportação | O que é |
| --- | --- |
| `connect(url?, options?)`, `DataGatewayClient` | a conexão a um esquema ([Conexão](Connection.md)) |
| `ConnectOptions`, `parseConnection`, `ConnectionTarget` | as opções de uma conexão, e como uma string de conexão é lida |
| `schema`, `stage`, `general`, `files` do cliente (`SchemaOperations`, `StageOperations`, `GeneralOperations`, `FileOperations`) | o esquema, os stages, o gateway e os arquivos ([Consultas](Queries.md), [Streams e arquivos](Streams.md)) |
| `Transaction` | uma transação interativa ([Transações](Transactions.md)) |
| `Repository`, `ReadRepository`, `WriteRepository`, `RepositoryOptions` | os repositórios ([Repositórios](Repositories.md)) |
| `count`, `sum`, `avg`, `desc`, `upper`, `year`… | as funções de λORM, tipadas, para as lambdas de uma consulta |
| `queryText`, `lambdaText`, `cleanLambda`, `Query` | o texto de uma consulta escrita como função |
| `createAdmin`, `AdminClient`, `apiKey`, `basic`, `bearer` e seus tipos | o cliente de administração ([Administração](Admin.md)) |
| `GatewayError`, `GatewayErrorCode`, `errorCode` | os erros ([Erros](Errors.md)) |
| `isApprovalPending`, `ApprovalPending` | uma escrita que espera por uma pessoa ([Consultas](Queries.md#approvals)) |
| `Queryable`, `OneToMany`, `ManyToOne`, `OneToOne`, `QueryOptions`, `ScriptOptions`, `QueryPlan`, `Metadata`, `MetadataModel`, `MetadataParameter`, `MetadataConstraint` | de `@lambdaorm/base`: os tipos de um modelo e das opções e metadados de uma consulta |

## Esta seção {#map}

| Página | |
| --- | --- |
| [Conexão](Connection.md) | a string de conexão, os transportes e como escolher um, a credencial (API key, token, Basic), as opções, o trace, o fechamento |
| [Consultas](Queries.md) | `execute` e seus dados, os resultados, as opções de uma consulta, uma consulta como função, plano e metadados, consultas nomeadas, scripts, o esquema e os stages |
| [Streams e arquivos](Streams.md) | leituras em streaming, os arquivos do gateway, as notificações e assinaturas |
| [Repositórios e consultas tipadas](Repositories.md) | `dgw build`, o modelo e os repositórios gerados, `query()`, as funções de λORM |
| [Transações](Transactions.md) | transações interativas, suas opções e erros, os scripts como alternativa |
| [Administração](Admin.md) | o cliente de administração: sessões, workspaces, o `lambdaORM.yaml`, os comandos como jobs, o código, sobre REST ou MCP |
| [Erros](Errors.md) | `GatewayError`, seus códigos e o que fazer com cada um |
| [Labs](Labs.md) | os labs de Node, um por um |

A página geral dos [clientes](../index.md) compara os clientes lado a lado; [dgw](../cli/index.md) é a linha de
comando.
