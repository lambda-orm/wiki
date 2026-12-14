# Transacción {#transaction}

Una transacción agrupa varias ejecuciones para que se confirmen todas juntas o se deshagan todas. A través de una Data
Gateway hay dos formas:

- una **transacción interactiva** (gateway 9.6 o posterior): la aplicación la empieza, ejecuta consultas en ella de a
  una petición por vez, con su propio código entre ellas, y la confirma o la deshace;
- un **[script](Script.md)**: todo el caso de uso en una llamada, que la gateway ejecuta en una transacción.

Un script no retiene nada entre peticiones y es la opción cuando la lógica cabe en él; una transacción interactiva es
para la lógica que tiene que quedarse en la aplicación.

## Habilitarlas {#enabling}

Las transacciones interactivas están apagadas por defecto: retienen conexiones y bloqueos de la base entre peticiones.
Se habilitan en la configuración de la gateway, y el rol de la credencial necesita la acción `transaction` (el rol
`<schema>.<stage>.owner` la tiene):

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

En Node.js, `transaction(options, work)` ejecuta `work(tx)` en una transacción: se confirma cuando `work` termina y se
deshace cuando lanza un error. `tx.execute()` y `tx.executeScript()` ven lo que escribió la transacción.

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

`begin(options?)` da la `Transaction` para hacer `commit()` o `rollback()` usted mismo.

En Java, `begin` da una `Transaction`; cerrarla sin commit la deshace:

```java
try (Transaction tx = client.begin(null)) {
	tx.execute("Countries.insert().include(p => p.states)", country);
	JsonNode inserted = tx.execute("Countries.filter(p => p.iso3 == iso3).include(p => p.states)", Map.of("iso3", "ARG"));
	tx.execute("Countries.update(p => ({ name: name })).filter(p => p.iso3 == iso3)", Map.of("iso3", "ARG", "name", "Argentina!"));
	tx.commit();
}
```

Los demás clientes tienen lo mismo: `TransactionAsync` y `BeginAsync` en [C#](../clients/csharp/index.md),
`transaction(work)` y `with gw.begin() as tx` en [Python](../clients/python/index.md), `Transaction(ctx, opts, func)` y
`Begin` en [Go](../clients/go/index.md), `transaction(options, |tx| …)` y `begin` en [Rust](../clients/rust/index.md).

Por REST, `POST /transactions` la empieza y responde su `id`; cada `execute` o `script` de la transacción lo lleva en el
header `X-Data-Gateway-Transaction`, y `POST /transactions/{id}/commit` o `/rollback` la termina:

```sh
TX=$(curl -s -X POST http://localhost:9291/lab/transactions -H "Content-Type: application/json" -H "X-Api-Key: $LAB_API_KEY" \
  -d '{"stage": "default"}' | jq -r .id)
curl -s -X POST http://localhost:9291/lab/execute -H "Content-Type: application/json" -H "X-Api-Key: $LAB_API_KEY" \
  -H "X-Data-Gateway-Transaction: $TX" -d '{"query": "Countries.insert()", "data": {"name": "Brazil", "iso3": "BRA"}}'
curl -s -X POST http://localhost:9291/lab/transactions/$TX/commit -H "X-Api-Key: $LAB_API_KEY"
```

Por WebSocket la transacción es de la conexión; por MCP, las herramientas `transaction_begin`, `transaction_commit` y
`transaction_rollback`.

## Comportamiento {#behavior}

- Lo que se ejecuta en la transacción ve lo que ella escribió, antes del commit.
- Su stage y su vista son los de su begin: una consulta con otros se rechaza (`400`).
- Una sentencia por vez: otra mientras una sentencia se ejecuta se rechaza (`409`).
- Solo la credencial que la empezó puede usarla; para otra no existe (`404`).
- Sin una petición durante `idleTimeout`, o más vieja que `maxLifetime`, la gateway la deshace. Más de
  `maxPerCredential` o `maxTotal` abiertas a la vez se rechaza (`429`).
- Por HTTP cada petición lleva su id: una gateway con varias réplicas necesita afinidad por él.
- Una transacción terminada rechaza las ejecuciones posteriores.

!!! warning
    No hay commit en dos fases: con varias bases de datos, el commit se hace fuente por fuente. Si un commit posterior
    falla, los anteriores se mantienen.

## Labs {#labs}

- `05-transaction` de cada cliente: varias escrituras en una transacción con un script, y un script que falla no deja
  nada escrito; por ejemplo [node/05-transaction](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/05-transaction)
  y [java/05-transaction](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/05-transaction).
- [java/21-spring-data-jpa](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/21-spring-data-jpa):
  `@Transactional` de Spring sobre la gateway.
