# Labs {#labs}

Os [labs de C#](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp) do repositório
[data-gateway-labs](https://github.com/lambda-orm/data-gateway-labs) são programas completos, passo a passo, a partir
de uma pasta vazia: o gateway e o banco de dados em docker compose, o schema, e uma aplicação de console com
`LambdaOrm.DataGateway.Client`. Precisam do Data Gateway 9.3.0 ou posterior e do cliente 0.6.0 ou posterior (o 06
precisa do gateway 9.6.0 e do cliente 0.7.0).

| Lab | O que mostra | Banco de dados |
| --- | --- | --- |
| [01 Basic](#basic) | `dgw build -l csharp`, inserir com relações, ler no modelo | PostgreSQL |
| [02 Queries](#queries) | include, sort, page, map, agregados, variáveis | PostgreSQL |
| [03 Repository](#repository) | os repositórios de `dgw build`: insert, first, update, delete | PostgreSQL |
| [04 Repository query](#repository-query) | as consultas de um repositório por suas cláusulas | PostgreSQL |
| [05 Transaction](#transaction) | várias escritas num script; um script que falha não deixa nada | PostgreSQL |
| [06 Typed query](#typed-query) | o metamodelo `QCountry`: consultas tipadas | PostgreSQL |
| [10 Fetch and read](#fetch) | `AdminClient`: a estrutura de um banco de dados, `fetch` | MariaDB |
| [11 Pull](#pull) | `pull` a partir da aplicação: sua prévia e seu job | MariaDB |
| [12 Introspect](#introspect) | `introspect`: as entidades de uns dados no schema | MariaDB |
| [13 Incorporate](#incorporate) | `incorporate`: o schema, as tabelas e os dados a partir de um arquivo de dados | MariaDB |

## Como um lab roda {#run}

Cada README cria todos os arquivos do lab: `.env`, `lambdaORM.yaml`, `data-gateway.config.yaml`,
`docker-compose.yaml` e `Program.cs`. O que precisam:

- o [SDK do .NET](https://dotnet.microsoft.com/download) 8 ou posterior, e Docker;
- os labs 01 a 06: `dgw`, a linha de comando do Data Gateway
  (`go install github.com/lambda-orm/data-gateway/packages/cli/cmd/dgw@latest`, [dgw](../cli/index.md)).

O gateway de cada lab serve o schema `lab` a partir de `/workspace/lab`, com um usuário que tem o papel
`lab.default.owner` e a API key de `LAB_API_KEY`:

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

Os passos dos labs 01 a 06:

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

Os labs 10 a 13 não usam `dgw`: a própria aplicação administra o gateway com `AdminClient`. Seu banco de dados é
MariaDB com Northwind (10, 11: `docker exec -i lab-mariadb mariadb -uroot -proot test < northwind-mysql.sql`) ou vazio
(12, 13: os dados vêm de `countries.json`), e `docker compose down` os termina.

## 01 Basic {#basic}

[labs/csharp/01-basic](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp/01-basic): gerar o
modelo com `dgw build`, inserir os países de um arquivo com seus estados, e ler uma consulta no modelo.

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
λORM como texto, suas linhas lidas no modelo ou num record do programa (a forma de um map).

```csharp
var countries = await client.ExecuteAsync<List<Country>>("Countries.include(p => p.states.map(p => p.name)).sort(p => p.name).page(1, 3)");
var regions = await client.ExecuteAsync<List<ByRegion>>("Countries.map(p => { region: p.region, count: count(p.iso3) }).sort(p => desc(p.count))");
var inRegion = await client.ExecuteAsync("Countries.filter(p => p.region == region).map(p => p.name).sort(p => p.name).page(1, 5)",
    new { region = "Oceania" });

record ByRegion(string Region, int Count);
```

## 03 Repository {#repository}

[labs/csharp/03-repository](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp/03-repository): os
repositórios que `dgw build` gera, sobre a conexão ao gateway.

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
as consultas de um repositório por suas cláusulas ([Uma consulta por suas cláusulas](Repositories.md#query)).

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
várias escritas num script de λORM (o gateway com `scripts: { enabled: true }`); um script que falha depois de
escrever não deixa nada escrito ([Transações](Transactions.md)).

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

[labs/csharp/06-typed-query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp/06-typed-query): as
consultas de um repositório com o metamodelo `QCountry` de `Metamodel.cs`; seus valores vão para os dados como
variáveis ([Consultas tipadas](Repositories.md#typed)).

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

[labs/csharp/10-fetch](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp/10-fetch): o
`AdminClient` com uma sessão da API key; o que λORM lê de um banco de dados (`StructureAsync`) e em que difere do
schema (`fetch`) ([Administração](Admin.md)).

```csharp
using var admin = new AdminClient("http://localhost:9292");
await admin.LoginAsync(AdminClient.ApiKey(Environment.GetEnvironmentVariable("LAB_API_KEY")!));
var structure = await admin.StructureAsync("lab");
var fetch = await admin.CommandAsync("lab", "fetch");
await admin.LogoutAsync();
```

## 11 Pull {#pull}

[labs/csharp/11-pull](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp/11-pull): `pull` a partir da
aplicação: sua prévia (o diff do `lambdaORM.yaml`) e seu job; o gateway escreve o `lambdaORM.yaml` mantendo seus
comentários, e um `fetch` depois não encontra diferenças.

```csharp
var preview = await admin.PreviewAsync("lab", "pull");
Console.WriteLine($"pull will change the lambdaORM.yaml: +{preview["diff"]?["added"]} -{preview["diff"]?["removed"]} lines");
var pulled = await admin.CommandAsync("lab", "pull");
```

## 12 Introspect {#introspect}

[labs/csharp/12-introspect](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp/12-introspect):
`introspect` a partir da aplicação: as entidades dos dados de `countries.json` no schema, e suas tabelas.

```csharp
var request = new CommandRequest { Data = JsonNode.Parse(File.ReadAllText("countries.json")), Name = "Countries" };
var preview = await admin.PreviewAsync("lab", "introspect", request);   // the diff, the rows, the sentences
var job = await admin.CommandAsync("lab", "introspect", request);
```

## 13 Incorporate {#incorporate}

[labs/csharp/13-incorporate](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp/13-incorporate):
`incorporate`: o schema, as tabelas e os dados a partir de `countries.json`, e depois uma consulta com o cliente.

```csharp
var job = await admin.CommandAsync("lab", "incorporate", request);
await using var client = await GatewayClient.ConnectAsync("http://localhost:9291/lab",
    new GatewayOptions { ApiKey = Environment.GetEnvironmentVariable("LAB_API_KEY") });
var argentina = await client.ExecuteAsync("Countries.include(p => [p.region, p.timezones]).filter(p => p.name == name)",
    new { name = "Argentina" });
```

Os labs de todos os clientes e do `dgw`: [Labs](../../labs/index.md).
