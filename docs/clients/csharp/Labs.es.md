# Labs {#labs}

Los [labs de C#](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp) del repositorio
[data-gateway-labs](https://github.com/lambda-orm/data-gateway-labs) son programas completos, paso a paso, desde una
carpeta vacía: el gateway y la base de datos en docker compose, el schema, y una aplicación de consola con
`LambdaOrm.DataGateway.Client`. Necesitan el Data Gateway 9.3.0 o posterior y el cliente 0.6.0 o posterior (el 06
necesita el gateway 9.6.0 y el cliente 0.7.0).

| Lab | Qué muestra | Base de datos |
| --- | --- | --- |
| [01 Basic](#basic) | `dgw build -l csharp`, insertar con relaciones, leer en el modelo | PostgreSQL |
| [02 Queries](#queries) | include, sort, page, map, agregados, variables | PostgreSQL |
| [03 Repository](#repository) | los repositorios de `dgw build`: insert, first, update, delete | PostgreSQL |
| [04 Repository query](#repository-query) | las consultas de un repositorio por sus cláusulas | PostgreSQL |
| [05 Transaction](#transaction) | varias escrituras en un script; un script que falla no deja nada | PostgreSQL |
| [06 Typed query](#typed-query) | el metamodelo `QCountry`: consultas tipadas | PostgreSQL |
| [10 Fetch and read](#fetch) | `AdminClient`: la estructura de una base de datos, `fetch` | MariaDB |
| [11 Pull](#pull) | `pull` desde la aplicación: su vista previa y su job | MariaDB |
| [12 Introspect](#introspect) | `introspect`: las entidades de unos datos en el schema | MariaDB |
| [13 Incorporate](#incorporate) | `incorporate`: el schema, las tablas y los datos desde un archivo de datos | MariaDB |

## Cómo se ejecuta un lab {#run}

Cada README crea todos los archivos del lab: `.env`, `lambdaORM.yaml`, `data-gateway.config.yaml`,
`docker-compose.yaml` y `Program.cs`. Lo que necesitan:

- el [SDK de .NET](https://dotnet.microsoft.com/download) 8 o posterior, y Docker;
- los labs 01 a 06: `dgw`, la línea de comandos del Data Gateway
  (`go install github.com/lambda-orm/data-gateway/packages/cli/cmd/dgw@latest`, [dgw](../cli/index.md)).

El gateway de cada lab sirve el schema `lab` desde `/workspace/lab`, con un usuario que tiene el rol
`lab.default.owner` y la API key de `LAB_API_KEY`:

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

Los pasos de los labs 01 a 06:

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

Los labs 10 a 13 no usan `dgw`: la propia aplicación administra el gateway con `AdminClient`. Su base de datos es
MariaDB con Northwind (10, 11: `docker exec -i lab-mariadb mariadb -uroot -proot test < northwind-mysql.sql`) o vacía
(12, 13: los datos vienen de `countries.json`), y `docker compose down` los termina.

## 01 Basic {#basic}

[labs/csharp/01-basic](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp/01-basic): generar el
modelo con `dgw build`, insertar los países de un archivo con sus estados, y leer una consulta en el modelo.

```csharp
await using var client = await GatewayClient.ConnectAsync("http://localhost:9291/lab",
    new GatewayOptions { ApiKey = Environment.GetEnvironmentVariable("LAB_API_KEY") });

var data = JsonSerializer.Deserialize<List<Country>>(File.ReadAllText("data.json"), GatewayClient.Json)!;
await client.ExecuteAsync("Countries.bulkInsert().include(p => p.states)", data);

var result = await client.ExecuteAsync<List<Country>>(
    "Countries.filter(p => p.iso3 == 'ARG').include(p => p.states.map(p => p.name).filter(p => p.name.startsWith('C')))");
```

## 02 Queries {#queries}

[labs/csharp/02-queries](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp/02-queries): consultas de
λORM como texto, sus filas leídas en el modelo o en un record del programa (la forma de un map).

```csharp
var countries = await client.ExecuteAsync<List<Country>>("Countries.include(p => p.states.map(p => p.name)).sort(p => p.name).page(1, 3)");
var regions = await client.ExecuteAsync<List<ByRegion>>("Countries.map(p => { region: p.region, count: count(p.iso3) }).sort(p => desc(p.count))");
var inRegion = await client.ExecuteAsync("Countries.filter(p => p.region == region).map(p => p.name).sort(p => p.name).page(1, 5)",
    new { region = "Oceania" });

record ByRegion(string Region, int Count);
```

## 03 Repository {#repository}

[labs/csharp/03-repository](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp/03-repository): los
repositorios que genera `dgw build`, sobre la conexión al gateway.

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
las consultas de un repositorio por sus cláusulas ([Una consulta por sus cláusulas](Repositories.md#query)).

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
varias escrituras en un script de λORM (el gateway con `scripts: { enabled: true }`); un script que falla después de
escribir no deja nada escrito ([Transacciones](Transactions.md)).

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

[labs/csharp/06-typed-query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp/06-typed-query): las
consultas de un repositorio con el metamodelo `QCountry` de `Metamodel.cs`; sus valores van a los datos como variables
([Consultas tipadas](Repositories.md#typed)).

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

[labs/csharp/10-fetch](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp/10-fetch): el
`AdminClient` con una sesión de la API key; lo que λORM lee de una base de datos (`StructureAsync`) y en qué difiere del
schema (`fetch`) ([Administración](Admin.md)).

```csharp
using var admin = new AdminClient("http://localhost:9292");
await admin.LoginAsync(AdminClient.ApiKey(Environment.GetEnvironmentVariable("LAB_API_KEY")!));
var structure = await admin.StructureAsync("lab");
var fetch = await admin.CommandAsync("lab", "fetch");
await admin.LogoutAsync();
```

## 11 Pull {#pull}

[labs/csharp/11-pull](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp/11-pull): `pull` desde la
aplicación: su vista previa (el diff del `lambdaORM.yaml`) y su job; el gateway escribe el `lambdaORM.yaml`
conservando sus comentarios, y un `fetch` después no encuentra diferencias.

```csharp
var preview = await admin.PreviewAsync("lab", "pull");
Console.WriteLine($"pull will change the lambdaORM.yaml: +{preview["diff"]?["added"]} -{preview["diff"]?["removed"]} lines");
var pulled = await admin.CommandAsync("lab", "pull");
```

## 12 Introspect {#introspect}

[labs/csharp/12-introspect](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp/12-introspect):
`introspect` desde la aplicación: las entidades de los datos de `countries.json` en el schema, y sus tablas.

```csharp
var request = new CommandRequest { Data = JsonNode.Parse(File.ReadAllText("countries.json")), Name = "Countries" };
var preview = await admin.PreviewAsync("lab", "introspect", request);   // the diff, the rows, the sentences
var job = await admin.CommandAsync("lab", "introspect", request);
```

## 13 Incorporate {#incorporate}

[labs/csharp/13-incorporate](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp/13-incorporate):
`incorporate`: el schema, las tablas y los datos desde `countries.json`, y luego una consulta con el cliente.

```csharp
var job = await admin.CommandAsync("lab", "incorporate", request);
await using var client = await GatewayClient.ConnectAsync("http://localhost:9291/lab",
    new GatewayOptions { ApiKey = Environment.GetEnvironmentVariable("LAB_API_KEY") });
var argentina = await client.ExecuteAsync("Countries.include(p => [p.region, p.timezones]).filter(p => p.name == name)",
    new { name = "Argentina" });
```

Los labs de todos los clientes y de `dgw`: [Labs](../../labs/index.md).
