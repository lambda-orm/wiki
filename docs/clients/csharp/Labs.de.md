# Labs {#labs}

Die [C#-Labs](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp) des Repositorys
[data-gateway-labs](https://github.com/lambda-orm/data-gateway-labs) sind vollständige Programme, Schritt für Schritt,
ab einem leeren Ordner: das Gateway und die Datenbank in docker compose, das Schema und eine Konsolenanwendung mit
`LambdaOrm.DataGateway.Client`. Sie brauchen das Data Gateway 9.3.0 oder neuer und den Client 0.6.0 oder neuer (06
braucht das Gateway 9.6.0 und den Client 0.7.0).

| Lab | Was es zeigt | Datenbank |
| --- | --- | --- |
| [01 Basic](#basic) | `dgw build -l csharp`, Einfügen mit Relationen, Lesen ins Modell | PostgreSQL |
| [02 Queries](#queries) | include, sort, page, map, Aggregate, Variablen | PostgreSQL |
| [03 Repository](#repository) | die Repositories von `dgw build`: insert, first, update, delete | PostgreSQL |
| [04 Repository query](#repository-query) | die Abfragen eines Repositorys über ihre Klauseln | PostgreSQL |
| [05 Transaction](#transaction) | mehrere Schreibvorgänge in einem Skript; ein scheiterndes Skript hinterlässt nichts | PostgreSQL |
| [06 Typed query](#typed-query) | das Metamodell `QCountry`: typisierte Abfragen | PostgreSQL |
| [10 Fetch and read](#fetch) | `AdminClient`: die Struktur einer Datenbank, `fetch` | MariaDB |
| [11 Pull](#pull) | `pull` aus der Anwendung: seine Vorschau und sein Job | MariaDB |
| [12 Introspect](#introspect) | `introspect`: die Entitäten einiger Daten im Schema | MariaDB |
| [13 Incorporate](#incorporate) | `incorporate`: das Schema, die Tabellen und die Daten aus einer Datendatei | MariaDB |

## Wie ein Lab läuft {#run}

Jede README legt alle Dateien des Labs an: `.env`, `lambdaORM.yaml`, `data-gateway.config.yaml`,
`docker-compose.yaml` und `Program.cs`. Was sie brauchen:

- das [.NET SDK](https://dotnet.microsoft.com/download) 8 oder neuer, und Docker;
- die Labs 01 bis 06: `dgw`, die Kommandozeile des Data Gateways
  (`go install github.com/lambda-orm/data-gateway/packages/cli/cmd/dgw@latest`, [dgw](../cli/index.md)).

Das Gateway jedes Labs bietet das Schema `lab` aus `/workspace/lab` an, mit einem Benutzer, der die Rolle
`lab.default.owner` und den API-Schlüssel aus `LAB_API_KEY` hat:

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

Die Schritte der Labs 01 bis 06:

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

Die Labs 10 bis 13 nutzen `dgw` nicht: Die Anwendung selbst verwaltet das Gateway mit `AdminClient`. Ihre Datenbank
ist MariaDB mit Northwind (10, 11: `docker exec -i lab-mariadb mariadb -uroot -proot test < northwind-mysql.sql`) oder
leer (12, 13: die Daten kommen aus `countries.json`), und `docker compose down` beendet sie.

## 01 Basic {#basic}

[labs/csharp/01-basic](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp/01-basic): das
Modell mit `dgw build` erzeugen, die Länder einer Datei mit ihren Bundesstaaten einfügen und eine Abfrage ins Modell
lesen.

```csharp
await using var client = await GatewayClient.ConnectAsync("http://localhost:9291/lab",
    new GatewayOptions { ApiKey = Environment.GetEnvironmentVariable("LAB_API_KEY") });

var data = JsonSerializer.Deserialize<List<Country>>(File.ReadAllText("data.json"), GatewayClient.Json)!;
await client.ExecuteAsync("Countries.bulkInsert().include(p => p.states)", data);

var result = await client.ExecuteAsync<List<Country>>(
    "Countries.filter(p => p.iso3 == 'ARG').include(p => p.states.map(p => p.name).filter(p => p.name.startsWith('C')))");
```

## 02 Queries {#queries}

[labs/csharp/02-queries](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp/02-queries): Abfragen von
λORM als Text, ihre Zeilen ins Modell oder in einen Record des Programms gelesen (die Form eines Maps).

```csharp
var countries = await client.ExecuteAsync<List<Country>>("Countries.include(p => p.states.map(p => p.name)).sort(p => p.name).page(1, 3)");
var regions = await client.ExecuteAsync<List<ByRegion>>("Countries.map(p => { region: p.region, count: count(p.iso3) }).sort(p => desc(p.count))");
var inRegion = await client.ExecuteAsync("Countries.filter(p => p.region == region).map(p => p.name).sort(p => p.name).page(1, 5)",
    new { region = "Oceania" });

record ByRegion(string Region, int Count);
```

## 03 Repository {#repository}

[labs/csharp/03-repository](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp/03-repository): die
Repositories, die `dgw build` erzeugt, auf der Verbindung zum Gateway.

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
die Abfragen eines Repositorys über ihre Klauseln ([Eine Abfrage über ihre Klauseln](Repositories.md#query)).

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
mehrere Schreibvorgänge in einem Skript von λORM (das Gateway mit `scripts: { enabled: true }`); ein Skript, das nach
dem Schreiben scheitert, hinterlässt nichts ([Transaktionen](Transactions.md)).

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

[labs/csharp/06-typed-query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp/06-typed-query): die
Abfragen eines Repositorys mit dem Metamodell `QCountry` aus `Metamodel.cs`; ihre Werte gehen als Variablen in die
Daten ([Typisierte Abfragen](Repositories.md#typed)).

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

[labs/csharp/10-fetch](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp/10-fetch): der
`AdminClient` mit einer Sitzung des API-Schlüssels; was λORM von einer Datenbank liest (`StructureAsync`) und wie sie
sich vom Schema unterscheidet (`fetch`) ([Administration](Admin.md)).

```csharp
using var admin = new AdminClient("http://localhost:9292");
await admin.LoginAsync(AdminClient.ApiKey(Environment.GetEnvironmentVariable("LAB_API_KEY")!));
var structure = await admin.StructureAsync("lab");
var fetch = await admin.CommandAsync("lab", "fetch");
await admin.LogoutAsync();
```

## 11 Pull {#pull}

[labs/csharp/11-pull](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp/11-pull): `pull` aus der
Anwendung: seine Vorschau (der Diff der `lambdaORM.yaml`) und sein Job; das Gateway schreibt die `lambdaORM.yaml` mit
ihren Kommentaren, und ein `fetch` danach findet keine Unterschiede.

```csharp
var preview = await admin.PreviewAsync("lab", "pull");
Console.WriteLine($"pull will change the lambdaORM.yaml: +{preview["diff"]?["added"]} -{preview["diff"]?["removed"]} lines");
var pulled = await admin.CommandAsync("lab", "pull");
```

## 12 Introspect {#introspect}

[labs/csharp/12-introspect](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp/12-introspect):
`introspect` aus der Anwendung: die Entitäten der Daten von `countries.json` im Schema, und ihre Tabellen.

```csharp
var request = new CommandRequest { Data = JsonNode.Parse(File.ReadAllText("countries.json")), Name = "Countries" };
var preview = await admin.PreviewAsync("lab", "introspect", request);   // the diff, the rows, the sentences
var job = await admin.CommandAsync("lab", "introspect", request);
```

## 13 Incorporate {#incorporate}

[labs/csharp/13-incorporate](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp/13-incorporate):
`incorporate`: das Schema, die Tabellen und die Daten aus `countries.json`, danach eine Abfrage mit dem Client.

```csharp
var job = await admin.CommandAsync("lab", "incorporate", request);
await using var client = await GatewayClient.ConnectAsync("http://localhost:9291/lab",
    new GatewayOptions { ApiKey = Environment.GetEnvironmentVariable("LAB_API_KEY") });
var argentina = await client.ExecuteAsync("Countries.include(p => [p.region, p.timezones]).filter(p => p.name == name)",
    new { name = "Argentina" });
```

Die Labs aller Clients und von `dgw`: [Labs](../../labs/index.md).
