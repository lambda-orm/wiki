# Repositories und typisierte Abfragen {#repositories}

Eine Abfrage als Text läuft so, wie sie ist ([Abfragen](Queries.md)). Mit dem Code, den `dgw build -l rust` schreibt,
hat ein Programm außerdem die Typen seiner Entitäten, ein Repository pro Entität und das Metamodell für Abfragen, die der
Compiler prüft. Alles endet als derselbe λORM-Text, den das Gateway mit den Berechtigungen der Anmeldedaten ausführt.

## dgw build -l rust {#build}

[`dgw`](../cli/index.md) fragt das Gateway nach dem Code des Schemas (die Aktion `sourceCode.write`, Gateway ≥ 9.6) und
schreibt ihn:

```sh
dgw build -l rust --out src/domain
```

```text
country_repository.rs  mod.rs  model.rs  state_repository.rs
```

| Flag | |
| --- | --- |
| `-l`, `--language rust` | die Sprache |
| `-O`, `--out <Ordner>` | wohin der Code geschrieben wird: ein Modul des Crates (`src/domain` → `mod domain;` in `main.rs`) |
| `-m`, `--model` / `-r`, `--repositories` | nur das Modell (`model.rs`) oder nur die Repositories; beides, wenn keines angegeben ist |
| `--view <view.role>` | die Domäne dieser Rolle: Der Code hat nur, was die Rolle sieht, und seine Repositories nutzen diese View |
| `--all-roles` | jede Rolle von `--view` in ihrem eigenen Ordner |
| `--write` | schreibt ihn auch in den Workspace des Schemas, im Gateway |

`model.rs` und `mod.rs` werden bei jedem Build neu geschrieben; ein Repository nur, wenn es noch nicht da ist: Es gehört
Ihnen, um Methoden hinzuzufügen. Dasselbe aus einem Programm: `AdminClient::build` ([Administration](Admin.md#build)).
Das Crate, das ihn nutzt, braucht neben dem Client `serde` (mit `derive`).

## Der erzeugte Code {#generated}

`model.rs` hat pro Entität ein im Singular benanntes Struct mit serde und sein **Metamodell**, benannt wie die Entität:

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

- Jedes Feld ist eine `Option`, damit ein nicht gesetzter Wert nicht gesendet wird: `Country { name:
  Some("Argentina".into()), ..Default::default() }`. Eine Relation zu vielen ist `Option<Vec<T>>`; eine Relation zu
  einem, `Option<Box<T>>`.
- Typen: `integer` → `i64`, `decimal` → `f64`, `boolean` → `bool`, Texte und Daten → `String`, andere →
  `serde_json::Value`. Die Namen sind in Snake Case (`country_code`, serde benennt sie um); ein reserviertes Wort wird
  `r#type`.
- Die Enums sind Module mit einer Konstante pro Wert (`pub mod status { pub const ACTIVE: &str = "active"; }`).
- Heißt die Entität wie ihr Typ (eine Entität `Data`), ist das Metamodell `<Name>Meta`.

`country_repository.rs`: das Repository der Entität, auf `Repository<T>` des Clients (über `Deref`):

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

`mod.rs` deklariert `model` und die Repositories.

## Repositories {#repository}

```rust
pub fn new(client: &Client, name: &str, options: RepositoryOptions) -> Repository<T>
```

`CountryRepository::new(&client)` ist `Repository::<Country>::new(&client, "Countries", …)`; ein Repository geht auch
ohne erzeugten Code, für jedes `T: Serialize + DeserializeOwned`. `RepositoryOptions { stage, view }` legt fest, wo seine
Abfragen laufen (`None`: die der Verbindung). `repository.name` ist der Name der Entität, `repository.client()` ihre
Verbindung.

| Methode | |
| --- | --- |
| `insert(&entity, include) -> Result<Value>` | fügt eine Entität ein (mit den Relationen von `include`): was λORM liefert, ihre Schlüssel |
| `bulk_insert(&[entity], include) -> Result<Value>` | fügt mehrere ein |
| `update(&entity, include) -> Result<i64>` | aktualisiert eine Entität über ihren Schlüssel: die Zeilen |
| `merge(&entity, include) -> Result<i64>`, `bulk_merge(&[entity], include)` | aktualisiert oder fügt ein, was fehlt |
| `upsert(&entity, include) -> Result<i64>` | fügt ein oder aktualisiert: die Zeilen |
| `delete(&entity, include) -> Result<i64>`, `bulk_delete(&[entity], include)` | löscht über die Schlüssel; `bulk_delete` antwortet die Anzahl der gelöschten Zeilen (`i64`; Gateway ≥ 9.38.7) |
| `list(data) -> Result<Vec<T>>` | alle Entitäten, in `T` gelesen |
| `execute(query, data)`, `execute_as::<R>(query, data)` | eine Abfrage nach dem Namen der Entität: `.filter(p => p.id == id)` |
| `query() -> Query<T>` | eine Abfrage über ihre Klauseln ([unten](#query)) |
| `run`, `fetch`, `fetch_as::<_, R>`, `count` | eine [typisierte Abfrage](#typed) |

`include` ist ein Slice von Relationen, wie λORM sie schreibt: `&["p => p.states"]`, oder `&[]` für keine.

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

Mehr zu Repositories: [Repositories](../../usage/Repository.md).

## Abfragen eines Repositorys {#query}

`query()` baut eine Abfrage der Entität über ihre Klauseln, jede ein λORM-Text, in der Reihenfolge von λORM: `filter`,
`include`, `having`, `map`, `sort`, `page`. Sie läuft mit einer Aktion:

| Aktion | |
| --- | --- |
| `list(data) -> Result<Vec<T>>` | ihre Zeilen, in `T` gelesen |
| `first(data) -> Result<Option<T>>` | die erste Zeile, `None`, wenn es keine gibt |
| `execute(data) -> Result<Value>` | ihr Ergebnis, wie es kommt |
| `execute_as::<R>(data) -> Result<R>` | ihr Ergebnis in einen eigenen Typ gelesen: die Zeilen eines `map` |
| `delete_all(data) -> Result<i64>` | löscht die Zeilen ihres `filter`: wie viele |
| `update_all(set, data) -> Result<i64>` | setzt, was `set` sagt, in den Zeilen ihres `filter`: `"p => { name: concat(p.name, '!') }"` |
| `insert(&entity)`, `bulk_insert(&[entity])` | fügt mit den Relationen ihres `include` ein |
| `text() -> String` | die λORM-Abfrage, die sie ausführt |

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

## Typisierte Abfragen {#typed}

Das Modul `typed` ist der Ausdrucks-Builder von λORM, dieselbe API wie in der Engine des Gateways, für die Abfragen,
die das Gateway ausführt. Das Metamodell von `model.rs` hat die Eigenschaften und Relationen jeder Entität als
Konstanten: Ein Vergleich zwischen verschiedenen Typen oder ein Feld einer anderen Entität in einem Filter kompiliert
nicht. Jeder Wert, auf den es trifft, geht als Variable (`_v1`, `_v2`…) in die Daten der Abfrage, nie in ihren Text;
`var("name")` ist eine Variable der Daten, die beim Ausführen übergeben werden.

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

Ein Repository führt sie aus:

| Methode | |
| --- | --- |
| `run(&query, data) -> Result<Value>` | ihr Ergebnis, wie es kommt |
| `fetch(&query, data) -> Result<Vec<T>>` | ihre Zeilen in `T` |
| `fetch_as::<_, R>(&query, data) -> Result<R>` | ihr Ergebnis in `R`, die Form ihres `map` |
| `count(&query, data) -> Result<i64>` | ein Schreiben (`delete_all`, `update_all`…): die Zeilen |

Das Trait `Entity` (mit `use lambdaorm_gateway::typed::Entity` in den Scope holen) beginnt eine Abfrage auf dem
Metamodell:
`query()`, `filter`, `map`, `map_one`, `include`, `sort`, `first`, `last`, `distinct`, und die Schreibvorgänge `insert`,
`bulk_insert`, `update`, `update_set(select)`, `update_all(select)`, `upsert`, `merge`, `bulk_merge`, `delete`,
`delete_all`, `bulk_delete`. Eine `Query<E>` geht weiter mit `filter`, `having`, `map`, `map_one`, `distinct`, `first`,
`last`, `sort([…])`, `include([…])`, `page(page, records)`, und `build()` liefert ihren `QueryExpr`: `text()`,
`values()` (die gefundenen Werte) und `data(data)` (die Daten, mit denen sie läuft).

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

// ein Include mit eigenen Klauseln
let query = Countries::filter(Countries::ISO3.eq("ARG"))
    .include([Countries::STATES.with(|s| s.filter(States::NAME.starts_with("B")).sort([States::NAME.asc()]))]);

let deleted = states.count(&States::delete_all(), ()).await?;
```

### Die Ausdrücke {#expressions}

| | |
| --- | --- |
| `Field<E, T>`, `Expr<T>` | `eq`, `ne`, `gt`, `ge`, `lt`, `le`, `is_in([…])`, `between(from, to)`, `is_null`, `nvl(other)`, `asc`, `desc` |
| `String`-Felder und -Ausdrücke | `like`, `includes`, `starts_with`, `ends_with`; Ausdrücke auch `lower`, `upper` |
| `Expr<bool>` | `and`, `or`, `not`, und die Operatoren `&`, `\|`, `!` |
| Zahlen (`i64`, `f64`) | `+`, `-`, `*`, `/` |
| Funktionen | `var::<T>(name)`, `null::<T>()`, `count(x)`, `sum(x)`, `avg(x)`, `max(x)`, `min(x)` |
| `Relation<E, R>` | `field(R::X)` (ein Feld der verbundenen Entität: `p.category.name`), `with(\|q\| …)` (ein Include mit eigenen Klauseln), `.into()` (ein einfaches Include) |
| `select()` | `field(F)`, `named(name, expr)`, `set(F, value)` (für ein Update) |

Ein Rust-Wert (`&str`, `String`, `i64`, `i32`, `u32`, `f64`, `bool`, `serde_json::Value`) wird angenommen, wo ein
Ausdruck seines Typs steht. Mehr, für alle Clients: [Typisierte Abfragen](../../usage/TypedQueries.md).
