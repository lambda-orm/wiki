# Transações {#transactions}

Duas formas de escrever várias coisas, tudo ou nada ([Transação](../../usage/Transaction.md)):

- uma **transação interativa** (gateway 9.6 ou posterior): a aplicação a inicia, executa consultas nela uma chamada
  por vez, com seu próprio código entre elas, e a confirma ou desfaz;
- um **script**: o caso de uso inteiro em uma chamada, que o gateway executa em uma transação ([Scripts](#scripts)).

## Habilitá-las no gateway {#enabling}

As transações interativas vêm desligadas: elas retêm uma conexão do banco de dados, e seus bloqueios, entre
requisições. A configuração do gateway as habilita, e o papel da credencial precisa da ação `transaction` (o papel
`<schema>.<stage>.owner` a tem):

```yaml
# data-gateway.config.yaml
transactions:
  enabled: true
  idleTimeout: 30s        # sem uma requisição, é desfeita
  maxLifetime: 5m         # sua vida inteira: depois é desfeita
  maxPerCredential: 5     # abertas ao mesmo tempo por uma credencial
  maxTotal: 100           # abertas ao mesmo tempo no esquema
```

## transaction(work) {#transaction}

`transaction<T>(work)` e `transaction<T>(options, work)` executam `work(tx)` em uma transação: confirmada quando `work`
termina, desfeita quando lança um erro, e o erro é lançado de novo. `tx.execute()` e `tx.executeScript()` veem o que a
transação escreveu. Responde o que `work` responde.

```ts
import { connect } from '@lambdaorm/data-gateway-client-node'

const gateway = await connect('http://localhost:9291/lab', { apiKey: process.env.LAB_API_KEY })
const country = { name: 'Argentina', iso3: 'ARG', states: [{ id: 1, name: 'Bs As' }, { id: 2, name: 'Cordoba' }] }

const states = await gateway.transaction({ stage: 'default' }, async tx => {
	await tx.execute('Countries.insert().include(p => p.states)', country)
	const [inserted] = await tx.execute('Countries.filter(p => p.iso3 == iso3).include(p => p.states)', { iso3: 'ARG' })
	if (inserted.states.length !== 2) throw new Error('the states are not there')   // desfaz o insert
	await tx.execute('Countries.updateAll(p => ({ name: name })).filter(p => p.iso3 == iso3)', { iso3: 'ARG', name: 'Argentina!' })
	return inserted.states.length
})
```

As opções são `{ stage?, view? }`: o stage e a [view e o papel](../../data-gateway/Security.md#choice) de cada
consulta da transação. Sem elas, o stage da conexão, ou o padrão do gateway.

## begin() {#begin}

`begin(options?)` dá a `Transaction`, para você encerrá-la:

```ts
const tx = await gateway.begin({ stage: 'default' })
try {
	const category = await tx.execute('Categories.insert()', { name: 'Drinks' })
	await tx.execute('Products.insert()', { name: 'Mate', categoryId: category.id, price: 10 })
	await tx.commit()
} catch (error) {
	await tx.rollback()
	throw error
}
```

| Membro | |
| --- | --- |
| `id`, `stage`, `view`, `expiresAt` | o que o gateway respondeu ao iniciá-la |
| `execute(query, data?, options?)` | executa uma consulta na transação |
| `executeScript(script, data?, options?)` | executa um script na transação (`scripts.enabled`) |
| `commit()` | torna durável o que ela escreveu, e a encerra |
| `rollback()` | desfaz o que ela escreveu, e a encerra; nada se já terminou |
| `ended` | foi confirmada ou desfeita |

Cada transação retém uma conexão do banco de dados no gateway até terminar: encerre-a sempre. `transaction()` faz isso.

## Em cada transporte {#transports}

A API é a mesma nos três transportes do gateway:

- **REST**: `POST /transactions` a inicia; cada `execute` ou `script` leva seu id no cabeçalho
  `X-Data-Gateway-Transaction`; `POST /transactions/{id}/commit` ou `/rollback` a encerra. Cada requisição leva o id,
  então um gateway com várias réplicas precisa de afinidade por ele.
- **WebSocket**: os métodos `transaction.begin`, `transaction.commit` e `transaction.rollback`; uma transação deixada
  aberta é desfeita pelo gateway depois do seu `idleTimeout`.
- **MCP**: as ferramentas `transaction_begin`, `transaction_commit` e `transaction_rollback`, listadas só quando
  `transactions.enabled` está ligado (sem ele, a ferramenta é desconhecida: o código `invalid`).

## Erros {#errors}

| Quando | Código |
| --- | --- |
| `transactions.enabled` está desligado, ou falta ao papel a ação `transaction` | `forbidden` |
| Mais de `maxPerCredential` ou `maxTotal` abertas ao mesmo tempo | `rate_limited` (429) |
| Uma consulta com outro stage ou view que os da transação | `invalid` (400) |
| Outra instrução enquanto uma roda na mesma transação | `conflict` (409) |
| Seu id para outra credencial, ou uma transação que o gateway já desfez (`idleTimeout`, `maxLifetime`) | `not_found` (404) |
| `execute`, `executeScript` ou `commit` em uma `Transaction` que já terminou | `invalid`, do cliente, sem requisição |

Uma consulta que falha não encerra a transação: `transaction()` a desfaz porque `work` lança o erro; com `begin()`, o
código decide. Um `unique` ou `foreign_key` dentro de uma transação é o mesmo [erro](Errors.md) que fora.

!!! warning
    Não há commit em duas fases: com vários bancos de dados, o commit é feito fonte por fonte. Se um commit posterior
    falhar, os anteriores são mantidos.

## Scripts como alternativa {#scripts}

Um [script](Queries.md#scripts) executa o caso de uso inteiro no gateway, em uma chamada e uma transação: não retém
nada entre requisições e só precisa de `scripts.enabled`. É a escolha quando a lógica cabe na linguagem dos scripts;
uma transação interativa, quando a lógica deve ficar na aplicação (chama outros serviços, pergunta ao usuário).

```ts
await gateway.executeScript(`
	category = orm.execute("Categories.insert()", { name: name });
	orm.execute("Products.insert()", { name: product, categoryId: category.id, price: price })
`, { name: 'Drinks', product: 'Mate', price: 10 })
```

O lab [Transaction](Labs.md#transaction) escreve com um script, e mostra que um que falha não deixa nada.
