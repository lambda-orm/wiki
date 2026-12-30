# Repositorios {#repositories}

Un repositorio está asociado a una entidad y tiene métodos para consultarla y modificarla sin escribir la consulta
completa. Cada método es una consulta de λORM que la gateway ejecuta con los permisos de la credencial.

## Generar los repositorios {#generating-repositories}

[`dgw build`](../clients/cli/index.md) pide a la gateway el código del schema en el lenguaje de un cliente: el modelo (una
clase o un struct por entidad) y un repositorio por entidad.

```sh
dgw build --out src/northwind/domain                                   # Node.js: model.ts, repositoryProduct.ts, …
dgw build -l java --out src/main/java/northwind/domain                 # Java: Product.java, ProductRepository.java, …
dgw build -l csharp --out Domain                                       # also kotlin, python, go, rust
```

El modelo se reescribe en cada build; un repositorio es suyo una vez escrito (con `--write`, la gateway los guarda
también en el workspace, y escribe un repositorio solo si no está), así que puede agregarle sus propios métodos. En
Node.js:

```typescript
import { Repository, DataGatewayClient, RepositoryOptions } from '@lambdaorm/data-gateway-client-node'
import { Product, QryProduct } from './model'
export class ProductRepository extends Repository<Product, QryProduct> {
	constructor (client: DataGatewayClient, options: RepositoryOptions = {}) {
		super('Products', client, options)
	}
	// Add your code here
}
```

Las opciones de un repositorio son el `stage` y la [vista](../schema/Views.md) de sus consultas. Con
`dgw build --view <vista.rol>`, el código es el de ese [rol](../schema/Roles.md): las entidades que ve, y la vista como
valor por defecto de cada constructor; el repositorio de una entidad que el rol solo lee es un `ReadRepository`
(`list`, `distinct`, `first`, `last`, `query`), y el de una que solo escribe un `WriteRepository` (`insert`,
`bulkInsert`, `update`, `delete`).

## Ejemplo {#example}

En Node.js, el repositorio sobre la conexión a la gateway; las lambdas están tipadas por el modelo, y los nombres que no
son de la entidad (`country`) son variables cuyos valores van en los datos:

```typescript
import { connect, max, desc } from '@lambdaorm/data-gateway-client-node'
import { ProductRepository } from './northwind/domain/repositoryProduct'

declare const country: string

const client = await connect('http://localhost:9291/lab', { apiKey: process.env.LAB_API_KEY })
try {
	const products = new ProductRepository(client)
	const result = await products.query()
		.filter(p => (p.price > 5 && p.supplier.country == country) || (p.inStock < 3))
		.having(p => max(p.price) > 50)
		.map(p => ({ category: p.category.name, largestPrice: max(p.price) }))
		.sort(p => desc(p.largestPrice))
		.execute({ country: 'USA' })
	console.log(JSON.stringify(result, null, 2))
} finally {
	await client.close()
}
```

En Java, los repositorios de `dgw build -l java` leen las filas en las clases del modelo:

```java
try (GatewayClient client = GatewayClient.connect("http://localhost:9291/lab", options)) {
	CountryRepository countries = new CountryRepository(client);
	countries.insert(new Country().setName("Argentina").setIso3("ARG"), "p => p.states");
	Country argentina = countries.query().filter("p => p.iso3 == iso3").include("p => p.states").first(Map.of("iso3", "ARG"));
	argentina.setName("Argentina!");
	countries.update(argentina);
	List<Country> all = countries.list();
}
```

Los repositorios de [C#](../clients/csharp/index.md), [Python](../clients/python/index.md), [Go](../clients/go/index.md) y
[Rust](../clients/rust/index.md) tienen los mismos métodos, con los nombres de su lenguaje. Una consulta de un repositorio
también se puede escribir con el metamodelo de la entidad, comprobada por el compilador: ver
[Consultas tipadas](TypedQueries.md).

## Métodos {#methods}

| Método | Descripción |
| :-- | :-- |
| `insert(entity, include?)` | Inserta un registro (y, con `include`, sus registros relacionados). |
| `bulkInsert(entities, include?)` | Inserta varios registros. |
| `update(entity, include?)` | Actualiza un registro. |
| `updateAll(data, map, filter?, include?)` | Actualiza todos los registros que cumplen el filtro (o todos los de la entidad). |
| `merge(entity, include?)` | Inserta o actualiza un registro. |
| `upsert(entity, include?)` | Inserta un registro, o lo actualiza si existe uno con la misma clave primaria ([upsert](../queries/Insert.md#upsert)). |
| `bulkMerge(entities, include?)` | Inserta o actualiza varios registros. |
| `delete(entity, include?)` | Borra un registro. |
| `bulkDelete(entities, include?)` | Borra varios registros por su clave primaria, y devuelve cuántos ([bulkDelete](../queries/Delete.md#delete-a-list)). |
| `deleteAll(data, filter?, include?)` | Borra todos los registros que cumplen el filtro (o todos los de la entidad). |
| `list(data, filter?, include?)` | Devuelve los registros que cumplen el filtro. |
| `distinct(data, filter?, include?)` | Devuelve los registros distintos que cumplen el filtro. |
| `first(data, filter?, include?)` | Devuelve el primer registro, o `null`. |
| `last(data, filter?, include?)` | Devuelve el último registro, o `null`. |
| `query()` | Empieza una consulta sobre la entidad (`filter`, `include`, `having`, `map`, `sort`, `page`, …), que se ejecuta con `execute(data)`. |
| `execute(query, data?)` | Ejecuta un texto de consulta agregado a la entidad, por ejemplo `.filter(p => p.id == id)`. |

`data` tiene los valores de las variables que usan `filter` y `map`. Estos son los nombres de Node.js; en Java un filtro
o un include es un texto (`"p => p.iso3 == iso3"`), y cada página de cliente tiene los suyos.

## Labs {#labs}

- `03-repository`: insertar una entidad con sus relaciones, obtenerla, actualizarla y borrarla con un repositorio.
- `04-repository-query`: consultas construidas desde un repositorio por sus cláusulas.

Los dos en cada cliente: por ejemplo [node/03-repository](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/03-repository),
[java/03-repository](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/03-repository) y
[node/04-repository-query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/04-repository-query).
Ver [Labs](../labs/index.md#clients).
