# Erros {#errors}

Toda operação que falha lança um `GatewayError`. Seu `code` é o mesmo em todos os transportes e em todos os clientes
do gateway: um programa decide por ele, não pela mensagem nem pelo banco de dados.

```ts
import { GatewayError } from '@lambdaorm/data-gateway-client-node'

try {
	await gateway.execute('Categories.insert()', { name: 'Beverages' })
} catch (error) {
	if (error instanceof GatewayError && error.code === 'unique') {
		// já existe
	} else throw error
}
```

## GatewayError {#gateway-error}

| Campo | |
| --- | --- |
| `code` | o código: a tabela abaixo (`GatewayErrorCode`) |
| `message` | o que aconteceu, em palavras |
| `errorName` | o nome que o gateway deu ao erro: `ValidationError`, `ForbiddenError`, `NotFoundError`, `TooManyRowsError`, `NotImplementedError`… |
| `status` | o status HTTP com que o gateway respondeu (também em WebSocket e MCP) |
| `dbCode` | para um erro do banco de dados, seu código (`23505` do PostgreSQL, `ER_DUP_ENTRY` do MySQL…) |
| `category` | para um erro do banco de dados, de que tipo é, o mesmo em todos os dialetos: `unique`, `foreign_key`, `not_null`, `check`, `lock_timeout`, `deadlock`, `serialization`, `query_timeout` (gateway ≥ 9.6) |
| `entity`, `action` | a entidade da sentença que falhou e o que ela fazia: `insert`, `update`, `delete`, `select` |
| `suggestions` | para um nome da consulta que não existe, os mais próximos: `[{ name: 'nme', didYouMean: ['name'] }]` |
| `details` | o que o gateway acrescenta a alguns erros: a versão e o texto de um arquivo que mudou, os problemas de um esquema, o `maxRows` de uma leitura |
| `transport` | o transporte por onde chegou: `http`, `ws`, `mcp+http`… |
| `operation` | a operação que falhou: `execute`, `stream`, `transactionBegin`, `push`… |

## Os códigos {#codes}

| `code` | Status | Quando | O que fazer |
| --- | --- | --- | --- |
| `invalid` | 400, 415, 422, 428 | a consulta, o modelo ou um valor está errado (`SchemaError`, `SintaxisError`, `ValidationError`, `TooManyRowsError`, um `throw { status: 422 }` de um script) | corrigir a requisição; `suggestions` tem os nomes mais próximos; não repetir |
| `unauthorized` | 401 | sem credencial, ou uma errada ou expirada | renovar o token (uma função `token` faz isso na próxima requisição) ou verificar a chave |
| `forbidden` | 403 | falta ao papel da credencial a permissão, ou o recurso está desligado (`scripts.enabled`, `transactions.enabled`, `mcp.adminWrites`) | outra credencial ou papel; não repetir |
| `not_found` | 404 | um nome que o esquema não tem, uma transação que não existe, um `throw { status: 404 }` | não repetir |
| `unique` | 409 | uma chave única do banco de dados | a linha existe: lê-la, ou atualizar em vez disso |
| `foreign_key` | 409 | uma chave estrangeira: um pai que não existe, ou filhos que restam | escrever primeiro o pai, ou os filhos depois |
| `conflict` | 409, 412 | qualquer outro conflito: uma versão do `lambdaORM.yaml` que mudou (412), um comando já em curso, outra instrução na mesma transação | ler de novo e repetir |
| `timeout` | 408, 504 | a operação levou mais que o `timeout` da conexão, ou o do gateway | repetir uma leitura; uma escrita pode ter sido feita |
| `too_large` | 413 | a requisição ou a resposta é maior do que o gateway aceita | pedir uma página, ou ler [em streaming](Streams.md) |
| `rate_limited` | 429 | requisições demais, ou transações abertas demais | esperar e repetir |
| `unavailable` | 503 | o esquema não está pronto (está iniciando ou recarregando) | esperar e repetir |
| `internal` | 500, 501, qualquer outro | uma falha do gateway; 501 (`NotImplementedError`) é um recurso ainda não disponível | não repetir um 501 |
| `truncated` | | MCP: a lista foi cortada em `mcp.maxRows` (veja `onTruncated`) | pedir uma página, ou usar REST |
| `unsupported` | | a operação não está nesse transporte (`stream`, `files` e `schemas` no MCP, `on` fora de WebSocket, `request` do cliente de administração sobre MCP) | usar outro transporte |
| `transport` | | a conexão falhou: recusada, fechada, cortada no meio de um stream | conectar de novo e repetir |

`errorCode(status, dbCode?, category?)` dá o código de um status, como o cliente faz.

**Uma falha do banco de dados.** Um `409` é `unique` ou `foreign_key` pela sua `category` (ou, sem ela, pelo código do
banco de dados: `23505`, `ER_DUP_ENTRY`, `1062`, `ORA-00001`, `2627`, `2601`, `11000`…), e senão `conflict`. O mesmo
`unique` qualquer que seja o banco de dados:

```ts
try {
	await gateway.execute('Orders.delete()', { id: 10248 })
} catch (error) {
	if (error instanceof GatewayError && error.code === 'foreign_key') console.log(`${error.entity} ${error.action}: it has details`)
	else throw error
}
```

**Um papel que não pode.** O que o papel não lê ou não escreve é recusado antes de chegar ao banco de dados, com o que
falta: `forbidden: "reader" may not write Categories (shop.reader, stage default)`.

## Repetições {#retries}

O cliente não repete por conta própria: uma escrita repetida às cegas pode ser feita duas vezes. Uma regra:

- **Repetir** `transport`, `unavailable`, `rate_limited` e um `timeout` de uma leitura, com uma espera que cresce.
- **Não repetir** `invalid`, `unauthorized`, `forbidden`, `not_found`, `unique`, `foreign_key`, `truncated`,
  `unsupported`, nem um 501.
- **Uma escrita que deu timeout** pode ter sido feita: repeti-la só quando for idempotente (um `update` ou `merge` por
  chave, um `upsert`), ou verificar antes.
- Em uma [transação interativa](Transactions.md), um `conflict` do banco de dados (`deadlock`, `serialization` em
  `category`) significa que se repete a transação inteira, não a instrução.

```ts
const RETRY = new Set(['transport', 'unavailable', 'rate_limited'])

export const withRetry = async <T>(work: () => Promise<T>, attempts = 3): Promise<T> => {
	for (let attempt = 1; ; attempt++) {
		try {
			return await work()
		} catch (error) {
			if (!(error instanceof GatewayError) || !RETRY.has(error.code) || attempt >= attempts) throw error
			await new Promise(resolve => setTimeout(resolve, 200 * 2 ** attempt))
		}
	}
}

const rows = await withRetry(() => gateway.execute('Products.filter(p => p.price > 50)'))
```

Os códigos são os de [todos os clientes](../index.md#errors) e da [suíte de conformidade](../index.md#conformance).
