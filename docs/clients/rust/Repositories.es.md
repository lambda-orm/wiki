# Repositorios y consultas tipadas {#repositories}

Una consulta como texto se ejecuta tal cual ([Consultas](Queries.md)). Con el código que escribe `dgw build -l rust`, un
programa tiene además los tipos de sus entidades, un repositorio por entidad y el metamodelo para consultas que comprueba
el compilador. Todo termina como el mismo texto de λORM, que el gateway ejecuta con los permisos de la credencial.

## dgw build -l rust {#build}

[`dgw`](../cli/index.md) pide al gateway el código del esquema (la acción `sourceCode.write`, gateway ≥ 9.6) y lo
escribe:

```sh
dgw build -l rust --out src/domain
```

```text
country_repository.rs  mod.rs  model.rs  state_repository.rs
```

| Flag | |
| --- | --- |
| `-l`, `--language rust` | el lenguaje |
| `-O`, `--out <carpeta>` | dónde escribir el código: un módulo del crate (`src/domain` → `mod domain;` en `main.rs`) |
| `-m`, `--model` / `-r`, `--repositories` | solo el modelo (`model.rs`) o solo los repositorios; ambos si no se da ninguno |
| `--view <view.role>` | el dominio de ese rol: el código tiene solo lo que ve el rol, y sus repositorios usan esa vista |
| `--all-roles` | cada rol de `--view` en su propia carpeta |
| `--write` | también lo escribe en el workspace del esquema, en el gateway |

`model.rs` y `mod.rs` se reescriben en cada build; un repositorio se escribe solo si no está: es suyo para añadirle
métodos. Lo mismo desde un programa: `AdminClient::build` ([Administración](Admin.md#build)). El crate que lo usa
necesita `serde` (con `derive`) además del cliente.

## El código generado {#generated}

`model.rs` tiene, por entidad, un struct con el nombre en singular, con serde, y su **metamodelo**, con el nombre de la
entidad:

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

- Cada campo es un `Option`, para que un valor sin asignar no se envíe: `Country { name: Some("Argentina".into()),
  ..Default::default() }`. Una relación a muchos es `Option<Vec<T>>`; una relación a uno, `Option<Box<T>>`.
- Tipos: `integer` → `i64`, `decimal` → `f64`, `boolean` → `bool`, textos y fechas → `String`, otros →
  `serde_json::Value`. Los nombres van en snake case (`country_code`, serde los renombra); una palabra reservada es
  `r#type`.
- Los enums son módulos con una constante por valor (`pub mod status { pub const ACTIVE: &str = "active"; }`).
- Cuando la entidad se llama como su tipo (una entidad `Data`), el metamodelo es `<Name>Meta`.

`country_repository.rs`: el repositorio de la entidad, sobre `Repository<T>` del cliente (por `Deref`):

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

`mod.rs` declara `model` y los repositorios.

## Repositorios {#repository}

```rust
pub fn new(client: &Client, name: &str, options: RepositoryOptions) -> Repository<T>
```

`CountryRepository::new(&client)` es `Repository::<Country>::new(&client, "Countries", …)`; también se puede crear un
repositorio sin código generado, para cualquier `T: Serialize + DeserializeOwned`. `RepositoryOptions { stage, view }`
es dónde se ejecutan sus consultas (`None`: los de la conexión). `repository.name` es el nombre de la entidad,
`repository.client()` su conexión.

| Método | |
| --- | --- |
| `insert(&entity, include) -> Result<Value>` | inserta una entidad (con las relaciones de `include`): lo que responde λORM, sus claves |
| `bulk_insert(&[entity], include) -> Result<Value>` | inserta varias |
| `update(&entity, include) -> Result<i64>` | actualiza una entidad por su clave: las filas |
| `merge(&entity, include) -> Result<i64>`, `bulk_merge(&[entity], include)` | actualiza, o inserta lo que no está |
| `upsert(&entity, include) -> Result<i64>` | inserta o actualiza: las filas |
| `delete(&entity, include) -> Result<i64>`, `bulk_delete(&[entity], include)` | borra por las claves; `bulk_delete` responde el número de filas borradas (`i64`; gateway ≥ 9.38.7) |
| `list(data) -> Result<Vec<T>>` | todas las entidades, leídas en `T` |
| `execute(query, data)`, `execute_as::<R>(query, data)` | una consulta dada después del nombre de la entidad: `.filter(p => p.id == id)` |
| `query() -> Query<T>` | una consulta por sus cláusulas ([abajo](#query)) |
| `run`, `fetch`, `fetch_as::<_, R>`, `count` | una [consulta tipada](#typed) |

`include` es un slice de relaciones como las escribe λORM: `&["p => p.states"]`, o `&[]` para ninguna.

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

Más sobre repositorios: [Repositorios](../../usage/Repository.md).

## Consultas de un repositorio {#query}

`query()` construye una consulta de la entidad por sus cláusulas, cada una un texto de λORM, en el orden de λORM:
`filter`, `include`, `having`, `map`, `sort`, `page`. Se ejecuta con una acción:

| Acción | |
| --- | --- |
| `list(data) -> Result<Vec<T>>` | sus filas, leídas en `T` |
| `first(data) -> Result<Option<T>>` | la primera fila, `None` si no hay |
| `execute(data) -> Result<Value>` | su resultado tal como llega |
| `execute_as::<R>(data) -> Result<R>` | su resultado leído en un tipo propio: las filas de un `map` |
| `delete_all(data) -> Result<i64>` | borra las filas de su `filter`: cuántas |
| `update_all(set, data) -> Result<i64>` | asigna lo que dice `set` en las filas de su `filter`: `"p => { name: concat(p.name, '!') }"` |
| `insert(&entity)`, `bulk_insert(&[entity])` | inserta con las relaciones de su `include` |
| `text() -> String` | la consulta de λORM que ejecuta |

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

El módulo `typed` es el constructor de expresiones de λORM, la misma API que en el motor del gateway, para las
consultas que ejecuta el gateway. El metamodelo de `model.rs` tiene las propiedades y relaciones de cada entidad como
constantes: una comparación entre tipos distintos, o un campo de otra entidad en un filtro, no compila. Cada valor que
encuentra va a los datos de la consulta como una variable (`_v1`, `_v2`…), nunca a su texto; `var("name")` es una
variable de los datos dados al ejecutarla.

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

Un repositorio las ejecuta:

| Método | |
| --- | --- |
| `run(&query, data) -> Result<Value>` | su resultado tal como llega |
| `fetch(&query, data) -> Result<Vec<T>>` | sus filas en `T` |
| `fetch_as::<_, R>(&query, data) -> Result<R>` | su resultado en `R`, la forma de su `map` |
| `count(&query, data) -> Result<i64>` | una escritura (`delete_all`, `update_all`…): las filas |

El trait `Entity` (tráigalo al ámbito con `use lambdaorm_gateway::typed::Entity`) empieza una consulta sobre el
metamodelo:
`query()`, `filter`, `map`, `map_one`, `include`, `sort`, `first`, `last`, `distinct`, y las escrituras `insert`,
`bulk_insert`, `update`, `update_set(select)`, `update_all(select)`, `upsert`, `merge`, `bulk_merge`, `delete`,
`delete_all`, `bulk_delete`. Una `Query<E>` sigue con `filter`, `having`, `map`, `map_one`, `distinct`, `first`,
`last`, `sort([…])`, `include([…])`, `page(page, records)`, y `build()` da su `QueryExpr`: `text()`, `values()` (los
valores que encontró) y `data(data)` (los datos con los que se ejecuta).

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

// un include con sus propias cláusulas
let query = Countries::filter(Countries::ISO3.eq("ARG"))
    .include([Countries::STATES.with(|s| s.filter(States::NAME.starts_with("B")).sort([States::NAME.asc()]))]);

let deleted = states.count(&States::delete_all(), ()).await?;
```

### Las expresiones {#expressions}

| | |
| --- | --- |
| `Field<E, T>`, `Expr<T>` | `eq`, `ne`, `gt`, `ge`, `lt`, `le`, `is_in([…])`, `between(from, to)`, `is_null`, `nvl(other)`, `asc`, `desc` |
| campos y expresiones `String` | `like`, `includes`, `starts_with`, `ends_with`; las expresiones también `lower`, `upper` |
| `Expr<bool>` | `and`, `or`, `not`, y los operadores `&`, `\|`, `!` |
| números (`i64`, `f64`) | `+`, `-`, `*`, `/` |
| funciones | `var::<T>(name)`, `null::<T>()`, `count(x)`, `sum(x)`, `avg(x)`, `max(x)`, `min(x)` |
| `Relation<E, R>` | `field(R::X)` (un campo de la entidad relacionada: `p.category.name`), `with(\|q\| …)` (un include con sus propias cláusulas), `.into()` (un include simple) |
| `select()` | `field(F)`, `named(name, expr)`, `set(F, value)` (para un update) |

Un valor de Rust (`&str`, `String`, `i64`, `i32`, `u32`, `f64`, `bool`, `serde_json::Value`) se acepta donde va una
expresión de su tipo. Más, para todos los clientes: [Consultas tipadas](../../usage/TypedQueries.md).
