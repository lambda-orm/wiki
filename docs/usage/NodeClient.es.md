# Cliente de Node.js {#nodejs-client}

## Esquema {#schema}

Con el [cliente de Node](../data-gateway/ClientNode.md) del Data Gateway (`@lambdaorm/data-gateway-client-node`), la
aplicación no tiene un esquema propio: el dominio, las fuentes y sus conexiones pertenecen al esquema que sirve el
[Data Gateway](../data-gateway/index.md). No hay un proyecto cliente que crear ni que construir (`lambdaorm init -u <url>`
y `lambdaorm build -l client-node` se eliminaron en @lambdaorm/cli 3.0.0, junto con `@lambdaorm/client`); el cliente se
instala con npm:

```sh
npm install @lambdaorm/data-gateway-client-node
```

## Consulta {#query}

Esta vez la consulta se ejecuta a través del cliente de Node, que se conecta a un Data Gateway, y se escribe como una
cadena. Aquí el gateway sirve un único esquema en la raíz, así que la URL es la del gateway; si no, incluye la ruta del
esquema (por ejemplo `http://localhost:8080/northwind`).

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
