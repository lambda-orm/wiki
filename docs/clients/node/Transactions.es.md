# Transacciones {#transactions}

Dos formas de escribir varias cosas, todo o nada ([Transacción](../../usage/Transaction.md)):

- una **transacción interactiva** (gateway 9.6 o posterior): la aplicación la comienza, ejecuta consultas en ella una
  llamada a la vez, con su propio código entre ellas, y la confirma o la deshace;
- un **script**: todo el caso de uso en una llamada, que el gateway ejecuta en una transacción ([Scripts](#scripts)).

## Habilitarlas en el gateway {#enabling}

Las transacciones interactivas están apagadas por defecto: retienen una conexión de la base de datos, y sus bloqueos,
entre peticiones. La configuración del gateway las habilita, y el rol de la credencial necesita la acción
`transaction` (el rol `<schema>.<stage>.owner` la tiene):

```yaml
# data-gateway.config.yaml
transactions:
  enabled: true
  idleTimeout: 30s        # sin una petición, se deshace
  maxLifetime: 5m         # toda su vida: después se deshace
  maxPerCredential: 5     # abiertas a la vez por una credencial
  maxTotal: 100           # abiertas a la vez en el esquema
```

## transaction(work) {#transaction}

`transaction<T>(work)` y `transaction<T>(options, work)` ejecutan `work(tx)` en una transacción: confirmada cuando
`work` termina, deshecha cuando lanza un error, y el error se vuelve a lanzar. `tx.execute()` y `tx.executeScript()`
ven lo que escribió la transacción. Responde lo que responde `work`.

```ts
import { connect } from '@lambdaorm/data-gateway-client-node'

const gateway = await connect('http://localhost:9291/lab', { apiKey: process.env.LAB_API_KEY })
const country = { name: 'Argentina', iso3: 'ARG', states: [{ id: 1, name: 'Bs As' }, { id: 2, name: 'Cordoba' }] }

const states = await gateway.transaction({ stage: 'default' }, async tx => {
	await tx.execute('Countries.insert().include(p => p.states)', country)
	const [inserted] = await tx.execute('Countries.filter(p => p.iso3 == iso3).include(p => p.states)', { iso3: 'ARG' })
	if (inserted.states.length !== 2) throw new Error('the states are not there')   // deshace el insert
	await tx.execute('Countries.updateAll(p => ({ name: name })).filter(p => p.iso3 == iso3)', { iso3: 'ARG', name: 'Argentina!' })
	return inserted.states.length
})
```

Las opciones son `{ stage?, view? }`: el stage y la [view y el rol](../../data-gateway/Security.md#choice) de cada
consulta de la transacción. Sin ellas, el stage de la conexión, o el del gateway por defecto.

## begin() {#begin}

`begin(options?)` da la `Transaction`, para terminarla usted:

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

| Miembro | |
| --- | --- |
| `id`, `stage`, `view`, `expiresAt` | lo que respondió el gateway al comenzarla |
| `execute(query, data?, options?)` | ejecuta una consulta en la transacción |
| `executeScript(script, data?, options?)` | ejecuta un script en la transacción (`scripts.enabled`) |
| `commit()` | hace durable lo que escribió, y la termina |
| `rollback()` | deshace lo que escribió, y la termina; nada si ya terminó |
| `ended` | fue confirmada o deshecha |

Cada transacción retiene una conexión de la base de datos en el gateway hasta que termina: termínela siempre.
`transaction()` lo hace.

## En cada transporte {#transports}

La API es la misma en los tres transportes del gateway:

- **REST**: `POST /transactions` la comienza; cada `execute` o `script` lleva su id en la cabecera
  `X-Data-Gateway-Transaction`; `POST /transactions/{id}/commit` o `/rollback` la termina. Cada petición lleva el id,
  así que un gateway con varias réplicas necesita afinidad por él.
- **WebSocket**: los métodos `transaction.begin`, `transaction.commit` y `transaction.rollback`; una transacción que
  queda abierta la deshace el gateway tras su `idleTimeout`.
- **MCP**: las herramientas `transaction_begin`, `transaction_commit` y `transaction_rollback`, listadas solo cuando
  `transactions.enabled` está activo (sin él, la herramienta es desconocida: el código `invalid`).

## Errores {#errors}

| Cuándo | Código |
| --- | --- |
| `transactions.enabled` está apagado, o al rol le falta la acción `transaction` | `forbidden` |
| Más de `maxPerCredential` o `maxTotal` abiertas a la vez | `rate_limited` (429) |
| Una consulta con otro stage o view que los de la transacción | `invalid` (400) |
| Otra sentencia mientras una corre en la misma transacción | `conflict` (409) |
| Su id para otra credencial, o una transacción que el gateway ya deshizo (`idleTimeout`, `maxLifetime`) | `not_found` (404) |
| `execute`, `executeScript` o `commit` en una `Transaction` que ya terminó | `invalid`, del cliente, sin petición |

Una consulta que falla no termina la transacción: `transaction()` la deshace porque `work` lanza el error; con
`begin()`, el código decide. Un `unique` o `foreign_key` dentro de una transacción es el mismo [error](Errors.md) que
fuera.

!!! warning
    No hay commit en dos fases: con varias bases de datos, el commit se hace fuente por fuente. Si un commit posterior
    falla, los anteriores se mantienen.

## Los scripts como alternativa {#scripts}

Un [script](Queries.md#scripts) ejecuta todo el caso de uso en el gateway, en una llamada y una transacción: no retiene
nada entre peticiones y solo necesita `scripts.enabled`. Es la elección cuando la lógica cabe en el lenguaje de los
scripts; una transacción interactiva, cuando la lógica debe quedar en la aplicación (llama a otros servicios, pregunta
al usuario).

```ts
await gateway.executeScript(`
	category = orm.execute("Categories.insert()", { name: name });
	orm.execute("Products.insert()", { name: product, categoryId: category.id, price: price })
`, { name: 'Drinks', product: 'Mate', price: 10 })
```

El lab [Transaction](Labs.md#transaction) escribe con un script, y muestra que uno que falla no deja nada.
