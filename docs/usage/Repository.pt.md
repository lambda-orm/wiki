# Repositórios {#repositories}

Um repositório está associado a uma entidade e tem métodos para consultá-la e modificá-la sem escrever a consulta
inteira. Cada método é uma consulta do λORM que o gateway executa com as permissões da credencial.

## Gerar os repositórios {#generating-repositories}

O [`dgw build`](../clients/cli/index.md) pede ao gateway o código do schema na linguagem de um cliente: o modelo (uma classe
ou um struct por entidade) e um repositório por entidade.

```sh
dgw build --out src/northwind/domain                                   # Node.js: model.ts, repositoryProduct.ts, …
dgw build -l java --out src/main/java/northwind/domain                 # Java: Product.java, ProductRepository.java, …
dgw build -l csharp --out Domain                                       # also kotlin, python, go, rust
```

O modelo é reescrito a cada build; um repositório é seu depois de escrito (com `--write`, o gateway os guarda também no
workspace, e escreve um repositório só se ele não existir), então você pode acrescentar seus próprios métodos. Em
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

As opções de um repositório são o `stage` e a [view](../schema/Views.md) das suas consultas. Com
`dgw build --view <view.papel>`, o código é o desse [papel](../schema/Roles.md): as entidades que ele vê, e a view como
padrão de cada construtor; o repositório de uma entidade que o papel só lê é um `ReadRepository` (`list`, `distinct`,
`first`, `last`, `query`), e o de uma que ele só escreve um `WriteRepository` (`insert`, `bulkInsert`, `update`,
`delete`).

## Exemplo {#example}

Em Node.js, o repositório sobre a conexão com o gateway; as lambdas são tipadas pelo modelo, e os nomes que não são da
entidade (`country`) são variáveis cujos valores vão nos dados:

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

Em Java, os repositórios do `dgw build -l java` leem as linhas nas classes do modelo:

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

Os repositórios de [C#](../clients/csharp/index.md), [Python](../clients/python/index.md), [Go](../clients/go/index.md) e
[Rust](../clients/rust/index.md) têm os mesmos métodos, com os nomes da sua linguagem. Uma consulta de um repositório também
pode ser escrita com o metamodelo da entidade, verificada pelo compilador: veja [Consultas tipadas](TypedQueries.md).

## Métodos {#methods}

| Método | Descrição |
| :-- | :-- |
| `insert(entity, include?)` | Insere um registro (e, com `include`, seus registros relacionados). |
| `bulkInsert(entities, include?)` | Insere vários registros. |
| `update(entity, include?)` | Atualiza um registro. |
| `updateAll(data, map, filter?, include?)` | Atualiza todos os registros que atendem ao filtro (ou todos os da entidade). |
| `merge(entity, include?)` | Insere ou atualiza um registro. |
| `upsert(entity, include?)` | Insere um registro, ou o atualiza se existir um com a mesma chave primária ([upsert](../queries/Insert.md#upsert)). |
| `bulkMerge(entities, include?)` | Insere ou atualiza vários registros. |
| `delete(entity, include?)` | Apaga um registro. |
| `bulkDelete(entities, include?)` | Apaga vários registros pela sua chave primária, e retorna quantos ([bulkDelete](../queries/Delete.md#delete-a-list)). |
| `deleteAll(data, filter?, include?)` | Apaga todos os registros que atendem ao filtro (ou todos os da entidade). |
| `list(data, filter?, include?)` | Retorna os registros que atendem ao filtro. |
| `distinct(data, filter?, include?)` | Retorna os registros distintos que atendem ao filtro. |
| `first(data, filter?, include?)` | Retorna o primeiro registro, ou `null`. |
| `last(data, filter?, include?)` | Retorna o último registro, ou `null`. |
| `query()` | Inicia uma consulta sobre a entidade (`filter`, `include`, `having`, `map`, `sort`, `page`, …), executada com `execute(data)`. |
| `execute(query, data?)` | Executa um texto de consulta acrescentado à entidade, por exemplo `.filter(p => p.id == id)`. |

`data` tem os valores das variáveis usadas por `filter` e `map`. Estes são os nomes do Node.js; em Java um filtro ou um
include é um texto (`"p => p.iso3 == iso3"`), e cada página de cliente tem os seus.

## Labs {#labs}

- `03-repository`: inserir uma entidade com suas relações, obtê-la, atualizá-la e apagá-la com um repositório.
- `04-repository-query`: consultas construídas a partir de um repositório por suas cláusulas.

Os dois em cada cliente: por exemplo [node/03-repository](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/03-repository),
[java/03-repository](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/03-repository) e
[node/04-repository-query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/04-repository-query).
Veja [Labs](../labs/index.md#clients).
