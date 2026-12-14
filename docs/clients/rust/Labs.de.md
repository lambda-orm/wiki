# Labs {#labs}

Die [Rust-Labs](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust) des Repositorys
[data-gateway-labs](https://github.com/lambda-orm/data-gateway-labs) bauen Schritt für Schritt eine kleine Rust-Anwendung
auf dem Data Gateway mit diesem Client. Jedes README enthält jede anzulegende Datei und jeden auszuführenden Befehl.

| Lab | Was es zeigt | Datenbank |
| --- | --- | --- |
| [01 Basic](#basic) | `dgw build -l rust`, ein Bulk-Insert mit Relationen, eine Abfrage in das Modell | PostgreSQL |
| [02 Queries](#queries) | Abfragen als Text: include, sort, page, map, Aggregate, Variablen | PostgreSQL |
| [03 Repository](#repository) | die Repositories, die `dgw build` schreibt: insert, first, update, delete | PostgreSQL |
| [04 Repository query](#repository-query) | die Abfragen eines Repositorys über ihre Klauseln | PostgreSQL |
| [05 Transaction](#transaction) | mehrere Schreibvorgänge in einem Skript; ein fehlschlagendes Skript hinterlässt nichts | PostgreSQL |
| [06 Typed query](#typed-query) | das Metamodell `Countries`, Werte als Variablen, having | PostgreSQL |
| [10 Fetch and read](#fetch) | das Modul `admin`: die Struktur einer Datenbank, `fetch` als Job | MariaDB |
| [11 Pull](#pull) | `pull` aus der Anwendung: seine Vorschau und sein Job | MariaDB |
| [12 Introspect](#introspect) | `introspect`: die Entitäten einiger Daten im Schema | MariaDB |
| [13 Incorporate](#incorporate) | `incorporate`: die Entitäten, ihre Tabellen und die Daten | MariaDB |

## Was sie brauchen {#requirements}

- Rust 1.80 oder neuer, Docker mit compose, und [`dgw`](../cli/index.md) (installiert mit Go 1.22 oder neuer):

  ```sh
  go install github.com/lambda-orm/data-gateway/packages/cli/cmd/dgw@latest
  export PATH="$PATH:$(go env GOPATH)/bin"
  ```

- Das Gateway 9.6.0 oder neuer und lambdaorm-data-gateway-client 0.6.0 oder neuer (`dgw build -l rust` und die
  typisierten Abfragen).

## Wie jedes Lab aufgebaut ist {#setup}

Jedes Lab ist ein Ordner `lab` mit einem Crate (`cargo init --name lab`, `cargo add lambdaorm-data-gateway-client serde_json`,
`cargo add tokio --features macros,rt-multi-thread`, und in 01–06 `cargo add serde --features derive`) und vier Dateien:

- `.env`: die Variablen der Datenbank, die Verbindung der Quelle (`CNN_POSTGRES` oder `CNN_MARIADB`) und der
  API-Schlüssel der Anwendung, `LAB_API_KEY=lab-local-api-key`.
- `lambdaORM.yaml`: das Schema; in 01–06 die Entitäten `Countries` und `States` mit `paths.domain: countries/domain`,
  in 10–13 nur eine Quelle (die Domäne beginnt leer).
- `data-gateway.config.yaml`: Das Gateway bedient das Schema `lab` aus `/workspace/lab`; ein Benutzer `lab` mit der
  Rolle `lab.default.owner` und dem Schlüssel aus `LAB_API_KEY`; `http` auf 9291 und `management` auf 9292 (05 ergänzt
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

- `docker-compose.yaml`: die Datenbank (ohne veröffentlichten Port) und `flaviorita/data-gateway:latest`, mit der
  Konfiguration in `/config/data-gateway.config.yaml` und `lambdaORM.yaml`, `.env` und `orm_state` in `/workspace/lab`
  eingehängt.

Die Labs 01–06 bereiten das Schema mit `dgw` vor und führen die Anwendung aus:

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

Die Labs 10–13 brauchen kein `dgw`: Die Anwendung administriert das Gateway selbst mit dem Modul `admin`. 10 und 11
laden zuerst Northwind in MariaDB (`northwind-mysql.sql`, über `docker exec -i lab-mariadb mariadb …`); 12 und 13 laden
`countries.json` herunter. Dann `cargo run -q` und `docker compose down`.

## 01 Basic {#basic}

[labs/rust/01-basic](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust/01-basic): `dgw build -l rust`
erzeugt `model.rs`, `mod.rs` und die Repositories; die Anwendung liest `data.json` in das Modell, fügt die Länder mit ihren
Staaten ein und fragt die Staaten Argentiniens ab, die mit C beginnen.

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

[labs/rust/02-queries](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust/02-queries): Abfragen als Text
mit include, sort, page, map, Aggregaten und Variablen, in das Modell oder einen Typ des Programms gelesen.

```rust
#[derive(Debug, Serialize, Deserialize)]
struct ByRegion {
    region: Option<String>,
    count: i64,
}
let regions: Vec<ByRegion> =
    client.execute_as("Countries.map(p => { region: p.region, count: count(p.iso3) }).sort(p => desc(p.count))", (), None).await?;
let in_region: Value = client
    .execute("Countries.filter(p => p.region == region).map(p => p.name).sort(p => p.name).page(1, 5)", json!({ "region": "Oceania" }), None)
    .await?;
```

## 03 Repository {#repository}

[labs/rust/03-repository](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust/03-repository): die
Repositories von `dgw build`: ein Land mit seinen Staaten einfügen, lesen, aktualisieren, löschen.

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
eine Abfrage des Repositorys über ihre Klauseln: filter, include, map, sort; insert, first und delete damit.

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

[labs/rust/05-transaction](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust/05-transaction): mehrere
Schreibvorgänge in einem λORM-Skript, das das Gateway in einer Transaktion ausführt; ein Skript, das nach seinem Insert
wirft, hinterlässt nichts. Das Gateway hat `scripts: { enabled: true }`.

```rust
const INSERT_AND_RENAME: &str = r#"
    orm.execute("Countries.insert().include(p => p.states)", country);
    orm.execute("Countries.updateAll(p => ({ name: name })).filter(p => p.iso3 == iso3)", { name: name, iso3: country.iso3 });
    orm.execute("Countries.filter(p => p.iso3 == iso3).include(p => p.states)", { iso3: country.iso3 })
"#;
let committed: Vec<Country> =
    client.execute_script_as(INSERT_AND_RENAME, json!({ "country": country, "name": "Argentina!" }), None).await?;
```

Die interaktiven Transaktionen, über mehrere Aufrufe, stehen in [Transaktionen](Transactions.md).

## 06 Typed query {#typed-query}

[labs/rust/06-typed-query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust/06-typed-query): `dgw build`
schreibt in `model.rs` die Metamodelle (`Countries`, `States`); typisierte Abfragen mit filter, map und sort, gelesen
mit `fetch_as`, ein Include mit eigenen Klauseln (`STATES.with(…)`), ein having mit `count`, und `delete_all` mit
`count`. Jede Abfrage gibt ihren Text aus: Ihre Werte sind Variablen (`_v1`, `_v2`…).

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

[labs/rust/10-fetch](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust/10-fetch): Die Anwendung
administriert das Gateway mit dem Modul `admin`: eine Sitzung mit dem API-Schlüssel, was λORM aus der Datenbank liest
(`structure`: Tabellen, Spalten, Schlüssel, Relationen), in `mappings.json` geschrieben, und die Unterschiede zwischen
Datenbank und Schema (`fetch` als Job).

```rust
let mut admin = AdminClient::new("http://localhost:9292")?;
admin.login(Credential::api_key(&key, None), ClientInfo { app: Some("lab".into()), ..Default::default() }).await?;
let structure = admin.structure("lab", None, None).await?;
let job = admin.command("lab", "fetch", &CommandRequest::default(), RunRequest::default()).await?;
admin.logout().await?;
```

## 11 Pull {#pull}

[labs/rust/11-pull](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust/11-pull): `pull` aus der
Anwendung: seine Vorschau (der Diff der `lambdaORM.yaml`) und sein Job; das Gateway schreibt die `lambdaORM.yaml` und
behält ihre Kommentare, und ein `fetch` danach findet keine Unterschiede.

```rust
let preview = admin.preview("lab", "pull", &CommandRequest::default()).await?;
let job = admin.command("lab", "pull", &CommandRequest::default(), RunRequest::default()).await?;
```

## 12 Introspect {#introspect}

[labs/rust/12-introspect](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust/12-introspect): `introspect`
aus der Anwendung: die Entitäten der Daten von `countries.json` im Schema, und ihre Tabellen.

```rust
let request = CommandRequest { data: Some(data), name: Some("Countries".into()), ..Default::default() };
let preview = admin.preview("lab", "introspect", &request).await?;   // der Diff, die Zeilen pro Entität, die Anweisungen
let job = admin.command("lab", "introspect", &request, RunRequest::default()).await?;
```

## 13 Incorporate {#incorporate}

[labs/rust/13-incorporate](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust/13-incorporate):
`incorporate`: die Entitäten der Daten im Schema, ihre Tabellen und die Daten; dann liest eine Abfrage des Clients sie
mit ihren Relationen.

```rust
let job = admin.command("lab", "incorporate", &request, RunRequest::default()).await?;
let client = Client::connect("http://localhost:9291/lab", Options::new().api_key(&key)).await?;
let argentina = client
    .execute("Countries.include(p => [p.region, p.timezones]).filter(p => p.name == name)", json!({ "name": "Argentina" }), None)
    .await?;
```

Die Labs aller Clients und von `dgw`: [Labs](../../labs/index.md).
