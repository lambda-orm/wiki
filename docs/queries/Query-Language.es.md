# Lenguaje de consultas {#query-language}

Esta página presenta el lenguaje de consultas de λORM: cómo es una consulta, qué tipos de consultas hay y dónde se documenta cada uno.

Las consultas de λORM se escriben como [expresiones lambda de JavaScript](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Functions/Arrow_functions) sobre las entidades del dominio. Las ejecuta el [Data Gateway](../index.md): viajan como texto por sus APIs REST, WebSocket y MCP, desde [dgw](../clients/cli/index.md), el [IDE](../ide/Queries.md) o un [cliente](../clients/index.md), y el cliente de Node también las recibe como código TypeScript sobre el modelo del dominio.

λORM traduce cada consulta al lenguaje del motor de base de datos de cada fuente (SQL para MySQL, MariaDB, PostgreSQL, SQL Server, Oracle y SQLite, pipelines de agregación de MongoDB, o peticiones HTTP a una API REST para una [fuente Http](../schema/HttpSource.md)). Una consulta también puede combinar entidades de distintas fuentes: ver [Consultas entre fuentes](CrossSource.md).

## JavaScript sobre tu dominio {#javascript-over-your-domain}

Una consulta de λORM es **el código que escribirías sobre un array de objetos**. Toma una lista de productos en memoria:

```typescript
// an array in memory: plain JavaScript
products
  .filter(p => p.category.name == 'Beverages' && p.price > 20)
  .map(p => ({ name: p.name, category: p.category.name, price: p.price }))
  .sort((a, b) => b.price - a.price)
```

La misma intención, como consulta de λORM sobre los `Products` del dominio:

```typescript
// a λORM query: the same lambdas, over the domain
Products
  .filter(p => p.category.name == 'Beverages' && p.price > 20)
  .map(p => ({ name: p.name, category: p.category.name, price: p.price }))
  .sort(p => desc(p.price))
```

que λORM ejecuta en PostgreSQL como:

```sql
SELECT p.ProductName AS "name", c.CategoryName AS "category", p.UnitPrice AS "price"
FROM Products p INNER JOIN Categories c ON c.CategoryID = p.CategoryID
WHERE (c.CategoryName = 'Beverages' AND p.UnitPrice > 20)
ORDER BY p.UnitPrice desc
```

La consulta no nombró ninguna tabla, columna ni join: basta con `p.category.name`, y el mapping del esquema indica que
`Products` es la tabla `Products`, `name` la columna `ProductName` y la relación `category` un join sobre
`CategoryID`.

`filter`, `map`, `sort`, `includes`, `p.category.name`: arrow functions, rutas de propiedades y operadores de
JavaScript. λORM lee esa expresión y la convierte en SQL, en un pipeline de MongoDB o en llamadas a una API REST. Eso es
lo que lo distingue de otros ORMs y lenguajes de consulta:

| | λORM | Otros enfoques |
| --- | --- | --- |
| **El lenguaje** | lambdas de JavaScript, como con un array | SQL en strings, un query builder propio (`.where('price', '>', 20)`) o un DSL (GraphQL, JPQL, HQL) |
| **Qué nombra una consulta** | el dominio: `p.category.name`, `p.details` | tablas, columnas y joins, o los nombres de una base de datos concreta |
| **Relaciones** | se siguen con un punto (`p.category.name`): λORM escribe los joins, o las consultas por fuente | joins escritos a mano, o una API para cargarlas |
| **Dónde se ejecuta** | todos los [dialectos de λORM](../schema/Engines.md#dialects) (SQL relacional, también en la nube, analíticas, embebidas, CQL, series temporales, documentos, clave-valor, búsqueda de texto, APIs REST y gRPC), varios a la vez | normalmente una sola familia de motores |
| **Dónde la escribes** | código TypeScript, un string, la CLI, REST, WebSocket, MCP, el IDE: el mismo texto | una forma distinta para cada uno |

Dentro de una arrow function, un camino empieza por su variable (`p.category.name`); un nombre que no lo hace es una
variable de la consulta, cuyo valor va en los datos. Un camino que empieza por una propiedad o una relación de la
entidad pero olvida la variable es un error, no una variable, y λORM lo dice con la variable que espera:

```typescript
States.map(p => ({ name: p.name, country: country.name }))
// SintaxisError: country.name: country is a member of States, not a variable; did you mean p.country.name?
//   (a name that does not start with the variable of the arrow is a parameter)
```

Un nombre sin punto (`name`) sigue siendo una variable de la consulta.

### Las variables y los datos {#variables}

Todas las variables de una consulta tienen que estar en sus datos. Si falta una, la consulta no se ejecuta: es un
`ValidationError` (`400`) con su nombre y, si llegó una parecida, también esa (`did you mean …?`). Así, un nombre mal
escrito no vacía una propiedad ni deja un filtro sin filas. Un nulo se da como nulo: `{ "price": null }`.

Un filtro que se aplica solo cuando se da su valor se escribe con `isNull`, y su variable va en los datos también cuando
no se usa:

```typescript
const query = 'Customers.filter(p => isNull(country) || p.country == country).map(p => p.name)'
await gateway.execute(query, { country: 'Germany' }) // los de Alemania
await gateway.execute(query, { country: null })      // todos
await gateway.execute(query, {})                     // ValidationError: falta el parámetro country
```

Un insert o un update de una entidad entera (`insert()`, `update()`) puede omitir las propiedades opcionales.

### Lo que es igual y lo que cambia {#what-changes}

Si sabes usar `filter` y `map` sobre un array, sabes leer y escribir la mayoría de las consultas. λORM añade lo que
necesita una base de datos, y algunas cosas no son como en un array, porque la función nunca se ejecuta: lo que viaja es
su texto.

| | En un array | En una consulta de λORM |
| --- | --- | --- |
| **`filter`, `map`, `p.category.name`, `==`, `&&`** | JavaScript | igual |
| **Una variable del programa** | la función la ve | va por su nombre, y su valor en los datos: `{ country: 'Germany' }` |
| **`sort`** | compara dos elementos: `(a, b) => b.price - a.price` | dice por qué ordenar: `p => desc(p.price)` |
| **`sum`, `count`, `max`… dentro de `map`** | no existen | agrupan por las demás propiedades ([Agrupación](Grouping.md)) |
| **`include`, `page`, `insert`, `update`…** | no existen | cláusulas de λORM: relaciones, páginas y escrituras |

Estas funciones y cláusulas no corren sobre un array real, pero en TypeScript están tipadas como lo demás: el editor las
completa y el compilador las comprueba.

### Transparente en TypeScript y JavaScript {#transparent-in-typescript-and-javascript}

En una aplicación, una consulta puede ser código. `dgw build` genera el modelo del dominio (`Orders`, `Customers`…, ver
[Uso del esquema](../schema/Schema-Use.md)) y, con el [cliente de Node](../clients/node/index.md), una consulta es una
función sobre él: sus variables son las variables de la consulta, y sus valores van en los datos.

```typescript
import { connect } from '@lambdaorm/data-gateway-client-node'
import { Orders } from './domain/model' // generated by `dgw build`

declare const country: string
const gateway = await connect('http://localhost:8080/northwind', { apiKey: process.env.GATEWAY_KEY })
const result = await gateway.execute(() => Orders
  .filter(p => p.customer.country == country)
  .map(p => ({ id: p.id, customer: p.customer.name, date: p.orderDate })), { country: 'Germany' })
```

Los ejemplos de estas páginas llaman a `gateway.execute(query, data, options)` del cliente de Node. La misma consulta,
los mismos datos y opciones van en el cuerpo de [`POST /execute`](../data-gateway/Rest.md#execute), en el `execute` de
los demás clientes y en [`dgw execute`](../clients/cli/index.md) (`-d`, `-v`, `--stage`, `--view`).

- **IntelliSense:** el editor completa las entidades, sus propiedades y sus relaciones, como con cualquier objeto
  tipado; un nombre incorrecto es un error de compilación, no una sorpresa en tiempo de ejecución.
- **Refactorización y revisión:** una consulta se lee como el resto del código, y la entiende cualquiera que sepa
  JavaScript.
- **Resultados tipados:** las [consultas con nombre](../usage/TypedQueries.md) del esquema obtienen el tipo de su
  resultado. Los demás clientes (Java, C#, Python, Go, Rust) tienen consultas tipadas sobre el código que genera
  `dgw build -l <lenguaje>`.

### El mismo texto en todas partes {#the-same-text-everywhere}

La misma expresión viaja como string donde no hay TypeScript: la [CLI](../clients/cli/index.md), las APIs REST, WebSocket y
MCP del [Data Gateway](../index.md), o un agente de IA. En el [IDE del Data Gateway](../ide/Queries.md),
el editor de consultas la completa mientras escribes, a partir del esquema: entidades, propiedades y relaciones
(`p.customer.` lista las propiedades de `Customers`), y el [asistente de consultas](../ide/QueryWizard.md) la construye
por ti.

El mismo lenguaje se usa en el propio esquema: los filtros de las [vistas](../schema/Views.md), las condiciones de los
stages, las restricciones y los valores por defecto también son expresiones lambda.

## Tipos de consultas {#query-types}

### DQL {#dql}

Las consultas DQL (Data Query Language) obtienen datos. Pueden ser tan simples como leer todos los registros de una entidad, o pueden filtrar, ordenar, agrupar y paginar los registros, calcular valores a partir de ellos y cargar entidades relacionadas.

**Ver:** [Select](Select.md), [Join](Join.md), [Agrupación](Grouping.md), [Include](Include.md), [JSON, vectores y puntos](JsonVectorsPoints.md), [Consultas entre fuentes](CrossSource.md)

### DML {#dml}

Las consultas DML (Data Manipulation Language) modifican datos. Incluyen las siguientes operaciones:

- **insert**: añade registros nuevos a una entidad (también `bulkInsert` y `upsert`).
- **update**: modifica registros existentes.
- **delete**: elimina registros.

**Ver:** [Insert](Insert.md), [Inserción masiva](BulkInsert.md), [Update](Update.md), [Delete](Delete.md)

### DDL {#ddl}

Las sentencias DDL (Data Definition Language) crean, modifican y eliminan estructuras de la base de datos y objetos relacionados:

- **CREATE**: crea objetos nuevos en la base de datos, como tablas e índices.
- **ALTER**: modifica la estructura de objetos existentes, por ejemplo añadiendo, cambiando o eliminando las columnas de una tabla.
- **DROP**: elimina objetos de la base de datos.

Las consultas DDL no se escriben: λORM las genera y las ejecuta cuando se usan los comandos de sincronización del esquema.

**Ver:** [Push](../schema/SchemaSynchronization-Push.md), [Pull](../schema/SchemaSynchronization-Pull.md), [Fetch](../schema/SchemaSynchronization-Fetch.md), [Introspect](../schema/SchemaSynchronization-Introspect.md), [Incorporate](../schema/SchemaSynchronization-Incorporate.md)

## Ejemplo {#example}

La siguiente consulta lee los países de una región, con sus estados cuyo nombre empieza por "F". Devuelve el nombre, la subregión y la posición de cada país, 3 países por página:

```typescript
Countries
	.filter(p => p.region == region)
	.map(p => [p.name, p.subregion, p.latitude, p.longitude]) // properties of the country
	.include(p => p.states.filter(p => substr(p.name, 1, 1) == "F") // states starting with 'F'
		.map(p => [p.name, p.latitude, p.longitude])
	)
	.page(1, 3) // first page, 3 countries per page
```

En este esquema, `Countries` está en una fuente MySQL y `States` en una fuente PostgreSQL (ver [Stage con varias fuentes](../schema/SchemaExample-StageMultiplesSources.md)). λORM ejecuta una sentencia por fuente:

```sql
-- MySQL: the countries of the region, first page of 3 records
SELECT c.name AS name, c.subregion AS subregion, c.latitude AS latitude, c.longitude AS longitude, c.iso3 AS `__iso3`
FROM Countries c
WHERE c.region = ?
ORDER BY c.name asc
LIMIT 0,3

-- PostgreSQL: the states starting with 'F' of the countries read above
SELECT s.NAME AS "name", s.LATITUDE AS "latitude", s.LONGITUDE AS "longitude", s.COUNTRY_CODE AS "LambdaOrmParentId"
FROM TBL_STATES s
WHERE SUBSTR(s.NAME,1,1) = 'F'
  AND s.COUNTRY_CODE IN (?)
```

Después, los estados se asocian a su país en memoria, de modo que cada país del resultado tiene un array `states`.
