# Labs {#labs}

The [C# labs](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp) of the repository
[data-gateway-labs](https://github.com/lambda-orm/data-gateway-labs) are complete programs, step by step, from an empty
folder: the gateway and the database in docker compose, the schema, and a console application with
`LambdaOrm.DataGateway.Client`. They need the Data Gateway 9.3.0 or later and the client 0.6.0 or later (06 needs the
gateway 9.6.0 and the client 0.7.0).

| Lab | What it shows | Database |
| --- | --- | --- |
| [01 Basic](#basic) | `dgw build -l csharp`, insert with relations, read into the model | PostgreSQL |
| [02 Queries](#queries) | include, sort, page, map, aggregates, variables | PostgreSQL |
| [03 Repository](#repository) | the repositories of `dgw build`: insert, first, update, delete | PostgreSQL |
| [04 Repository query](#repository-query) | the queries of a repository by their clauses | PostgreSQL |
| [05 Transaction](#transaction) | several writes in one script; a script that fails leaves nothing | PostgreSQL |
| [06 Typed query](#typed-query) | the metamodel `QCountry`: typed queries | PostgreSQL |
| [10 Fetch and read](#fetch) | `AdminClient`: the structure of a database, `fetch` | MariaDB |
| [11 Pull](#pull) | `pull` from the application: its preview and its job | MariaDB |
| [12 Introspect](#introspect) | `introspect`: the entities of some data in the schema | MariaDB |
| [13 Incorporate](#incorporate) | `incorporate`: the schema, the tables and the data from a data file | MariaDB |

## How a lab runs {#run}

Each README creates every file of the lab: `.env`, `lambdaORM.yaml`, `data-gateway.config.yaml`,
`docker-compose.yaml` and `Program.cs`. What they need:

- the [.NET SDK](https://dotnet.microsoft.com/download) 8 or later, and Docker;
- labs 01 to 06: `dgw`, the command line of the Data Gateway
  (`go install github.com/lambda-orm/data-gateway/packages/cli/cmd/dgw@latest`, [dgw](../cli/index.md)).

The gateway of every lab serves the schema `lab` from `/workspace/lab`, with a user that has the role
`lab.default.owner` and the API key of `LAB_API_KEY`:

```yaml
# data-gateway.config.yaml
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

The steps of labs 01 to 06:

```sh
mkdir lab && cd lab && mkdir orm_state
dotnet new console --force
dotnet add package LambdaOrm.DataGateway.Client
# create .env, lambdaORM.yaml, data-gateway.config.yaml, docker-compose.yaml (from the README)
docker compose up -d
set -a; . ./.env; set +a
dgw profile set lab --url http://localhost:9291/lab --admin-url http://localhost:9292 --api-key-env LAB_API_KEY
dgw profile use lab
dgw login
dgw build -l csharp --out Countries/Domain     # Model.cs, CountryRepository.cs, StateRepository.cs (and Metamodel.cs)
dgw push                                       # the tables
# create Program.cs (from the README)
dotnet run
dgw drop --confirm default && dgw logout && docker compose down
```

Labs 10 to 13 don't use `dgw`: the application itself administers the gateway with `AdminClient`. Their database is
MariaDB with Northwind (10, 11: `docker exec -i lab-mariadb mariadb -uroot -proot test < northwind-mysql.sql`) or empty
(12, 13: the data comes from `countries.json`), and `docker compose down` ends them.

## 01 Basic {#basic}

[labs/csharp/01-basic](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp/01-basic): generate the
model with `dgw build`, insert the countries of a file with their states, and read a query into the model.

```csharp
await using var client = await GatewayClient.ConnectAsync("http://localhost:9291/lab",
    new GatewayOptions { ApiKey = Environment.GetEnvironmentVariable("LAB_API_KEY") });

var data = JsonSerializer.Deserialize<List<Country>>(File.ReadAllText("data.json"), GatewayClient.Json)!;
await client.ExecuteAsync("Countries.bulkInsert().include(p => p.states)", data);

var result = await client.ExecuteAsync<List<Country>>(
    "Countries.filter(p => p.iso3 == 'ARG').include(p => p.states.map(p => p.name).filter(p => p.name.startsWith('C')))");
```

## 02 Queries {#queries}

[labs/csharp/02-queries](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp/02-queries): queries of
λORM as text, their rows read into the model or into a record of the program (the shape of a map).

```csharp
var countries = await client.ExecuteAsync<List<Country>>("Countries.include(p => p.states.map(p => p.name)).sort(p => p.name).page(1, 3)");
var regions = await client.ExecuteAsync<List<ByRegion>>("Countries.map(p => { region: p.region, count: count(p.iso3) }).sort(p => desc(p.count))");
var inRegion = await client.ExecuteAsync("Countries.filter(p => p.region == region).map(p => p.name).sort(p => p.name).page(1, 5)",
    new { region = "Oceania" });

record ByRegion(string Region, int Count);
```

## 03 Repository {#repository}

[labs/csharp/03-repository](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp/03-repository): the
repositories `dgw build` generates, on the connection to the gateway.

```csharp
var countries = new CountryRepository(client);
var states = new StateRepository(client);

var country = new Country { Name = "Argentina", Iso3 = "ARG", States = [new State { Id = 1, Name = "Bs As" }, new State { Id = 2, Name = "Cordoba" }] };
await countries.InsertAsync(country, "p => p.states");
var arg = await countries.Query().Filter("p => p.iso3 == 'ARG'").FirstAsync() ?? throw new Exception("ARG is not there");
arg.Name += "1";
await countries.UpdateAsync(arg);
await states.Query().Filter("p => p.countryCode == 'ARG'").DeleteAllAsync();
await countries.DeleteAsync(arg);
```

## 04 Repository query {#repository-query}

[labs/csharp/04-repository-query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp/04-repository-query):
the queries of a repository by their clauses ([A query by its clauses](Repositories.md#query)).

```csharp
await countries.Query().Include("p => p.states").BulkInsertAsync(data);
var query = countries.Query()
    .Filter("p => p.name.startsWith('A')")
    .Map("p => { country: p.name, code: p.iso3 }")
    .Sort("p => p.country");
Console.WriteLine(query.Text);
var first = await countries.Query()
    .Filter("p => p.name.startsWith(letter)")
    .Include("p => p.states.filter(s => s.name.startsWith('B'))")
    .Sort("p => p.name")
    .FirstAsync(new { letter = "B" });
```

## 05 Transaction {#transaction}

[labs/csharp/05-transaction](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp/05-transaction):
several writes in one script of λORM (the gateway with `scripts: { enabled: true }`); a script that fails after it
wrote leaves nothing written ([Transactions](Transactions.md)).

```csharp
const string insertAndFail = """
    orm.execute("Countries.insert()", country);
    throw { status: 422, message: "something went wrong after the insert" }
    """;
try
{
    await client.ExecuteScriptAsync(insertAndFail, new { country = new Country { Name = "Brazil", Iso3 = "BRA" } });
}
catch (GatewayException e)
{
    Console.WriteLine($"rolled back: {e.Status} {e.Message}");
}
var bra = await client.ExecuteAsync<List<Country>>("Countries.filter(p => p.iso3 == 'BRA')");   // empty
```

## 06 Typed query {#typed-query}

[labs/csharp/06-typed-query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp/06-typed-query): the
queries of a repository with the metamodel `QCountry` of `Metamodel.cs`; their values go to the data as variables
([Typed queries](Repositories.md#typed)).

```csharp
var query = countries.Query(p => new QCountry(p))
    .Filter(p => p.Name.StartsWith("A"))
    .Map(p => Projection.Of("country", p.Name).And("code", p.Iso3))
    .Sort(p => p.Name);
Console.WriteLine(query.Text);   // the values are _v1, _v2… of its data

var many = states.Query(s => new QState(s))
    .Having(s => Fn.Count() > 30)
    .Map(s => Projection.Of("country", s.Country.Name).And("states", Fn.Count()))
    .Sort(s => s.Country.Name);
```

## 10 Fetch and read {#fetch}

[labs/csharp/10-fetch](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp/10-fetch): the
`AdminClient` with a session of the API key; what λORM reads of a database (`StructureAsync`) and how it differs from
the schema (`fetch`) ([Administration](Admin.md)).

```csharp
using var admin = new AdminClient("http://localhost:9292");
await admin.LoginAsync(AdminClient.ApiKey(Environment.GetEnvironmentVariable("LAB_API_KEY")!));
var structure = await admin.StructureAsync("lab");
var fetch = await admin.CommandAsync("lab", "fetch");
await admin.LogoutAsync();
```

## 11 Pull {#pull}

[labs/csharp/11-pull](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp/11-pull): `pull` from the
application: its preview (the diff of the `lambdaORM.yaml`) and its job; the gateway writes the `lambdaORM.yaml`
keeping its comments, and a `fetch` after it finds no differences.

```csharp
var preview = await admin.PreviewAsync("lab", "pull");
Console.WriteLine($"pull will change the lambdaORM.yaml: +{preview["diff"]?["added"]} -{preview["diff"]?["removed"]} lines");
var pulled = await admin.CommandAsync("lab", "pull");
```

## 12 Introspect {#introspect}

[labs/csharp/12-introspect](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp/12-introspect):
`introspect` from the application: the entities of the data of `countries.json` in the schema, and their tables.

```csharp
var request = new CommandRequest { Data = JsonNode.Parse(File.ReadAllText("countries.json")), Name = "Countries" };
var preview = await admin.PreviewAsync("lab", "introspect", request);   // the diff, the rows, the sentences
var job = await admin.CommandAsync("lab", "introspect", request);
```

## 13 Incorporate {#incorporate}

[labs/csharp/13-incorporate](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp/13-incorporate):
`incorporate`: the schema, the tables and the data from `countries.json`, then a query with the client.

```csharp
var job = await admin.CommandAsync("lab", "incorporate", request);
await using var client = await GatewayClient.ConnectAsync("http://localhost:9291/lab",
    new GatewayOptions { ApiKey = Environment.GetEnvironmentVariable("LAB_API_KEY") });
var argentina = await client.ExecuteAsync("Countries.include(p => [p.region, p.timezones]).filter(p => p.name == name)",
    new { name = "Argentina" });
```

The labs of every client and of `dgw`: [Labs](../../labs/index.md).
