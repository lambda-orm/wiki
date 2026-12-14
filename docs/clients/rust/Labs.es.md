# Labs {#labs}

Los [labs de Rust](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust) del repositorio
[data-gateway-labs](https://github.com/lambda-orm/data-gateway-labs) construyen, paso a paso, una pequeña aplicación de Rust
sobre el Data Gateway con este cliente. Cada README tiene cada archivo a crear y cada comando a ejecutar.

| Lab | Qué muestra | Base de datos |
| --- | --- | --- |
| [01 Basic](#basic) | `dgw build -l rust`, un bulk insert con relaciones, una consulta en el modelo | PostgreSQL |
| [02 Queries](#queries) | consultas como texto: include, sort, page, map, agregados, variables | PostgreSQL |
| [03 Repository](#repository) | los repositorios que escribe `dgw build`: insert, first, update, delete | PostgreSQL |
| [04 Repository query](#repository-query) | las consultas de un repositorio por sus cláusulas | PostgreSQL |
| [05 Transaction](#transaction) | varias escrituras en un script; un script que falla no deja nada | PostgreSQL |
| [06 Typed query](#typed-query) | el metamodelo `Countries`, valores como variables, having | PostgreSQL |
| [10 Fetch and read](#fetch) | el módulo `admin`: la estructura de una base de datos, `fetch` como job | MariaDB |
| [11 Pull](#pull) | `pull` desde la aplicación: su vista previa y su job | MariaDB |
| [12 Introspect](#introspect) | `introspect`: las entidades de unos datos en el esquema | MariaDB |
| [13 Incorporate](#incorporate) | `incorporate`: las entidades, sus tablas y los datos | MariaDB |

## Qué necesitan {#requirements}

- Rust 1.80 o posterior, Docker con compose, y [`dgw`](../cli/index.md) (se instala con Go 1.22 o posterior):

  ```sh
  go install github.com/lambda-orm/data-gateway/packages/cli/cmd/dgw@latest
  export PATH="$PATH:$(go env GOPATH)/bin"
  ```

- El gateway 9.6.0 o posterior y lambdaorm-data-gateway-client 0.6.0 o posterior (`dgw build -l rust` y las consultas
  tipadas).

## Cómo se arma cada lab {#setup}

Cada lab es una carpeta `lab` con un crate (`cargo init --name lab`, `cargo add lambdaorm-data-gateway-client serde_json`,
`cargo add tokio --features macros,rt-multi-thread`, y en 01–06 `cargo add serde --features derive`) y cuatro archivos:

- `.env`: las variables de la base de datos, la conexión de la fuente (`CNN_POSTGRES` o `CNN_MARIADB`) y la API key de
  la aplicación, `LAB_API_KEY=lab-local-api-key`.
- `lambdaORM.yaml`: el esquema; en 01–06 las entidades `Countries` y `States` con `paths.domain: countries/domain`, en
  10–13 solo una fuente (el dominio empieza vacío).
- `data-gateway.config.yaml`: el gateway sirve el esquema `lab` desde `/workspace/lab`; un usuario `lab` con el rol
  `lab.default.owner` y la clave de `LAB_API_KEY`; `http` en 9291 y `management` en 9292 (05 añade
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

- `docker-compose.yaml`: la base de datos (sin puerto publicado) y `flaviorita/data-gateway:latest`, con la
  configuración en `/config/data-gateway.config.yaml` y el `lambdaORM.yaml`, el `.env` y `orm_state` montados en
  `/workspace/lab`.

Los labs 01–06 preparan el esquema con `dgw` y ejecutan la aplicación:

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

Los labs 10–13 no necesitan `dgw`: la propia aplicación administra el gateway con el módulo `admin`. 10 y 11 cargan
primero Northwind en MariaDB (`northwind-mysql.sql`, con `docker exec -i lab-mariadb mariadb …`); 12 y 13 descargan
`countries.json`. Luego `cargo run -q` y `docker compose down`.

## 01 Basic {#basic}

[labs/rust/01-basic](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust/01-basic): `dgw build -l rust`
genera `model.rs`, `mod.rs` y los repositorios; la aplicación lee `data.json` en el modelo, inserta los países con sus estados
y consulta los estados de Argentina que empiezan con C.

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

[labs/rust/02-queries](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust/02-queries): consultas como
texto con include, sort, page, map, agregados y variables, leídas en el modelo o en un tipo del programa.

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

[labs/rust/03-repository](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust/03-repository): los
repositorios de `dgw build`: insertar un país con sus estados, leerlo, actualizarlo, borrarlo.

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
una consulta del repositorio por sus cláusulas: filter, include, map, sort; insert, first y delete con ella.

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

[labs/rust/05-transaction](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust/05-transaction): varias
escrituras en un script de λORM, que el gateway ejecuta en una transacción; un script que lanza un error después de su
insert no deja nada escrito. El gateway tiene `scripts: { enabled: true }`.

```rust
const INSERT_AND_RENAME: &str = r#"
    orm.execute("Countries.insert().include(p => p.states)", country);
    orm.execute("Countries.updateAll(p => ({ name: name })).filter(p => p.iso3 == iso3)", { name: name, iso3: country.iso3 });
    orm.execute("Countries.filter(p => p.iso3 == iso3).include(p => p.states)", { iso3: country.iso3 })
"#;
let committed: Vec<Country> =
    client.execute_script_as(INSERT_AND_RENAME, json!({ "country": country, "name": "Argentina!" }), None).await?;
```

Las transacciones interactivas, entre llamadas, están en [Transacciones](Transactions.md).

## 06 Typed query {#typed-query}

[labs/rust/06-typed-query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust/06-typed-query): `dgw build`
escribe en `model.rs` los metamodelos (`Countries`, `States`); consultas tipadas con filter, map y sort leídas con
`fetch_as`, un include con sus propias cláusulas (`STATES.with(…)`), un having con `count`, y `delete_all` con `count`.
Cada consulta imprime su texto: sus valores son variables (`_v1`, `_v2`…).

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

[labs/rust/10-fetch](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust/10-fetch): la aplicación
administra el gateway con el módulo `admin`: una sesión con la API key, lo que λORM lee de la base de datos
(`structure`: tablas, columnas, claves, relaciones) escrito en `mappings.json`, y las diferencias entre la base de datos
y el esquema (`fetch` como job).

```rust
let mut admin = AdminClient::new("http://localhost:9292")?;
admin.login(Credential::api_key(&key, None), ClientInfo { app: Some("lab".into()), ..Default::default() }).await?;
let structure = admin.structure("lab", None, None).await?;
let job = admin.command("lab", "fetch", &CommandRequest::default(), RunRequest::default()).await?;
admin.logout().await?;
```

## 11 Pull {#pull}

[labs/rust/11-pull](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust/11-pull): `pull` desde la
aplicación: su vista previa (el diff del `lambdaORM.yaml`) y su job; el gateway escribe el `lambdaORM.yaml`,
conservando sus comentarios, y un `fetch` posterior no encuentra diferencias.

```rust
let preview = admin.preview("lab", "pull", &CommandRequest::default()).await?;
let job = admin.command("lab", "pull", &CommandRequest::default(), RunRequest::default()).await?;
```

## 12 Introspect {#introspect}

[labs/rust/12-introspect](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust/12-introspect): `introspect`
desde la aplicación: las entidades de los datos de `countries.json` en el esquema, y sus tablas.

```rust
let request = CommandRequest { data: Some(data), name: Some("Countries".into()), ..Default::default() };
let preview = admin.preview("lab", "introspect", &request).await?;   // el diff, las filas por entidad, las sentencias
let job = admin.command("lab", "introspect", &request, RunRequest::default()).await?;
```

## 13 Incorporate {#incorporate}

[labs/rust/13-incorporate](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust/13-incorporate):
`incorporate`: las entidades de los datos en el esquema, sus tablas y los datos; luego una consulta del cliente los lee
con sus relaciones.

```rust
let job = admin.command("lab", "incorporate", &request, RunRequest::default()).await?;
let client = Client::connect("http://localhost:9291/lab", Options::new().api_key(&key)).await?;
let argentina = client
    .execute("Countries.include(p => [p.region, p.timezones]).filter(p => p.name == name)", json!({ "name": "Argentina" }), None)
    .await?;
```

Los labs de todos los clientes y de `dgw`: [Labs](../../labs/index.md).
