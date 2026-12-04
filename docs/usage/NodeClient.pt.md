# Cliente Node.js {#nodejs-client}

## Esquema {#schema}

Com o [cliente Node](../data-gateway/ClientNode.md) do Data Gateway (`@lambdaorm/data-gateway-client-node`), a
aplicação não tem um esquema próprio: o domínio, as fontes e as suas conexões pertencem ao esquema servido pelo
[Data Gateway](../data-gateway/index.md). Não há um projeto cliente para criar nem para construir
(`lambdaorm init -u <url>` e `lambdaorm build -l client-node` foram removidos no @lambdaorm/cli 3.0.0, junto com
`@lambdaorm/client`); o cliente é instalado com npm:

```sh
npm install @lambdaorm/data-gateway-client-node
```

## Consulta {#query}

Desta vez, a consulta é executada por meio do cliente Node, que se conecta a um Data Gateway, e é escrita como uma
string. Aqui o gateway serve um único esquema na raiz, então a URL é a do gateway; caso contrário, inclui a rota do
esquema (por exemplo `http://localhost:8080/northwind`).

```typescript
import { connect } from '@lambdaorm/data-gateway-client-node'
import fs from 'fs'
import path from 'path'

(async () => {
  const gateway = await connect('http://localhost:8080/', { apiKey: process.env.BACKEND_KEY })
  try {
    // test the connection
    console.log(await gateway.general.health())
    // import the data of the data.json file
    const content = fs.readFileSync(path.join(__dirname, '../data.json'), 'utf-8')
    await gateway.stage.import('default', JSON.parse(content))
    // query as a string
    const query = `Orders
      .filter(p => p.customerId == customerId)
      .include(p => [
        p.customer.map(p => p.name),
        p.details
          .include(p => p.product
            .include(p => p.category.map(p => p.name))
            .map(p => p.name))
          .map(p => [p.quantity, p.unitPrice])
      ])`
    // get the execution plan
    const plan = await gateway.plan(query, { stage: 'default' })
    console.log(JSON.stringify(plan, null, 2))
    // execute the query
    const result = await gateway.execute(query, { customerId: 'CENTC' }, { stage: 'default' })
    console.log(JSON.stringify(result, null, 2))
  } catch (error: any) {
    console.error(error)
  } finally {
    await gateway.close()
  }
})()
```
