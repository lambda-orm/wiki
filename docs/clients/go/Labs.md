# Labs {#labs}

The [Go labs](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go) of the repository
[data-gateway-labs](https://github.com/lambda-orm/data-gateway-labs) build, step by step, a small Go application on the
Data Gateway with this client. Each README has every file to create and every command to run.

| Lab | What it shows | Database |
| --- | --- | --- |
| [01 Basic](#basic) | `dgw build -l go`, a bulk insert with relations, a query into the model | PostgreSQL |
| [02 Queries](#queries) | queries as text: include, sort, page, map, aggregates, variables | PostgreSQL |
| [03 Repository](#repository) | the repositories `dgw build` writes: insert, first, update, delete | PostgreSQL |
| [04 Repository query](#repository-query) | the queries of a repository by their clauses | PostgreSQL |
| [05 Transaction](#transaction) | several writes in one script; a script that fails leaves nothing | PostgreSQL |
| [06 Typed query](#typed-query) | the metamodel `QCountry`, values as variables, having | PostgreSQL |
| [10 Fetch and read](#fetch) | the package `admin`: the structure of a database, `fetch` as a job | MariaDB |
| [11 Pull](#pull) | `pull` from the application: its preview and its job | MariaDB |
| [12 Introspect](#introspect) | `introspect`: the entities of some data in the schema | MariaDB |
| [13 Incorporate](#incorporate) | `incorporate`: the entities, their tables and the data | MariaDB |

## What they need {#requirements}

- Go 1.22 or later, Docker with compose, and [`dgw`](../cli/index.md):

  ```sh
  go install github.com/lambda-orm/data-gateway/packages/cli/cmd/dgw@latest
  export PATH="$PATH:$(go env GOPATH)/bin"
  ```

- The gateway 9.3.0 or later and client-go 0.8.0 or later; the typed query (06), the gateway 9.6.0 and client-go
  0.10.0.

## How every lab is set up {#setup}

Each lab is a folder `lab` with a Go module (`go mod init lab`, `go get github.com/lambda-orm/data-gateway/packages/client-go@latest`)
and four files:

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
dgw build -l go --out countries/domain
dgw push
wget https://raw.githubusercontent.com/lambda-orm/data-gateway-labs/main/source/countries/data.json
go run .
dgw drop --confirm default && dgw logout && docker compose down
```

The labs 10–13 need no `dgw`: the application itself administers the gateway with the package `admin`. 10 and 11 load
Northwind into MariaDB first (`northwind-mysql.sql`, through `docker exec -i lab-mariadb mariadb …`); 12 and 13 download
`countries.json`. Then `go run .` and `docker compose down`.

## 01 Basic {#basic}

[labs/go/01-basic](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go/01-basic): `dgw build -l go`
generates `model.go` and the repositories; the application reads `data.json` into the model, inserts the countries
with their states and queries the states of Argentina that start with C.

```go
client, err := gateway.Connect(ctx, "http://localhost:9291/lab", gateway.WithAPIKey(os.Getenv("LAB_API_KEY")))
var countries []domain.Country
json.Unmarshal(text, &countries)
client.Execute(ctx, "Countries.bulkInsert().include(p => p.states)", countries, nil)
query := "Countries.filter(p => p.iso3 == 'ARG').include(p => p.states.map(p => p.name).filter(p => p.name.startsWith('C')))"
result, err := gateway.ExecuteInto[[]domain.Country](ctx, client, query, nil, nil)
```

## 02 Queries {#queries}

[labs/go/02-queries](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go/02-queries): queries as text
with include, sort, page, map, aggregates and variables, read into the model or into a type of the program.

```go
type byRegion struct {
	Region string `json:"region"`
	Count  int    `json:"count"`
}
regions, err := gateway.ExecuteInto[[]byRegion](ctx, client,
	"Countries.map(p => { region: p.region, count: count(p.iso3) }).sort(p => desc(p.count))", nil, nil)
inRegion, err := client.Execute(ctx, "Countries.filter(p => p.region == region).map(p => p.name).sort(p => p.name).page(1, 5)",
	map[string]any{"region": "Oceania"}, nil)
```

## 03 Repository {#repository}

[labs/go/03-repository](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go/03-repository): the
repositories of `dgw build`: insert a country with its states, read it, update it, delete it.

```go
countries := domain.NewCountryRepository(client)
states := domain.NewStateRepository(client)
countries.Insert(ctx, country, "p => p.states")
arg, err := countries.Query().Filter("p => p.iso3 == 'ARG'").First(ctx, nil)
arg.Name = arg.Name + "1"
countries.Update(ctx, *arg)
states.Query().Filter("p => p.countryCode == 'ARG'").DeleteAll(ctx, nil)
countries.Delete(ctx, *arg)
```

## 04 Repository query {#repository-query}

[labs/go/04-repository-query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go/04-repository-query):
a query of the repository by its clauses: filter, include, map, sort; insert, first and delete with it.

```go
countries.Query().Include("p => p.states").BulkInsert(ctx, data)
query := countries.Query().Filter("p => p.name.startsWith('A')").Map("p => { country: p.name, code: p.iso3 }").Sort("p => p.country")
fmt.Println(query.Text())
first, err := countries.Query().
	Filter("p => p.name.startsWith(letter)").
	Include("p => p.states.filter(s => s.name.startsWith('B'))").
	Sort("p => p.name").
	First(ctx, map[string]any{"letter": "B"})
deleted, err := countries.Query().DeleteAll(ctx, nil)
```

## 05 Transaction {#transaction}

[labs/go/05-transaction](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go/05-transaction): several
writes in one script of λORM, run by the gateway in one transaction; a script that throws after its insert leaves
nothing written. The gateway has `scripts: { enabled: true }`.

```go
const insertAndRename = `
	orm.execute("Countries.insert().include(p => p.states)", country);
	orm.execute("Countries.updateAll(p => ({ name: name })).filter(p => p.iso3 == iso3)", { name: "Argentina!", iso3: country.iso3 });
	orm.execute("Countries.filter(p => p.iso3 == iso3).include(p => p.states)", { iso3: country.iso3 })
`
committed, err := gateway.ExecuteScriptInto[[]domain.Country](ctx, client, insertAndRename, map[string]any{"country": country}, nil)
```

The interactive transactions, across calls, are in [Transactions](Transactions.md).

## 06 Typed query {#typed-query}

[labs/go/06-typed-query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go/06-typed-query): `dgw build`
also writes `metamodel.go` (`QCountry`, `QState`); typed queries with filter, map and sort read with `TypedList`, an
include with its own clauses, a having with `query.Count()`, and `DeleteAll`. Each query prints its text: its values
are variables (`_v1`, `_v2`…).

```go
byLetter := gateway.Typed(countries.Repository, domain.NewQCountry).
	Filter(func(p domain.QCountry) query.Condition { return p.Name.StartsWith("A") }).
	Map(func(p domain.QCountry) query.Projection { return query.Project("country", p.Name).And("code", p.Iso3) }).
	Sort(func(p domain.QCountry) query.Expr { return p.Name })
fmt.Println(byLetter.Text(), byLetter.Values())
rows, err := gateway.TypedList[row](ctx, byLetter)
```

## 10 Fetch and read {#fetch}

[labs/go/10-fetch](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go/10-fetch): the application
administers the gateway with the package `admin`: a session with the API key, what λORM reads of the database
(`Structure`: tables, columns, keys, relations) written to `mappings.json`, and the differences between the database
and the schema (`fetch` as a job).

```go
client, err := admin.New("http://localhost:9292")
client.Login(ctx, admin.APIKey(os.Getenv("LAB_API_KEY"), ""), admin.ClientInfo{App: "lab"})
defer client.Logout(ctx)
structure, err := client.Structure(ctx, "lab", "", "")
job, err := client.Command(ctx, "lab", "fetch", admin.CommandRequest{}, admin.RunRequest{})
```

## 11 Pull {#pull}

[labs/go/11-pull](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go/11-pull): `pull` from the
application: its preview (the diff of the `lambdaORM.yaml`) and its job; the gateway writes the `lambdaORM.yaml`,
keeping its comments, and a `fetch` after it finds no differences.

```go
preview, err := client.Preview(ctx, "lab", "pull", admin.CommandRequest{})
job, err := client.Command(ctx, "lab", "pull", admin.CommandRequest{}, admin.RunRequest{})
```

## 12 Introspect {#introspect}

[labs/go/12-introspect](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go/12-introspect): `introspect`
from the application: the entities of the data of `countries.json` in the schema, and their tables.

```go
request := admin.CommandRequest{Data: data, Name: "Countries"}
preview, err := client.Preview(ctx, "lab", "introspect", request)   // the diff, the rows by entity, the sentences
job, err := client.Command(ctx, "lab", "introspect", request, admin.RunRequest{})
```

## 13 Incorporate {#incorporate}

[labs/go/13-incorporate](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go/13-incorporate):
`incorporate`: the entities of the data in the schema, their tables and the data; then a query of the client reads it
with its relations.

```go
job, err := client.Command(ctx, "lab", "incorporate", admin.CommandRequest{Data: data, Name: "Countries"}, admin.RunRequest{})
gw, err := gateway.Connect(ctx, "http://localhost:9291/lab", gateway.WithAPIKey(os.Getenv("LAB_API_KEY")))
argentina, err := gw.Execute(ctx, "Countries.include(p => [p.region, p.timezones]).filter(p => p.name == name)",
	map[string]any{"name": "Argentina"}, nil)
```

The labs of every client and of `dgw`: [Labs](../../labs/index.md).
