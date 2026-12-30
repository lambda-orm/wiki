# Repositórios e consultas tipadas {#repositories}

Uma consulta como texto roda como está ([Consultas](Queries.md)). Com o código que o `dgw build -l rust` escreve, um
programa tem também os tipos das suas entidades, um repositório por entidade e o metamodelo para consultas que o
compilador verifica. Tudo termina como o mesmo texto de λORM, executado pelo gateway com as permissões da credencial.

## dgw build -l rust {#build}

[`dgw`](../cli/index.md) pede ao gateway o código do schema (a ação `sourceCode.write`, gateway ≥ 9.6) e o
escreve:

```sh
dgw build -l rust --out src/domain
```

```text
country_repository.rs  mod.rs  model.rs  state_repository.rs
```

| Flag | |
| --- | --- |
| `-l`, `--language rust` | a linguagem |
| `-O`, `--out <pasta>` | onde escrever o código: um módulo do crate (`src/domain` → `mod domain;` em `main.rs`) |
| `-m`, `--model` / `-r`, `--repositories` | só o modelo (`model.rs`) ou só os repositórios; ambos quando nenhum é dado |
| `--view <view.role>` | o domínio desse papel: o código tem só o que o papel vê, e seus repositórios usam essa view |
| `--all-roles` | cada papel de `--view` na sua própria pasta |
| `--write` | também o escreve no workspace do schema, no gateway |

`model.rs` e `mod.rs` são reescritos a cada build; um repositório só é escrito quando não está lá: é seu para
acrescentar métodos. O mesmo a partir de um programa: `AdminClient::build` ([Administração](Admin.md#build)). O crate
que o usa precisa de `serde` (com `derive`) além do cliente.

## O código gerado {#generated}

`model.rs` tem, por entidade, um struct com nome no singular, com serde, e seu **metamodelo**, com o nome da entidade:

```rust
use lambdaorm_gateway::typed::{Entity, Field, Relation};
use serde::{Deserialize, Serialize};

/// An entity of Countries.
#[derive(Clone, Debug, Default, Serialize, Deserialize)]
pub struct Country {
    #[serde(rename = "name", default, skip_serializing_if = "Option::is_none")]
    pub name: Option<String>,
    #[serde(rename = "iso3", default, skip_serializing_if = "Option::is_none")]
    pub iso3: Option<String>,
    #[serde(rename = "states", default, skip_serializing_if = "Option::is_none")]
    pub states: Option<Vec<State>>,
}

/// The metamodel of Countries for typed queries: `Countries::filter(…)`.
#[derive(Debug, Clone, Copy)]
pub struct Countries;

impl Entity for Countries {
    const NAME: &'static str = "Countries";
}

impl Countries {
    pub const NAME: Field<Countries, String> = Field::new("name");
    pub const ISO3: Field<Countries, String> = Field::new("iso3");
    pub const STATES: Relation<Countries, States> = Relation::new("states");
}
```

- Cada campo é um `Option`, para que um valor não atribuído não seja enviado: `Country { name: Some("Argentina".into()),
  ..Default::default() }`. Uma relação para muitos é `Option<Vec<T>>`; uma relação para um, `Option<Box<T>>`.
- Tipos: `integer` → `i64`, `decimal` → `f64`, `boolean` → `bool`, textos e datas → `String`, outros →
  `serde_json::Value`. Os nomes ficam em snake case (`country_code`, o serde os renomeia); uma palavra reservada vira
  `r#type`.
- Os enums são módulos com uma constante por valor (`pub mod status { pub const ACTIVE: &str = "active"; }`).
- Quando a entidade tem o mesmo nome do seu tipo (uma entidade `Data`), o metamodelo é `<Name>Meta`.

`country_repository.rs`: o repositório da entidade, sobre `Repository<T>` do cliente (por `Deref`):

```rust
use lambdaorm_gateway::{Client, Repository, RepositoryOptions};

use super::model::Country;

/// The repository of Countries: its methods and queries (dgw build doesn't rewrite it).
pub struct CountryRepository(Repository<Country>);

impl CountryRepository {
    /// The repository of Countries on a connection to the gateway
    pub fn new(client: &Client) -> Self {
        Self(Repository::new(client, "Countries", RepositoryOptions::default()))
    }
}

impl std::ops::Deref for CountryRepository {
    type Target = Repository<Country>;

    fn deref(&self) -> &Repository<Country> {
        &self.0
    }
}
```

`mod.rs` declara `model` e os repositórios.

## Repositórios {#repository}

```rust
pub fn new(client: &Client, name: &str, options: RepositoryOptions) -> Repository<T>
```

`CountryRepository::new(&client)` é `Repository::<Country>::new(&client, "Countries", …)`; um repositório também pode
ser criado sem código gerado, para qualquer `T: Serialize + DeserializeOwned`. `RepositoryOptions { stage, view }` é
onde suas consultas rodam (`None`: os da conexão). `repository.name` é o nome da entidade, `repository.client()` sua
conexão.

| Método | |
| --- | --- |
| `insert(&entity, include) -> Result<Value>` | insere uma entidade (com as relações de `include`): o que o λORM responde, suas chaves |
| `bulk_insert(&[entity], include) -> Result<Value>` | insere várias |
| `update(&entity, include) -> Result<i64>` | atualiza uma entidade pela chave: as linhas |
| `merge(&entity, include) -> Result<i64>`, `bulk_merge(&[entity], include)` | atualiza, ou insere o que não está |
| `upsert(&entity, include) -> Result<i64>` | insere ou atualiza: as linhas |
| `delete(&entity, include) -> Result<i64>`, `bulk_delete(&[entity], include)` | apaga pelas chaves; `bulk_delete` responde o número de linhas apagadas (`i64`; gateway ≥ 9.38.7) |
| `list(data) -> Result<Vec<T>>` | todas as entidades, lidas em `T` |
| `execute(query, data)`, `execute_as::<R>(query, data)` | uma consulta dada depois do nome da entidade: `.filter(p => p.id == id)` |
| `query() -> Query<T>` | uma consulta por suas cláusulas ([abaixo](#query)) |
| `run`, `fetch`, `fetch_as::<_, R>`, `count` | uma [consulta tipada](#typed) |

`include` é um slice de relações como o λORM as escreve: `&["p => p.states"]`, ou `&[]` para nenhuma.

```rust
let countries = CountryRepository::new(&client);
let state = |id: i64, name: &str| State { id: Some(id), name: Some(name.to_string()), ..Default::default() };
let country = Country {
    name: Some("Argentina".to_string()),
    iso3: Some("ARG".to_string()),
    states: Some(vec![state(1, "Bs As"), state(2, "Cordoba")]),
};
countries.insert(&country, &["p => p.states"]).await?;
let all = countries.list(()).await?;
```

Mais sobre repositórios: [Repositórios](../../usage/Repository.md).

## Consultas de um repositório {#query}

`query()` constrói uma consulta da entidade por suas cláusulas, cada uma um texto de λORM, na ordem do λORM: `filter`,
`include`, `having`, `map`, `sort`, `page`. Roda com uma ação:

| Ação | |
| --- | --- |
| `list(data) -> Result<Vec<T>>` | suas linhas, lidas em `T` |
| `first(data) -> Result<Option<T>>` | a primeira linha, `None` quando não há |
| `execute(data) -> Result<Value>` | seu resultado como vem |
| `execute_as::<R>(data) -> Result<R>` | seu resultado lido num tipo próprio: as linhas de um `map` |
| `delete_all(data) -> Result<i64>` | apaga as linhas do seu `filter`: quantas |
| `update_all(set, data) -> Result<i64>` | atribui o que `set` diz nas linhas do seu `filter`: `"p => { name: concat(p.name, '!') }"` |
| `insert(&entity)`, `bulk_insert(&[entity])` | insere com as relações do seu `include` |
| `text() -> String` | a consulta de λORM que executa |

```rust
let argentina = countries
    .query()
    .filter("p => p.iso3 == iso3")
    .include("p => p.states.filter(s => s.name.startsWith('B'))")
    .first(json!({ "iso3": "ARG" }))
    .await?;

#[derive(Deserialize)]
struct Row {
    country: String,
    code: String,
}
let query = countries.query().filter("p => p.name.startsWith(letter)").map("p => { country: p.name, code: p.iso3 }").sort("p => p.country");
println!("{}", query.text());
let rows: Vec<Row> = query.execute_as(json!({ "letter": "A" })).await?;
```

## Consultas tipadas {#typed}

O módulo `typed` é o construtor de expressões do λORM, a mesma API que no motor do gateway, para as consultas que o
gateway executa. O metamodelo de `model.rs` tem as propriedades e relações de cada entidade como constantes: uma
comparação entre tipos diferentes, ou um campo de outra entidade num filtro, não compila. Cada valor que encontra vai
para os dados da consulta como uma variável (`_v1`, `_v2`…), nunca para o seu texto; `var("name")` é uma variável dos
dados dados ao executá-la.

```rust
use lambdaorm_gateway::typed::{count, select, var, Entity};

let rows = products
    .fetch(
        &Products::filter(Products::PRICE.gt(var("min")) & Products::CATEGORY.field(Categories::NAME).eq("Beverages"))
            .include([Products::CATEGORY.into()])
            .sort([Products::PRICE.desc()])
            .page(1, 20),
        json!({ "min": 10.0 }),
    )
    .await?;
// Products.filter(p => ((p.price > min) && (p.category.name == _v1))).include(p => p.category)…
```

Um repositório as executa:

| Método | |
| --- | --- |
| `run(&query, data) -> Result<Value>` | seu resultado como vem |
| `fetch(&query, data) -> Result<Vec<T>>` | suas linhas em `T` |
| `fetch_as::<_, R>(&query, data) -> Result<R>` | seu resultado em `R`, a forma do seu `map` |
| `count(&query, data) -> Result<i64>` | uma escrita (`delete_all`, `update_all`…): as linhas |

O trait `Entity` (traga-o ao escopo com `use lambdaorm_gateway::typed::Entity`) começa uma consulta sobre o
metamodelo:
`query()`, `filter`, `map`, `map_one`, `include`, `sort`, `first`, `last`, `distinct`, e as escritas `insert`,
`bulk_insert`, `update`, `update_set(select)`, `update_all(select)`, `upsert`, `merge`, `bulk_merge`, `delete`,
`delete_all`, `bulk_delete`. Uma `Query<E>` continua com `filter`, `having`, `map`, `map_one`, `distinct`, `first`,
`last`, `sort([…])`, `include([…])`, `page(page, records)`, e `build()` dá seu `QueryExpr`: `text()`, `values()` (os
valores que encontrou) e `data(data)` (os dados com que roda).

```rust
#[derive(Deserialize)]
struct Total {
    country: String,
    states: i64,
}
let many = States::map(select().named("country", States::COUNTRY.field(Countries::NAME)).named("states", count(States::ID)))
    .having(count(States::ID).gt(30))
    .sort([States::COUNTRY.field(Countries::NAME).asc()]);
println!("{}", many.build().text());
let totals: Vec<Total> = states.fetch_as(&many, ()).await?;

// um include com suas próprias cláusulas
let query = Countries::filter(Countries::ISO3.eq("ARG"))
    .include([Countries::STATES.with(|s| s.filter(States::NAME.starts_with("B")).sort([States::NAME.asc()]))]);

let deleted = states.count(&States::delete_all(), ()).await?;
```

### As expressões {#expressions}

| | |
| --- | --- |
| `Field<E, T>`, `Expr<T>` | `eq`, `ne`, `gt`, `ge`, `lt`, `le`, `is_in([…])`, `between(from, to)`, `is_null`, `nvl(other)`, `asc`, `desc` |
| campos e expressões `String` | `like`, `includes`, `starts_with`, `ends_with`; as expressões também `lower`, `upper` |
| `Expr<bool>` | `and`, `or`, `not`, e os operadores `&`, `\|`, `!` |
| números (`i64`, `f64`) | `+`, `-`, `*`, `/` |
| funções | `var::<T>(name)`, `null::<T>()`, `count(x)`, `sum(x)`, `avg(x)`, `max(x)`, `min(x)` |
| `Relation<E, R>` | `field(R::X)` (um campo da entidade relacionada: `p.category.name`), `with(\|q\| …)` (um include com suas próprias cláusulas), `.into()` (um include simples) |
| `select()` | `field(F)`, `named(name, expr)`, `set(F, value)` (para um update) |

Um valor de Rust (`&str`, `String`, `i64`, `i32`, `u32`, `f64`, `bool`, `serde_json::Value`) é aceito onde vai uma
expressão do seu tipo. Mais, para todos os clientes: [Consultas tipadas](../../usage/TypedQueries.md).
