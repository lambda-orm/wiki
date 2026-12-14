# Erros {#errors}

Toda operação que falha lança uma `GatewayException` (não verificada, uma `RuntimeException`). Seu `code()` é o mesmo
em todos os transportes e em todos os clientes do Data Gateway ([Erros](../index.md#errors)): decida por ele, não pela
mensagem.

```java
try {
	gw.execute("Categories.insert()", Map.of("name", "Beverages"), null);
} catch (GatewayException e) {
	if (e.is(ErrorCode.UNIQUE)) {
		System.out.println("it already exists");
	} else {
		System.out.println(e.code() + " " + e.status() + " " + e.name() + ": " + e.getMessage());
	}
}
```

## GatewayException {#exception}

| | |
| --- | --- |
| `code()` | o `ErrorCode`, o mesmo em todos os transportes |
| `is(ErrorCode.UNIQUE)` | se tem esse código |
| `getMessage()` | o que aconteceu, como o gateway disse |
| `name()` | o nome que o gateway deu ao erro: `SchemaError`, `ValidationError`, `ForbiddenError`, `NotFoundError`… (ou null) |
| `status()` | o status HTTP com que o gateway o responde (também no WebSocket e no MCP); 0 quando não há |
| `dbCode()` | o código do banco de dados para um erro do banco (PostgreSQL `23505`, MySQL `ER_DUP_ENTRY`…), ou null |
| `category()` | que tipo de falha do banco de dados é, igual para todo dialeto: `unique`, `foreign_key`, `not_null`, `check`, `lock_timeout`, `deadlock`, `serialization`, `query_timeout` (gateway ≥ 9.6; null quando não é) |
| `entity()`, `action()` | a entidade e o que a sentença que falhou fazia (`insert`, `update`, `delete`, `select`), ou null |
| `suggestions()` | os nomes da consulta que não existem, com os mais próximos (`Suggestion`: `name`, `didYouMean`) |
| `transport()` | o transporte pelo qual a operação foi |
| `operation()` | a operação da API que falhou: `execute`, `entities`… |

## Os códigos {#codes}

| `ErrorCode` | `text()` | Quando |
| --- | --- | --- |
| `INVALID` | `invalid` | 400, 415 ou 422: a consulta, o modelo ou um valor está errado (`SchemaError`, `SintaxisError`, `ValidationError`…); uma string de conexão com uma credencial; um arquivo de um tipo que seu armazenamento não aceita |
| `UNAUTHORIZED` | `unauthorized` | 401: sem credencial, ou uma errada |
| `FORBIDDEN` | `forbidden` | 403: falta à credencial a permissão (uma entidade, uma ação, um stage, uma view); uma ferramenta do management que escreve sem `mcp.adminWrites` |
| `NOT_FOUND` | `not_found` | 404: um nome que o schema não tem, ou um `throw { status: 404 }` de um script |
| `UNIQUE` | `unique` | 409: uma chave única do banco de dados |
| `FOREIGN_KEY` | `foreign_key` | 409: uma chave estrangeira do banco de dados |
| `CONFLICT` | `conflict` | qualquer outro 409 |
| `TIMEOUT` | `timeout` | 408 ou 504, ou a operação demorou mais que o timeout da conexão |
| `TOO_LARGE` | `too_large` | 413 |
| `RATE_LIMITED` | `rate_limited` | 429 |
| `UNAVAILABLE` | `unavailable` | 503: o schema não está pronto |
| `INTERNAL` | `internal` | qualquer outro status (também um `501` do que ainda não está disponível) |
| `TRUNCATED` | `truncated` | só MCP: a lista foi cortada em `mcp.maxRows` (veja `GatewayOptions.truncatedRows()`) |
| `UNSUPPORTED` | `unsupported` | a operação não existe nesse transporte (`stream` no MCP, `on` e `subscribe` fora do WebSocket, `schemas` e `files()` no MCP, `AdminClient.request` por MCP) |
| `TRANSPORT` | `transport` | a conexão falhou: recusada, fechada, um handshake rejeitado, um stream cortado, um supplier de token que lançou exceção |

`code().text()` é o código como os outros clientes o escrevem. `ErrorCode.of(status, dbCode)` e
`ErrorCode.of(status, dbCode, category)` dão o código de um status, como o cliente faz: um 409 é `UNIQUE` ou
`FOREIGN_KEY` pela sua `category` quando o gateway a dá, senão pelo código do banco de dados.

## O que repetir {#retries}

O cliente não repete: não pode saber se uma escrita que falhou no caminho foi feita. O que cada código significa para
uma repetição:

| Código | Repetir? |
| --- | --- |
| `TRANSPORT`, `UNAVAILABLE` | sim, depois de uma pausa (a conexão, ou um schema que está iniciando); uma escrita, só se puder rodar duas vezes (um `upsert`, um `merge`, uma chave sua) |
| `TIMEOUT` | uma leitura, sim; uma escrita pode ter sido feita: verifique antes de repeti-la |
| `RATE_LIMITED` | sim, mais devagar |
| `CONFLICT` com `category()` `deadlock`, `serialization` ou `lock_timeout` | sim: a transação ou o script inteiro de novo |
| `UNIQUE`, `FOREIGN_KEY`, `INVALID`, `NOT_FOUND`, `FORBIDDEN`, `UNAUTHORIZED` | não: os dados, a consulta ou a credencial têm que mudar |
| `TRUNCATED` | não: pagine a consulta, ou pegue as linhas cortadas com `truncatedRows()` |
| `INTERNAL` | não, até saber por quê (o log do gateway, pelo id do trace) |

```java
static <T> T withRetry(Supplier<T> work) {
	for (int attempt = 1; ; attempt++) {
		try {
			return work.get();
		} catch (GatewayException e) {
			boolean again = e.is(ErrorCode.TRANSPORT) || e.is(ErrorCode.UNAVAILABLE) || e.is(ErrorCode.RATE_LIMITED)
				|| "deadlock".equals(e.category()) || "serialization".equals(e.category());
			if (!again || attempt == 3) throw e;
			try { Thread.sleep(200L * attempt); } catch (InterruptedException i) { Thread.currentThread().interrupt(); throw e; }
		}
	}
}

Country[] result = withRetry(() -> gw.executeScript(script, data, null, Country[].class));
```

## De onde vem um erro {#where}

- **Antes do gateway**: uma string de conexão errada ou com credencial (`INVALID`), um gateway que não responde
  (`TRANSPORT`), o timeout da conexão (`TIMEOUT`).
- **Do gateway**: a consulta contra o schema (`INVALID`, `NOT_FOUND`, com `suggestions()`), as permissões
  (`FORBIDDEN`), os limites (`TOO_LARGE`, `RATE_LIMITED`, `TRUNCATED`).
- **Do banco de dados**, através do gateway: `UNIQUE`, `FOREIGN_KEY`, `CONFLICT`, com `dbCode()`, `category()`,
  `entity()` e `action()`.
- **De um script**: o que ele lança (`throw { status: 422, message: "…" }`), com esse status e essa mensagem.
- **Num stream**: um erro depois das primeiras linhas vem de `nextBatch` ([Streams](Streams.md#stream)).
- **No management**: 412 `CONFLICT`, 428 `INVALID`, 501 `UNSUPPORTED`, e um job que falhou
  ([Administração](Admin.md#errors)).

Os [provedores JPA](Jpa.md#errors) transformam estes erros nas exceções de JPA, com a `GatewayException` como causa.
