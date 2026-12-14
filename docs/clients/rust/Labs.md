# Labs {#labs}

The [Rust labs](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust) of the repository
[data-gateway-labs](https://github.com/lambda-orm/data-gateway-labs) build, step by step, a small Rust application on the
Data Gateway with this client. Each README has every file to create and every command to run.

| Lab | What it shows | Database |
| --- | --- | --- |
| [01 Basic](#basic) | `dgw build -l rust`, a bulk insert with relations, a query into the model | PostgreSQL |
| [02 Queries](#queries) | queries as text: include, sort, page, map, aggregates, variables | PostgreSQL |
| [03 Repository](#repository) | the repositories `dgw build` writes: insert, first, update, delete | PostgreSQL |
| [04 Repository query](#repository-query) | the queries of a repository by their clauses | PostgreSQL |
| [05 Transaction](#transaction) | several writes in one script; a script that fails leaves nothing | PostgreSQL |
| [06 Typed query](#typed-query) | the metamodel `Countries`, values as variables, having | PostgreSQL |
| [10 Fetch and read](#fetch) | the module `admin`: the structure of a database, `fetch` as a job | MariaDB |
| [11 Pull](#pull) | `pull` from the application: its preview and its job | MariaDB |
| [12 Introspect](#introspect) | `introspect`: the entities of some data in the schema | MariaDB |
| [13 Incorporate](#incorporate) | `incorporate`: the entities, their tables and the data | MariaDB |

## What they need {#requirements}

- Rust 1.80 or later, Docker with compose, and [`dgw`](../cli/index.md) (installed with Go 1.22 or later):

  ```sh
  go install github.com/lambda-orm/data-gateway/packages/cli/cmd/dgw@latest
  export PATH="$PATH:$(go env GOPATH)/bin"
  ```

- The gateway 9.6.0 or later and lambdaorm-data-gateway-client 0.6.0 or later (`dgw build -l rust` and the typed
  queries).

## How every lab is set up {#setup}

Each lab is a folder `lab` with a crate (`cargo init --name lab`, `cargo add lambdaorm-data-gateway-client serde_json`,
`cargo add tokio --features macros,rt-multi-thread`, and in 01–06 `cargo add serde --features derive`) and four files:

- `.env`: the variables of the database, the connection of the source (`CNN_POSTGRES` or `CNN_MARIADB`) and the API key
  of the application, `LAB_API_KEY=lab-local-api-key`.
- `lambdaORM.yaml`: the schema; in 01–06 the entities `Countries` and `States` with `paths.domain: countries/domain`,
  in 10–13 only a source (the domain starts empty).
- `data-gateway.config.yaml`: the gateway serves the schema `lab` from `/workspace/lab`; one user `lab` with the role
  `lab.default.owner` and the key of `LAB_API_KEY`; `http` on 9291 and `management` on 9292 (05 adds
  `scripts: { enabled: true }`).

  ```yaml
  orm:
    schemas:
      - path: lab
        workspace: /workspace/lab
  authorization:
    users:
      lab: { roles: [lab.default.owner], keys: [{ name: lab, value: $LAB_API_KEY }] }
  authentication:
    adapter: local
    type: apikey
  transports:
    http: { port: 9291 }
    management: { port: 9292 }
  ```

- `docker-compose.yaml`: the database (no published port) and `flaviorita/data-gateway:latest`, with the configuration
  at `/config/data-gateway.config.yaml` and the `lambdaORM.yaml`, `.env` and `orm_state` mounted in `/workspace/lab`.

The labs 01–06 prepare the schema with `dgw` and run the application:

```sh
docker compose up -d
set -a; . ./.env; set +a
dgw profile set lab --url http://localhost:9291/lab --admin-url http://localhost:9292 --api-key-env LAB_API_KEY
dgw profile use lab
dgw login
dgw build -l rust --out src/domain
dgw push
wget https://raw.githubusercontent.com/lambda-orm/data-gateway-labs/main/source/countries/data.json
cargo run -q
dgw drop --confirm default && dgw logout && docker compose down
```

The labs 10–13 need no `dgw`: the application itself administers the gateway with the module `admin`. 10 and 11 load
Northwind into MariaDB first (`northwind-mysql.sql`, through `docker exec -i lab-mariadb mariadb …`); 12 and 13 download
`countries.json`. Then `cargo run -q` and `docker compose down`.

## 01 Basic {#basic}

[labs/rust/01-basic](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust/01-basic): `dgw build -l rust`
generates `model.rs`, `mod.rs` and the repositories; the application reads `data.json` into the model, inserts the countries
with their states and queries the states of Argentina that start with C.

```rust
mod domain;
use domain::model::Country;

let client = Client::connect("http://localhost:9291/lab", Options::new().api_key(&key)).await?;
let countries: Vec<Country> = serde_json::from_str(&std::fs::read_to_string("data.json")?)?;
client.execute("Countries.bulkInsert().include(p => p.states)", &countries, None).await?;
let query = "Countries.filter(p => p.iso3 == iso3).include(p => p.states.map(p => p.name).filter(p => p.name.startsWith(letter)))";
let result: Vec<Country> = client.execute_as(query, json!({ "iso3": "ARG", "letter": "C" }), None).await?;
```

## 02 Queries {#queries}

[labs/rust/02-queries](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust/02-queries): queries as text
with include, sort, page, map, aggregates and variables, read into the model or into a type of the program.

```rust
#[derive(Debug, Serialize, Deserialize)]
struct ByRegion {
    region: Option<String>, // the countries without a region are a group too
    count: i64,
}
let regions: Vec<ByRegion> =
    client.execute_as("Countries.map(p => { region: p.region, count: count(p.iso3) }).sort(p => desc(p.count))", (), None).await?;
let in_region: Value = client
    .execute("Countries.filter(p => p.region == region).map(p => p.name).sort(p => p.name).page(1, 5)", json!({ "region": "Oceania" }), None)
    .await?;
```

## 03 Repository {#repository}

[labs/rust/03-repository](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust/03-repository): the
repositories of `dgw build`: insert a country with its states, read it, update it, delete it.

```rust
let countries = CountryRepository::new(&client);
let states = StateRepository::new(&client);
countries.insert(&country, &["p => p.states"]).await?;
let mut arg = countries.query().filter("p => p.iso3 == iso3").first(json!({ "iso3": "ARG" })).await?.ok_or("ARG is not there")?;
arg.name = Some(format!("{}1", arg.name.clone().unwrap_or_default()));
countries.update(&arg, &[]).await?;
states.query().filter("p => p.countryCode == iso3").delete_all(json!({ "iso3": "ARG" })).await?;
countries.delete(&arg, &[]).await?;
```

## 04 Repository query {#repository-query}

[labs/rust/04-repository-query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust/04-repository-query):
a query of the repository by its clauses: filter, include, map, sort; insert, first and delete with it.

```rust
countries.query().include("p => p.states").bulk_insert(&data).await?;
let query = countries.query().filter("p => p.name.startsWith(letter)").map("p => { country: p.name, code: p.iso3 }").sort("p => p.country");
let rows: Vec<Row> = serde_json::from_value(query.execute(json!({ "letter": "A" })).await?)?;
let first = countries
    .query()
    .filter("p => p.name.startsWith(letter)")
    .include("p => p.states.filter(s => s.name.startsWith(letter))")
    .sort("p => p.name")
    .first(json!({ "letter": "B" }))
    .await?;
let deleted = countries.query().delete_all(()).await?;
```

## 05 Transaction {#transaction}

[labs/rust/05-transaction](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust/05-transaction): several
writes in one script of λORM, run by the gateway in one transaction; a script that throws after its insert leaves
nothing written. The gateway has `scripts: { enabled: true }`.

```rust
const INSERT_AND_RENAME: &str = r#"
    orm.execute("Countries.insert().include(p => p.states)", country);
    orm.execute("Countries.updateAll(p => ({ name: name })).filter(p => p.iso3 == iso3)", { name: name, iso3: country.iso3 });
    orm.execute("Countries.filter(p => p.iso3 == iso3).include(p => p.states)", { iso3: country.iso3 })
"#;
let committed: Vec<Country> =
    client.execute_script_as(INSERT_AND_RENAME, json!({ "country": country, "name": "Argentina!" }), None).await?;
```

The interactive transactions, across calls, are in [Transactions](Transactions.md).

## 06 Typed query {#typed-query}

[labs/rust/06-typed-query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust/06-typed-query): `dgw build`
writes in `model.rs` the metamodels (`Countries`, `States`); typed queries with filter, map and sort read with
`fetch_as`, an include with its own clauses (`STATES.with(…)`), a having with `count`, and `delete_all` with `count`. Each query prints its text: its values
are variables (`_v1`, `_v2`…).

```rust
let by_letter = Countries::filter(Countries::NAME.starts_with("A"))
    .map(select().named("country", Countries::NAME).named("code", Countries::ISO3))
    .sort([Countries::NAME.asc()]);
let built = by_letter.build();
println!("{}\n{:?}", built.text(), built.values());
let rows: Vec<Row> = countries.fetch_as(&by_letter, ()).await?;
println!("countries deleted: {}", countries.count(&Countries::delete_all(), ()).await?);
```

## 10 Fetch and read {#fetch}

[labs/rust/10-fetch](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust/10-fetch): the application
administers the gateway with the module `admin`: a session with the API key, what λORM reads of the database
(`structure`: tables, columns, keys, relations) written to `mappings.json`, and the differences between the database
and the schema (`fetch` as a job).

```rust
let mut admin = AdminClient::new("http://localhost:9292")?;
admin.login(Credential::api_key(&key, None), ClientInfo { app: Some("lab".into()), ..Default::default() }).await?;
let structure = admin.structure("lab", None, None).await?;
let job = admin.command("lab", "fetch", &CommandRequest::default(), RunRequest::default()).await?;
admin.logout().await?;
```

## 11 Pull {#pull}

[labs/rust/11-pull](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust/11-pull): `pull` from the
application: its preview (the diff of the `lambdaORM.yaml`) and its job; the gateway writes the `lambdaORM.yaml`,
keeping its comments, and a `fetch` after it finds no differences.

```rust
let preview = admin.preview("lab", "pull", &CommandRequest::default()).await?;
let job = admin.command("lab", "pull", &CommandRequest::default(), RunRequest::default()).await?;
```

## 12 Introspect {#introspect}

[labs/rust/12-introspect](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust/12-introspect): `introspect`
from the application: the entities of the data of `countries.json` in the schema, and their tables.

```rust
let request = CommandRequest { data: Some(data), name: Some("Countries".into()), ..Default::default() };
let preview = admin.preview("lab", "introspect", &request).await?;   // the diff, the rows by entity, the sentences
let job = admin.command("lab", "introspect", &request, RunRequest::default()).await?;
```

## 13 Incorporate {#incorporate}

[labs/rust/13-incorporate](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust/13-incorporate):
`incorporate`: the entities of the data in the schema, their tables and the data; then a query of the client reads it
with its relations.

```rust
let job = admin.command("lab", "incorporate", &request, RunRequest::default()).await?;
let client = Client::connect("http://localhost:9291/lab", Options::new().api_key(&key)).await?;
let argentina = client
    .execute("Countries.include(p => [p.region, p.timezones]).filter(p => p.name == name)", json!({ "name": "Argentina" }), None)
    .await?;
```

The labs of every client and of `dgw`: [Labs](../../labs/index.md).
