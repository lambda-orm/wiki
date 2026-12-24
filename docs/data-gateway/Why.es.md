# Por qué un data gateway {#why}

Esta página explica qué gana una organización al poner el Data Gateway entre quienes usan los datos y las bases de
datos: un dominio, seguridad, rendimiento y un solo lugar para operar. Termina con la misma consulta desde cada canal, y
sobre tres bases de datos.

## Un dominio para toda la organización {#domain}

- **Un modelo sobre muchas bases de datos.** Las entidades de PostgreSQL, SQL Server, Oracle, MongoDB… y de APIs REST
  o gRPC se ven como un solo dominio, con sus relaciones, enums y reglas. Una consulta trae un pedido con su cliente y
  el producto de cada línea aunque cada uno esté en un motor distinto: λORM la divide por fuente y une los resultados
  ([Una consulta, tres bases de datos](#one-query-three-databases)).
- **Los nombres del dominio, no los de las tablas.** Renombrar una columna, mover una entidad a otra base de datos o
  dividir una tabla cambia los mappings y los [stages](../schema/SchemaExample-MultiplesStages.md) del esquema, no el
  código de cada consumidor. El mismo dominio corre sobre un SQLite en desarrollo y sobre tres motores en producción.
- **Un lenguaje de consultas, desde cualquier lenguaje.** La misma consulta desde los [clientes](../clients/index.md) de
  Node.js, Java, C#, Python, Go y Rust, desde [`dgw`](../clients/cli/index.md), desde HTTP y desde MCP
  ([Un lenguaje de consultas](../index.md#query-language)).
- **Agentes de IA sin backend.** Un agente descubre las entidades, sus relaciones y el lenguaje de consultas por
  [MCP](Mcp.md), y consulta los datos con el rol de su usuario, nunca más.

## Seguridad {#security}

- **Una vista del dominio para cada rol.** Cada usuario tiene, en cada esquema, un
  [rol](Security.md#roles) de una [vista](../schema/Views.md): el servicio de pedidos lee y escribe
  `Orders`, el agente de soporte ve `Customers` con sus datos personales enmascarados, los reportes leen y nunca
  escriben. Lo que no está en su vista no existe para ese usuario: ni en sus consultas, ni en la metadata, ni en lo que
  un agente de IA descubre por MCP.
- **Permisos sobre entidades, propiedades y filas.** Un [rol](../schema/Roles.md) dice qué entidades lee y cuáles
  escribe, qué propiedades ve y cuáles puede cambiar, y filtra las filas según el
  [contexto](Security.md#context) de quien pregunta (su tenant, su país, su id): un filtro que ninguna
  aplicación puede olvidar.
- **Máscaras y encriptación.** Una vista lee una propiedad a través de una máscara (`maskEmail`, `maskLeft`…), o
  enmascara, hashea o excluye todos los [datos personales](../schema/Views.md#personal-data-pii) de una vez; el valor
  enmascarado es también el que se filtra y ordena, así que un filtro no puede revelarlo. Una propiedad puede guardarse
  [encriptada](../schema/SchemaDefinition-Expressions.md), con una clave que solo conoce el gateway, y leerse
  desencriptada solo en las vistas que la desencriptan.
- **Las credenciales de las fuentes nunca salen del gateway.** Los servicios y los agentes tienen una clave o un token
  del gateway, o de tu proveedor de identidad ([JWT / OIDC](Security.md#jwt)), nunca el usuario y la
  contraseña de una base de datos. Una clave se revoca en el gateway, y ningún consumidor puede abrir una conexión a
  una base de datos ni ejecutar SQL en ella.
- **Nada de SQL desde afuera.** El gateway solo acepta consultas de λORM: cada una se verifica contra el rol antes de
  ejecutarse, y sus valores viajan como parámetros, nunca dentro de la sentencia.
- **Límites por rol.** Cada rol tiene su `maxRows`, así ningún consumidor lee una tabla entera por error
  ([Seguridad](Security.md)).

## Rendimiento {#performance}

Un gateway agrega un salto de red: entre un servicio y su base de datos hay una llamada HTTP más. Ese salto es chico y
fijo, mientras que lo que el gateway ahorra crece con los datos:

- **La menor cantidad de consultas, en paralelo.** Una consulta con sus relaciones es una sentencia por nivel, nunca
  una por fila (sin "N+1"): una página de 10 000 pedidos con su cliente y sus líneas son tres sentencias, no 20 001.
  Las lecturas de un nivel, y las de fuentes distintas, corren al mismo tiempo.
- **Resultados a medida que se leen.** Una lectura grande va en streaming (NDJSON por REST, `query.stream` por
  WebSocket, los streams de cada cliente): el gateway envía las filas en lotes a medida que las lee, y el consumidor
  trabaja con las primeras mientras llegan las demás. En PostgreSQL lee con un cursor de la base de datos, con la
  memoria de un lote.
- **El gateway arma el JSON.** Unir las filas de cada nivel, ponerlas debajo de sus padres (un pedido, sus líneas, el
  producto de cada línea, su cliente) y escribir el JSON lo hace el gateway, directo de las filas a los bytes de la
  respuesta. Cada servicio recibe el documento que necesita, listo para usar, en lugar de armarlo en su propio proceso.
- **En Rust.** El gateway y λORM son un binario en Rust, sobre un runtime asíncrono en todos los núcleos y sin
  recolector de basura: una lectura grande ocupa un hilo mientras las consultas chicas de otros siguen en otros. Una
  consulta se compila una vez y se guarda; las ejecuciones siguientes solo ligan sus valores.
- **Un pool en lugar de uno por servicio.** Diez servicios con pools de 10 son 100 conexiones a la base de datos; el
  gateway tiene su pool, dimensionado una vez.
- **Escala horizontalmente.** REST, WebSocket y MCP sin estado no necesitan afinidad de sesión: más réplicas detrás
  de un balanceador dan más capacidad ([Operación](Operations.md)).

Qué se midió, cómo medirlo tú mismo y cómo ajustarlo: [Rendimiento](../Performance.md).

## Un solo lugar para operar {#operations}

- **Varios esquemas por instancia**, cada uno en su propia ruta (`/crm`, `/iot/v2`), con sus propias variables y
  conexiones: dos versiones de un dominio pueden servirse lado a lado.
- **Administración sin reiniciar.** Los esquemas se editan desde el [IDE](../ide/index.md) o `dgw` (como YAML o elemento
  por elemento), y los comandos de λORM (`push`, `pull`, `import`, `migrate`…) se ejecutan después de una vista previa
  de lo que van a hacer.
- **Observabilidad en un solo componente.** Las sondas de salud para Kubernetes, las métricas, los logs y la traza de
  cada consulta salen de un solo lugar ([Operación](Operations.md)).
- **Cambios de datos para todos.** Un consumidor se suscribe a las escrituras de una entidad o al resultado de una
  consulta ([Cambios de los datos](Changes.md)).

Ver las [características](../Features.md) para una lista completa.

![Data Gateway](images/architecture.svg)

## La misma consulta, desde todas partes {#the-same-query-from-everywhere}

La expresión `Products.filter(p => p.price > minPrice).map(p => [p.name, p.price])` es la misma en todos los canales.

### Un cliente del gateway {#a-client-of-the-gateway}

Una API sobre REST, WebSocket y MCP, el transporte elegido por el esquema de la URL, en [Node.js](../clients/node/index.md),
[Java](../clients/java/index.md), [C#](../clients/csharp/index.md), [Python](../clients/python/index.md), [Go](../clients/go/index.md) y
[Rust](../clients/rust/index.md). En Node.js:

```typescript
import { connect } from '@lambdaorm/data-gateway-client-node'

const gateway = await connect('ws://gateway:8083/northwind', { apiKey: key })
const products = await gateway.execute('Products.filter(p => p.price > minPrice).map(p => [p.name, p.price])', { minPrice: 50 })
```

### La línea de comandos {#the-command-line}

[`dgw`](../clients/cli/index.md), para terminales, scripts y pipelines:

```sh
dgw execute 'Products.filter(p => p.price > minPrice).map(p => [p.name, p.price])' --var minPrice=50 -o table
```

### REST, desde cualquier lenguaje {#rest-from-any-language}

Ver [API REST](Rest.md); el documento OpenAPI está en `/openapi.json`.

```python
import requests

products = requests.post("http://gateway:8080/northwind/execute", headers={"X-Api-Key": key}, json={
    "query": "Products.filter(p => p.price > minPrice).map(p => [p.name, p.price])",
    "data": {"minPrice": 50},
}).json()
```

### Agentes de IA {#ai-agents}

El gateway habla [MCP](Mcp.md): un agente explora el dominio y lo consulta con el rol de su usuario.

```sh
claude mcp add --transport http northwind http://gateway:8081/northwind/mcp --header "X-Api-Key: $KEY"
```

> *"¿Qué productos cuestan más de 50?"*: el agente lee el dominio del esquema desde las herramientas y llama a
> `orm_execute` con `Products.filter(p => p.price > 50).map(p => [p.name, p.price])`. Con un rol que solo lee, no
> puede cambiar nada.

### El IDE {#the-ide}

El [IDE](../ide/index.md), en el navegador o como [aplicación de escritorio](../ide/Download.md): conectarse a gateways,
recorrer los esquemas, leer cada entidad como un formulario, escribir consultas con autocompletado, dibujar diagramas
y administrar los esquemas.

![El IDE del Data Gateway](../ide/images/ide-query.png)

## Una consulta, tres bases de datos {#one-query-three-databases}

Otro ejemplo, con un reparto distinto al del diagrama de la [Introducción](../index.md). Un stage que guarda el catálogo en MySQL, los clientes en PostgreSQL y los pedidos en MongoDB:

```yaml
stages:
  - name: default
    sources:
      - name: Catalog                                   # MySQL
        condition: entity.in(["Categories","Products"])
      - name: Crm                                       # PostgreSQL
        condition: entity.in(["Address","Customers"])
      - name: Ordering                                  # MongoDB
        condition: entity.in(["Orders","Orders.details"])
```

La aplicación no lo sabe. Pide los pedidos de un cliente con el nombre del cliente y, para cada línea, el producto y
su categoría:

```typescript
Orders
  .filter(p => p.customerId == customerId)
  .include(p => [
    p.customer.map(c => c.name),
    p.details
      .include(d => d.product.include(pr => pr.category.map(c => c.name)).map(pr => pr.name))
      .map(d => [d.quantity, d.unitPrice])
  ])
```

y su plan, en el [IDE](../ide/Plan.md), muestra lo que λORM va a ejecutar, sin ejecutarlo: cada nivel de la
consulta en el **dominio**, la tabla o colección de su **mapping**, la sentencia en el **dialecto** de su fuente (un
pipeline de agregación de MongoDB, el SQL de PostgreSQL o de MySQL) y la **fuente** donde corre:

![El plan de la consulta: dominio, mapping, dialecto y fuente de cada nivel](images/plan-three-databases.svg)

**Una consulta por relación, nunca una por fila:** cada nivel lee las claves del nivel de arriba con un `IN`. El
resultado es un único árbol JSON, como si todo estuviera en una sola base de datos. Ver [include](../queries/Include.md)
y el [laboratorio de varias fuentes](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/06-northwind-multiples-datasources).

## Acceso gobernado {#governed-access}

```yaml
authorization:
  users:
    agent:   { roles: [ northwind.shop.reader ],  keys: [ { name: agent,   value: $AGENT_KEY } ] }
    backend: { roles: [ northwind.shop.backend ], keys: [ { name: backend, value: $BACKEND_KEY } ] }
authentication:
  adapter: local
  type: apikey
transports:
  http:       { port: 8080 }    # REST, OpenAPI
  mcpHttp:    { port: 8081 }    # agentes de IA
  management: { port: 9090 }    # la administración, para el IDE y dgw (solo red interna)
```

- Los mismos roles en todos los transportes: lo que cada uno lee y escribe es el [rol de λORM](../schema/Roles.md) de su
  view, que además puede filtrar filas y enmascarar propiedades; el gateway agrega las acciones (`script`,
  `transaction`, `stage.import`, `ddl`…).
- Cada puerto sale de la configuración (o de una variable): un transporte sin puerto no se expone.
- Sondas de salud para Kubernetes, y el contexto de una traza W3C continuado en cada petición
  ([Operación](Operations.md)); la [traza de una ejecución](Rest.md#trace) muestra lo que
  λORM hizo para una consulta, span por span.
