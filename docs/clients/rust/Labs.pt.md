# Labs {#labs}

Os [labs de Rust](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust) do repositório
[data-gateway-labs](https://github.com/lambda-orm/data-gateway-labs) constroem, passo a passo, uma pequena aplicação
Rust sobre o Data Gateway com este cliente. Cada README tem cada arquivo a criar e cada comando a executar.

| Lab | O que mostra | Banco de dados |
| --- | --- | --- |
| [01 Basic](#basic) | `dgw build -l rust`, um bulk insert com relações, uma consulta no modelo | PostgreSQL |
| [02 Queries](#queries) | consultas como texto: include, sort, page, map, agregados, variáveis | PostgreSQL |
| [03 Repository](#repository) | os repositórios que o `dgw build` escreve: insert, first, update, delete | PostgreSQL |
| [04 Repository query](#repository-query) | as consultas de um repositório por suas cláusulas | PostgreSQL |
| [05 Transaction](#transaction) | várias escritas em um script; um script que falha não deixa nada | PostgreSQL |
| [06 Typed query](#typed-query) | o metamodelo `Countries`, valores como variáveis, having | PostgreSQL |
| [10 Fetch and read](#fetch) | o módulo `admin`: a estrutura de um banco de dados, `fetch` como job | MariaDB |
| [11 Pull](#pull) | `pull` a partir da aplicação: sua prévia e seu job | MariaDB |
| [12 Introspect](#introspect) | `introspect`: as entidades de alguns dados no schema | MariaDB |
| [13 Incorporate](#incorporate) | `incorporate`: as entidades, suas tabelas e os dados | MariaDB |

## Do que precisam {#requirements}

- Rust 1.80 ou posterior, Docker com compose, e [`dgw`](../cli/index.md) (instalado com Go 1.22 ou posterior):

  ```sh
  go install github.com/lambda-orm/data-gateway/packages/cli/cmd/dgw@latest
  export PATH="$PATH:$(go env GOPATH)/bin"
  ```

- O gateway 9.6.0 ou posterior e lambdaorm-data-gateway-client 0.6.0 ou posterior (`dgw build -l rust` e as consultas
  tipadas).

## Como cada lab é montado {#setup}

Cada lab é uma pasta `lab` com um crate (`cargo init --name lab`, `cargo add lambdaorm-data-gateway-client serde_json`,
`cargo add tokio --features macros,rt-multi-thread`, e em 01–06 `cargo add serde --features derive`) e quatro arquivos:

- `.env`: as variáveis do banco de dados, a conexão da fonte (`CNN_POSTGRES` ou `CNN_MARIADB`) e a API key da
  aplicação, `LAB_API_KEY=lab-local-api-key`.
- `lambdaORM.yaml`: o schema; em 01–06 as entidades `Countries` e `States` com `paths.domain: countries/domain`, em
  10–13 só uma fonte (o domínio começa vazio).
- `data-gateway.config.yaml`: o gateway serve o schema `lab` a partir de `/workspace/lab`; um usuário `lab` com o papel
  `lab.default.owner` e a chave de `LAB_API_KEY`; `http` na 9291 e `management` na 9292 (o 05 acrescenta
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

- `docker-compose.yaml`: o banco de dados (sem porta publicada) e `flaviorita/data-gateway:latest`, com a configuração
  em `/config/data-gateway.config.yaml` e o `lambdaORM.yaml`, o `.env` e `orm_state` montados em `/workspace/lab`.

Os labs 01–06 preparam o schema com o `dgw` e executam a aplicação:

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

Os labs 10–13 não precisam do `dgw`: a própria aplicação administra o gateway com o módulo `admin`. 10 e 11 carregam
antes o Northwind no MariaDB (`northwind-mysql.sql`, com `docker exec -i lab-mariadb mariadb …`); 12 e 13 baixam
`countries.json`. Depois `cargo run -q` e `docker compose down`.

## 01 Basic {#basic}

[labs/rust/01-basic](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust/01-basic): `dgw build -l rust`
gera `model.rs`, `mod.rs` e os repositórios; a aplicação lê `data.json` no modelo, insere os países com seus estados e consulta
os estados da Argentina que começam com C.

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
texto com include, sort, page, map, agregados e variáveis, lidas no modelo ou num tipo do programa.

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

[labs/rust/03-repository](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust/03-repository): os
repositórios do `dgw build`: inserir um país com seus estados, lê-lo, atualizá-lo, apagá-lo.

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
uma consulta do repositório por suas cláusulas: filter, include, map, sort; insert, first e delete com ela.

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

[labs/rust/05-transaction](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust/05-transaction): várias
escritas em um script de λORM, que o gateway executa em uma transação; um script que lança um erro depois do seu insert
não deixa nada escrito. O gateway tem `scripts: { enabled: true }`.

```rust
const INSERT_AND_RENAME: &str = r#"
    orm.execute("Countries.insert().include(p => p.states)", country);
    orm.execute("Countries.updateAll(p => ({ name: name })).filter(p => p.iso3 == iso3)", { name: name, iso3: country.iso3 });
    orm.execute("Countries.filter(p => p.iso3 == iso3).include(p => p.states)", { iso3: country.iso3 })
"#;
let committed: Vec<Country> =
    client.execute_script_as(INSERT_AND_RENAME, json!({ "country": country, "name": "Argentina!" }), None).await?;
```

As transações interativas, entre chamadas, estão em [Transações](Transactions.md).

## 06 Typed query {#typed-query}

[labs/rust/06-typed-query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust/06-typed-query): o `dgw build`
escreve em `model.rs` os metamodelos (`Countries`, `States`); consultas tipadas com filter, map e sort lidas com
`fetch_as`, um include com suas próprias cláusulas (`STATES.with(…)`), um having com `count`, e `delete_all` com
`count`. Cada consulta imprime seu texto: seus valores são variáveis (`_v1`, `_v2`…).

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

[labs/rust/10-fetch](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust/10-fetch): a aplicação
administra o gateway com o módulo `admin`: uma sessão com a API key, o que o λORM lê do banco de dados (`structure`:
tabelas, colunas, chaves, relações) escrito em `mappings.json`, e as diferenças entre o banco de dados e o schema
(`fetch` como job).

```rust
let mut admin = AdminClient::new("http://localhost:9292")?;
admin.login(Credential::api_key(&key, None), ClientInfo { app: Some("lab".into()), ..Default::default() }).await?;
let structure = admin.structure("lab", None, None).await?;
let job = admin.command("lab", "fetch", &CommandRequest::default(), RunRequest::default()).await?;
admin.logout().await?;
```

## 11 Pull {#pull}

[labs/rust/11-pull](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust/11-pull): `pull` a partir
da aplicação: sua prévia (o diff do `lambdaORM.yaml`) e seu job; o gateway escreve o `lambdaORM.yaml`, mantendo seus
comentários, e um `fetch` depois não encontra diferenças.

```rust
let preview = admin.preview("lab", "pull", &CommandRequest::default()).await?;
let job = admin.command("lab", "pull", &CommandRequest::default(), RunRequest::default()).await?;
```

## 12 Introspect {#introspect}

[labs/rust/12-introspect](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust/12-introspect): `introspect`
a partir da aplicação: as entidades dos dados de `countries.json` no schema, e suas tabelas.

```rust
let request = CommandRequest { data: Some(data), name: Some("Countries".into()), ..Default::default() };
let preview = admin.preview("lab", "introspect", &request).await?;   // o diff, as linhas por entidade, as sentenças
let job = admin.command("lab", "introspect", &request, RunRequest::default()).await?;
```

## 13 Incorporate {#incorporate}

[labs/rust/13-incorporate](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust/13-incorporate):
`incorporate`: as entidades dos dados no schema, suas tabelas e os dados; depois uma consulta do cliente os lê com suas
relações.

```rust
let job = admin.command("lab", "incorporate", &request, RunRequest::default()).await?;
let client = Client::connect("http://localhost:9291/lab", Options::new().api_key(&key)).await?;
let argentina = client
    .execute("Countries.include(p => [p.region, p.timezones]).filter(p => p.name == name)", json!({ "name": "Argentina" }), None)
    .await?;
```

Os labs de todos os clientes e do `dgw`: [Labs](../../labs/index.md).
