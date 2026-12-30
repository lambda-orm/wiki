# Repositories and typed queries {#repositories}

A query as text runs as it is ([Queries](Queries.md)). With the code that `dgw build -l rust` writes, a program also
has the types of its entities, a repository per entity and the metamodel for queries checked by the compiler.
Everything ends as the same text of λORM, run by the gateway with the permissions of the credential.

## dgw build -l rust {#build}

[`dgw`](../cli/index.md) asks the gateway for the code of the schema (the action `sourceCode.write`, gateway ≥ 9.6) and
writes it:

```sh
dgw build -l rust --out src/domain
```

```text
country_repository.rs  mod.rs  model.rs  state_repository.rs
```

| Flag | |
| --- | --- |
| `-l`, `--language rust` | the language |
| `-O`, `--out <folder>` | where to write the code: a module of the crate (`src/domain` → `mod domain;` in `main.rs`) |
| `-m`, `--model` / `-r`, `--repositories` | only the model (`model.rs`) or only the repositories; both when neither is given |
| `--view <view.role>` | the domain of that role: the code has only what the role sees, and its repositories use that view |
| `--all-roles` | each role of `--view` in its own folder |
| `--write` | also write it in the workspace of the schema, in the gateway |

`model.rs` and `mod.rs` are rewritten on each build; a repository is written only when it isn't there: it is yours to
add methods to. The same from a program: `AdminClient::build` ([Administration](Admin.md#build)). The crate that uses
it needs `serde` (with `derive`) besides the client.

## The generated code {#generated}

`model.rs` has, per entity, a struct named in the singular, with serde, and its **metamodel**, named as the entity:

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

- Every field is an `Option`, so that a value not set is not sent: `Country { name: Some("Argentina".into()),
  ..Default::default() }`. A relation to many is `Option<Vec<T>>`; a relation to one, `Option<Box<T>>`.
- Types: `integer` → `i64`, `decimal` → `f64`, `boolean` → `bool`, texts and dates → `String`, others →
  `serde_json::Value`. The names are in snake case (`country_code`, serde renames them); a reserved word is `r#type`.
- The enums are modules with a constant per value (`pub mod status { pub const ACTIVE: &str = "active"; }`).
- When the entity is named as its type (an entity `Data`), the metamodel is `<Name>Meta`.

`country_repository.rs`: the repository of the entity, on `Repository<T>` of the client (through `Deref`):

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

`mod.rs` declares `model` and the repositories.

## Repositories {#repository}

```rust
pub fn new(client: &Client, name: &str, options: RepositoryOptions) -> Repository<T>
```

`CountryRepository::new(&client)` is `Repository::<Country>::new(&client, "Countries", …)`; a repository can also be
made without generated code, for any `T: Serialize + DeserializeOwned`. `RepositoryOptions { stage, view }` is where its
queries run (`None`: those of the connection). `repository.name` is the name of the entity, `repository.client()` its
connection.

| Method | |
| --- | --- |
| `insert(&entity, include) -> Result<Value>` | inserts an entity (with the relations of `include`): what λORM answers, its keys |
| `bulk_insert(&[entity], include) -> Result<Value>` | inserts several |
| `update(&entity, include) -> Result<i64>` | updates an entity by its key: the rows |
| `merge(&entity, include) -> Result<i64>`, `bulk_merge(&[entity], include)` | updates, or inserts what isn't there |
| `upsert(&entity, include) -> Result<i64>` | inserts or updates: the rows |
| `delete(&entity, include) -> Result<i64>`, `bulk_delete(&[entity], include)` | deletes by the keys; `bulk_delete` answers the number of rows deleted (`i64`; gateway ≥ 9.38.7) |
| `list(data) -> Result<Vec<T>>` | every entity, read into `T` |
| `execute(query, data)`, `execute_as::<R>(query, data)` | a query given after the name of the entity: `.filter(p => p.id == id)` |
| `query() -> Query<T>` | a query by its clauses ([below](#query)) |
| `run`, `fetch`, `fetch_as::<_, R>`, `count` | a [typed query](#typed) |

`include` is a slice of relations as λORM writes them: `&["p => p.states"]`, or `&[]` for none.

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

More on repositories: [Repositories](../../usage/Repository.md).

## Queries of a repository {#query}

`query()` builds a query of the entity by its clauses, each one a text of λORM, in the order of λORM: `filter`,
`include`, `having`, `map`, `sort`, `page`. It runs with an action:

| Action | |
| --- | --- |
| `list(data) -> Result<Vec<T>>` | its rows, read into `T` |
| `first(data) -> Result<Option<T>>` | the first row, `None` when there is none |
| `execute(data) -> Result<Value>` | its result as it comes |
| `execute_as::<R>(data) -> Result<R>` | its result read into a type of its own: the rows of a `map` |
| `delete_all(data) -> Result<i64>` | deletes the rows of its `filter`: how many |
| `update_all(set, data) -> Result<i64>` | sets what `set` says in the rows of its `filter`: `"p => { name: concat(p.name, '!') }"` |
| `insert(&entity)`, `bulk_insert(&[entity])` | inserts with the relations of its `include` |
| `text() -> String` | the query of λORM it runs |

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

## Typed queries {#typed}

The module `typed` is the expression builder of λORM, the same API as in the engine of the gateway, for the queries
the gateway runs. The metamodel of `model.rs` has the properties and relations of each entity as constants: a
comparison between different types, or a field of another entity in a filter, doesn't compile. Every value it meets
goes to the data of the query as a variable (`_v1`, `_v2`…), never into its text; `var("name")` is a variable of the
data given when it runs.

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

A repository runs them:

| Method | |
| --- | --- |
| `run(&query, data) -> Result<Value>` | its result as it comes |
| `fetch(&query, data) -> Result<Vec<T>>` | its rows into `T` |
| `fetch_as::<_, R>(&query, data) -> Result<R>` | its result into `R`, the shape of its `map` |
| `count(&query, data) -> Result<i64>` | a write (`delete_all`, `update_all`…): the rows |

The trait `Entity` (bring it into scope with `use lambdaorm_gateway::typed::Entity`) starts a query on the metamodel:
`query()`, `filter`, `map`, `map_one`, `include`, `sort`, `first`, `last`, `distinct`, and the writes `insert`,
`bulk_insert`, `update`, `update_set(select)`, `update_all(select)`, `upsert`, `merge`, `bulk_merge`, `delete`,
`delete_all`, `bulk_delete`. A `Query<E>` goes on with `filter`, `having`, `map`, `map_one`, `distinct`, `first`,
`last`, `sort([…])`, `include([…])`, `page(page, records)`, and `build()` gives its `QueryExpr`: `text()`, `values()`
(the values it met) and `data(data)` (the data it runs with).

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

// an include with its own clauses
let query = Countries::filter(Countries::ISO3.eq("ARG"))
    .include([Countries::STATES.with(|s| s.filter(States::NAME.starts_with("B")).sort([States::NAME.asc()]))]);

let deleted = states.count(&States::delete_all(), ()).await?;
```

### The expressions {#expressions}

| | |
| --- | --- |
| `Field<E, T>`, `Expr<T>` | `eq`, `ne`, `gt`, `ge`, `lt`, `le`, `is_in([…])`, `between(from, to)`, `is_null`, `nvl(other)`, `asc`, `desc` |
| `String` fields and expressions | `like`, `includes`, `starts_with`, `ends_with`; expressions also `lower`, `upper` |
| `Expr<bool>` | `and`, `or`, `not`, and the operators `&`, `\|`, `!` |
| numbers (`i64`, `f64`) | `+`, `-`, `*`, `/` |
| functions | `var::<T>(name)`, `null::<T>()`, `count(x)`, `sum(x)`, `avg(x)`, `max(x)`, `min(x)` |
| `Relation<E, R>` | `field(R::X)` (a field of the related entity: `p.category.name`), `with(\|q\| …)` (an include with its own clauses), `.into()` (a plain include) |
| `select()` | `field(F)`, `named(name, expr)`, `set(F, value)` (for an update) |

A value of Rust (`&str`, `String`, `i64`, `i32`, `u32`, `f64`, `bool`, `serde_json::Value`) is accepted where an
expression of its type is. More, for every client: [Typed queries](../../usage/TypedQueries.md).
