# Node.js-Client {#nodejs-client}

## Schema {#schema}

Mit dem [Node-Client](../data-gateway/ClientNode.md) des Data Gateway (`@lambdaorm/data-gateway-client-node`) hat
die Anwendung kein eigenes Schema: Die Domäne, die Quellen und ihre Verbindungen gehören zum Schema, das das
[Data Gateway](../data-gateway/index.md) bereitstellt. Es gibt kein Client-Projekt zu erstellen oder zu bauen
(`lambdaorm init -u <url>` und `lambdaorm build -l client-node` wurden in @lambdaorm/cli 3.0.0 zusammen mit
`@lambdaorm/client` entfernt); der Client wird mit npm installiert:

```sh
npm install @lambdaorm/data-gateway-client-node
```

## Abfrage {#query}

Diesmal läuft die Abfrage über den Node-Client, der sich mit einem Data Gateway verbindet, und sie wird als
Zeichenfolge geschrieben. Hier stellt das Gateway ein einziges Schema an der Wurzel bereit, daher ist die URL die des
Gateways; andernfalls enthält sie die Route des Schemas (zum Beispiel `http://localhost:8080/northwind`).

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
