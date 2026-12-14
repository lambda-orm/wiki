# Transação {#transaction}

Uma transação agrupa várias execuções para que sejam todas confirmadas juntas ou todas desfeitas. Por meio de um Data
Gateway há duas formas:

- uma **transação interativa** (gateway 9.6 ou posterior): a aplicação a inicia, executa consultas nela uma requisição
  por vez, com seu próprio código entre elas, e a confirma ou a desfaz;
- um **[script](Script.md)**: todo o caso de uso em uma chamada, que o gateway executa em uma transação.

Um script não retém nada entre requisições e é a opção quando a lógica cabe nele; uma transação interativa é para a
lógica que precisa ficar na aplicação.

## Habilitá-las {#enabling}

As transações interativas vêm desligadas: elas retêm conexões e bloqueios do banco entre requisições. São habilitadas
na configuração do gateway, e o papel da credencial precisa da ação `transaction` (o papel `<schema>.<stage>.owner`
a tem):

```yaml
# data-gateway.config.yaml
transactions:
  enabled: true
  idleTimeout: 30s        # without a request, it is rolled back
  maxLifetime: 5m         # its whole life: then it is rolled back
  maxPerCredential: 5     # open at once by a credential
  maxTotal: 100           # open at once in the schema
```

## Uso {#usage}

Em Node.js, `transaction(options, work)` executa `work(tx)` em uma transação: confirmada quando `work` termina, desfeita
quando lança um erro. `tx.execute()` e `tx.executeScript()` veem o que a transação escreveu.

```typescript
import { connect } from '@lambdaorm/data-gateway-client-node'

const gateway = await connect('http://localhost:9291/lab', { apiKey: process.env.LAB_API_KEY })
const country = { name: 'Argentina', iso3: 'ARG', states: [{ id: 1, name: 'Bs As' }, { id: 2, name: 'Cordoba' }] }
await gateway.transaction({ stage: 'default' }, async tx => {
	await tx.execute('Countries.insert().include(p => p.states)', country)
	const [inserted] = await tx.execute('Countries.filter(p => p.iso3 == iso3).include(p => p.states)', { iso3: 'ARG' })
	if (inserted.states.length !== 2) throw new Error('the states are not there')   // rolls back the insert
	await tx.execute('Countries.update(p => ({ name: name })).filter(p => p.iso3 == iso3)', { iso3: 'ARG', name: 'Argentina!' })
})
```

`begin(options?)` dá a `Transaction` para você mesmo fazer `commit()` ou `rollback()`.

Em Java, `begin` dá uma `Transaction`; fechá-la sem commit a desfaz:

```java
try (Transaction tx = client.begin(null)) {
	tx.execute("Countries.insert().include(p => p.states)", country);
	JsonNode inserted = tx.execute("Countries.filter(p => p.iso3 == iso3).include(p => p.states)", Map.of("iso3", "ARG"));
	tx.execute("Countries.update(p => ({ name: name })).filter(p => p.iso3 == iso3)", Map.of("iso3", "ARG", "name", "Argentina!"));
	tx.commit();
}
```

Os outros clientes têm o mesmo: `TransactionAsync` e `BeginAsync` em [C#](../clients/csharp/index.md), `transaction(work)` e
`with gw.begin() as tx` em [Python](../clients/python/index.md), `Transaction(ctx, opts, func)` e `Begin` em
[Go](../clients/go/index.md), `transaction(options, |tx| …)` e `begin` em [Rust](../clients/rust/index.md).

Por REST, `POST /transactions` a inicia e responde seu `id`; cada `execute` ou `script` da transação o leva no header
`X-Data-Gateway-Transaction`, e `POST /transactions/{id}/commit` ou `/rollback` a termina:

```sh
TX=$(curl -s -X POST http://localhost:9291/lab/transactions -H "Content-Type: application/json" -H "X-Api-Key: $LAB_API_KEY" \
  -d '{"stage": "default"}' | jq -r .id)
curl -s -X POST http://localhost:9291/lab/execute -H "Content-Type: application/json" -H "X-Api-Key: $LAB_API_KEY" \
  -H "X-Data-Gateway-Transaction: $TX" -d '{"query": "Countries.insert()", "data": {"name": "Brazil", "iso3": "BRA"}}'
curl -s -X POST http://localhost:9291/lab/transactions/$TX/commit -H "X-Api-Key: $LAB_API_KEY"
```

Por WebSocket a transação é da conexão; por MCP, as ferramentas `transaction_begin`, `transaction_commit` e
`transaction_rollback`.

## Comportamento {#behavior}

- O que roda na transação vê o que ela escreveu, antes do commit.
- Seu stage e sua view são os do seu begin: uma consulta com outros é recusada (`400`).
- Uma sentença por vez: outra enquanto uma sentença roda é recusada (`409`).
- Só a credencial que a iniciou pode usá-la; para outra ela não existe (`404`).
- Sem uma requisição durante `idleTimeout`, ou mais velha que `maxLifetime`, o gateway a desfaz. Mais de
  `maxPerCredential` ou `maxTotal` abertas ao mesmo tempo é recusado (`429`).
- Por HTTP cada requisição leva seu id: um gateway com várias réplicas precisa de afinidade por ele.
- Uma transação encerrada recusa as execuções seguintes.

!!! warning
    Não há commit em duas fases: com vários bancos de dados, o commit é feito fonte por fonte. Se um commit posterior
    falhar, os anteriores são mantidos.

## Labs {#labs}

- `05-transaction` de cada cliente: várias escritas em uma transação com um script, e um script que falha não deixa
  nada escrito; por exemplo [node/05-transaction](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/05-transaction)
  e [java/05-transaction](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/05-transaction).
- [java/21-spring-data-jpa](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/21-spring-data-jpa):
  o `@Transactional` do Spring sobre o gateway.
