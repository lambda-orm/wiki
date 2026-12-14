# Erros {#errors}

Toda operação que falha lança um `GatewayError`, em qualquer transporte. Decida pelo seu `code`, um `ErrorCode`: é o
mesmo em REST, WebSocket e MCP, e em todos os clientes do Data Gateway ([os códigos](../index.md#errors)). Uma string
de conexão errada lança `ValueError` no lugar.

```python
from lambdaorm_gateway import ErrorCode, GatewayError

try:
    gw.execute("Categories.insert()", {"name": "Beverages"})
except GatewayError as error:
    if error.code is ErrorCode.UNIQUE:
        print(f"already exists ({error.category} on {error.entity}, database code {error.db_code})")
    elif error.code is ErrorCode.FORBIDDEN:
        print("not allowed:", error.message)
    else:
        print(error)   # "invalid (SchemaError): …": the code, the name and the message
```

## GatewayError {#exception}

| Atributo | |
| --- | --- |
| `code` | o `ErrorCode`, o mesmo em todo transporte; seu `value` é o código como texto (`"not_found"`) |
| `message` | o que o gateway disse |
| `name` | o nome que o gateway deu ao erro: `SchemaError`, `ValidationError`, `ForbiddenError`, `NotFoundError`… |
| `status` | o status HTTP que o gateway respondeu (também em WebSocket e MCP); 0 quando não há |
| `db_code` | o código do banco de dados para um erro do banco (Postgres `23505`, MySQL `ER_DUP_ENTRY`…) |
| `category` | que tipo de falha do banco de dados é, a mesma para todo dialeto (gateway ≥ 9.6): `unique`, `foreign_key`, `not_null`, `check`, `lock_timeout`, `deadlock`, `serialization`, `query_timeout` |
| `entity`, `action` | a entidade e a ação (`insert`, `update`, `delete`, `select`) da sentença que falhou |
| `suggestions` | para nomes da consulta que não existem: `Suggestion(name, did_you_mean)`, com os mais próximos do schema |
| `details` | o que o gateway acrescenta a alguns erros (a porta de management, uma ferramenta de MCP), como os enviou |
| `transport` | o transporte pelo qual a operação foi (`http`, `ws`, `mcp+http`…) |
| `operation` | a operação da API que falhou: `execute`, `entities`, … |

`is_code(error, code)` diz se qualquer exceção é um `GatewayError` com esse código; `code_of(status, db_code)` é a
regra de um status para um código.

## Os códigos {#codes}

| `ErrorCode` | `value` | Quando |
| --- | --- | --- |
| `INVALID` | `invalid` | 400, 415, 422 ou 428: a consulta, o modelo ou um valor está errado (`SchemaError`, `SintaxisError`, `ValidationError`…); um stream de uma escrita; uma sentença numa transação que terminou |
| `UNAUTHORIZED` | `unauthorized` | 401: sem credencial, ou uma errada |
| `FORBIDDEN` | `forbidden` | 403: falta a permissão à credencial; transações interativas desabilitadas; uma ferramenta de management que escreve sem `mcp.adminWrites` |
| `NOT_FOUND` | `not_found` | 404: um nome que o schema não tem, uma transação que não existe, ou um `throw { status: 404 }` de um script |
| `UNIQUE` | `unique` | 409: uma chave única |
| `FOREIGN_KEY` | `foreign_key` | 409: uma chave estrangeira |
| `CONFLICT` | `conflict` | qualquer outro 409, e o 412 de management: uma transação ocupada, um comando enquanto outro roda, um `lambdaORM.yaml` escrito nesse meio-tempo |
| `TIMEOUT` | `timeout` | 408 ou 504, ou a operação demorou mais que o `timeout` da conexão |
| `TOO_LARGE` | `too_large` | 413 |
| `RATE_LIMITED` | `rate_limited` | 429: requisições demais, ou transações abertas demais |
| `UNAVAILABLE` | `unavailable` | 503: o schema não está pronto (está carregando, ou falhou) |
| `INTERNAL` | `internal` | qualquer outro status (500, 501 do que [ainda não está disponível](Streams.md#not-yet)) |
| `TRUNCATED` | `truncated` | MCP: a lista foi cortada em `mcp.maxRows` (veja [`truncated_rows`](Connection.md#options)) |
| `UNSUPPORTED` | `unsupported` | a operação não existe nesse transporte (um stream no MCP, `on` e `subscribe` fora do WebSocket, `general.schemas()` e `files` no MCP, `do` de um cliente de administração sobre MCP), ou uma rota de management que o gateway ainda não tem (501) |
| `TRANSPORT` | `transport` | a conexão falhou: recusada, fechada, um handshake rejeitado, um stream cortado antes do fim |

`UNIQUE` e `FOREIGN_KEY` saem da `category` que o gateway dá; sem ela, dos códigos dos bancos de dados. A mensagem de
`UNSUPPORTED` diz onde está a operação (`use a ws(s):// connection`).

## Timeout {#timeout}

Quando o `timeout` da conexão se esgota (30 s por padrão), o cliente lança o código `TIMEOUT`
(`"execute took longer than 30s"`). O cliente é síncrono: para parar de esperar antes, dê um `timeout=` menor a
`connect`, ou rode a chamada numa thread e deixe-a.

## Um nome que não existe {#suggestions}

Uma consulta com uma entidade ou uma propriedade que o schema não tem falha com `INVALID` ou `NOT_FOUND`, e
`suggestions` dá os nomes mais próximos:

```python
except GatewayError as error:
    for s in error.suggestions:
        print(f"{s.name}? did you mean {', '.join(s.did_you_mean)}")
```

## Repetições {#retries}

O cliente não repete: uma repetição é uma decisão do programa, porque uma escrita que falhou pode ter sido feita.

| Código | Repetir? |
| --- | --- |
| `UNAVAILABLE`, `RATE_LIMITED`, `TRANSPORT` | sim, com uma espera que cresce: o gateway ou a rede vão voltar |
| `TIMEOUT` | uma leitura, sim; uma escrita, só se for idempotente (um `upsert`, um `merge`), ou depois de ler se foi feita |
| `CONFLICT` com `category` `deadlock`, `serialization` ou `lock_timeout` | sim, a transação ou o script inteiro de novo |
| `INVALID`, `UNAUTHORIZED`, `FORBIDDEN`, `NOT_FOUND`, `UNIQUE`, `FOREIGN_KEY`, `TOO_LARGE`, `TRUNCATED`, `UNSUPPORTED` | não: a mesma requisição falha de novo |

```python
import time

RETRY = {ErrorCode.UNAVAILABLE, ErrorCode.RATE_LIMITED, ErrorCode.TRANSPORT}

def with_retry(call, attempts=4):
    for i in range(1, attempts + 1):
        try:
            return call()
        except GatewayError as error:
            if i == attempts or error.code not in RETRY:
                raise
            time.sleep(0.2 * 2 ** i)

products = with_retry(lambda: gw.execute("Products.sort(p => p.name)"))
```

Com [tenacity](https://tenacity.readthedocs.io) a mesma regra é um `retry_if_exception` sobre o `code`.

## Erros do cliente de administração {#admin}

`AdminClient` lança o mesmo `GatewayError`. `command` transforma um job que falhou em um, com o status e a mensagem do
job, o nome do comando como `operation` e o job em `details`. Um `write_schema` de um arquivo que mudou é `CONFLICT`
(412), com a versão e o texto que há agora em `details`; uma prévia vencida é `CONFLICT` (409): peça-a de novo.

```python
from lambdaorm_gateway import ErrorCode, GatewayError

try:
    admin.write_schema("lab", text, version)
except GatewayError as error:
    if error.code is ErrorCode.CONFLICT and error.details:
        current = error.details   # the version and the text there are now
```
