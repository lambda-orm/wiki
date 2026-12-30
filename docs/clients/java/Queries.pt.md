# Consultas {#queries}

Uma consulta é um texto da [linguagem de consultas do λORM](../../queries/Query-Language.md)
(`Products.filter(p => p.price > minPrice)`), e seus dados são suas variáveis. O gateway a verifica contra o schema e
as permissões da credencial, a planeja sobre as fontes do stage e a executa.

## execute {#execute}

| | |
| --- | --- |
| `execute(query)` | uma consulta sem variáveis: seu resultado como `JsonNode` |
| `execute(query, data, options)` | com suas variáveis e opções (ambas podem ser null): `JsonNode` |
| `execute(query, data, options, Product.class)` | seu resultado decodificado numa classe (um array, `Product[].class`, para uma lista) |
| `execute(query, data, options, new TypeReference<List<Product>>() {})` | seu resultado decodificado num tipo genérico |

`data` é um `Map`, um record, um POJO ou um `JsonNode`: o Jackson o escreve como as variáveis da consulta. O
resultado é o que a consulta responde: as linhas de uma leitura (uma lista, ou um objeto com `first()`), as chaves de
um `insert`, o número de linhas de um `update` ou de um `delete`.

```java
record Product(String name, double price) {}

// a read into a list of records
List<Product> expensive = gw.execute(
	"Products.filter(p => p.price > minPrice).map(p => ({ name: p.name, price: p.price })).sort(p => desc(p.price))",
	Map.of("minPrice", 50), null, new TypeReference<List<Product>>() {});

// a read as JSON
JsonNode beverages = gw.execute("Categories.filter(p => p.name == name).include(p => p.products)",
	Map.of("name", "Beverages"), null);
System.out.println(beverages.get(0).get("products").size());

// a write: what it answers
JsonNode keys = gw.execute("Categories.insert()", Map.of("name", "Drinks", "description", "Soft drinks"), null);
JsonNode count = gw.execute("Products.update(p => ({ price: p.price * 1.1 })).filter(p => p.categoryId == id)",
	Map.of("id", 1), null);
```

Uma leitura do λORM omite as propriedades cujo valor é null, `""` ou `[]`: mapeie suas classes para que uma
propriedade ausente seja null (o Jackson faz isso por padrão), ou peça-as com `includeNull` e `includeEmpty`.

## Como as linhas chegam {#rows}

Desde a 0.12.0, com um gateway ≥ 9.50.0 e por `http(s)://`, as linhas chegam em binário (`application/vnd.lambdaorm.rows`) e vão
direto para as suas classes: `execute`, as consultas nomeadas, as transações e os streams. Não há nada a mudar: os valores são os mesmos que com JSON, e com um
gateway anterior, por WebSocket e por MCP é JSON.

São lidas enquanto chegam. Para resultados grandes:

- Um objeto que está em várias linhas (o cliente dos seus pedidos) chega uma vez. Um **record** é então o mesmo objeto em todas; uma
  classe que pode mudar é um por linha, a menos que `.sharedObjects()` diga que podem ser compartilhados.
- As datas de `java.time` não precisam de nenhum módulo do Jackson. Um campo com seu próprio `@JsonDeserialize` funciona, mas é mais lento.
- Para percorrer as linhas sem guardá-las: [`readRows`](Streams.md#stream).

## As opções de uma consulta {#options}

`QueryOptions` é um builder; null usa as opções da conexão.

| `new QueryOptions()` | |
| --- | --- |
| `.stage(stage)` | o stage onde a consulta roda (por padrão o da conexão) |
| `.view(view)` | a view do schema que a consulta vê: um `view.role` da credencial ([Conexão](Connection.md#stage-view)) |
| `.context(map)` | as chaves do contexto que o schema deixa um cliente escolher ([O contexto](../../data-gateway/Security.md#context)) (gateway ≥ 9.8) |
| `.chunkSize(n)` | as linhas de cada sentença de um include |
| `.maxRows(n)` | uma consulta entre fontes: as linhas que pode trazer para ordenar ou agrupar em memória ([Entre fontes](../../queries/CrossSource.md)) |
| `.tryAllCan(true)` | uma escrita testa todas as restrições e responde todas as que falham, não só a primeira |
| `.includeNull(true)` | uma leitura mantém as propriedades cujo valor é null |
| `.includeEmpty(true)` | uma leitura mantém as propriedades cujo valor é `""` ou `[]` (um include sem linhas) |
| `.batchSize(n)` | só para `stream`: as linhas de cada lote, de 1 a 10 000 ([Streams](Streams.md)) |

```java
JsonNode rows = gw.execute("Orders.include(p => p.details).page(1, 50)", null,
	new QueryOptions().stage("reports").view("shop.auditor").includeNull(true));
```

## O que uma consulta faria {#plan}

Sem executá-la, o gateway diz o que uma consulta precisa e o que executaria ([Metadados](../../queries/Metadata.md)):

| | |
| --- | --- |
| `plan(query, options)` → `ObjectNode` | as sentenças que executaria, em qual fonte e dialeto |
| `metadata(query)` → `ObjectNode` | o que lê e retorna |
| `model(query)` → `List<ObjectNode>` | as propriedades que retorna, com seus tipos |
| `parameters(query)` → `List<ObjectNode>` | as variáveis de que precisa, com seus tipos |
| `constraints(query)` → `ObjectNode` | as restrições que uma escrita verifica |

```java
ObjectNode plan = gw.plan("Customers.filter(p => p.country == country).include(p => p.orders)", null);
System.out.println(plan.toPrettyString());          // the SELECT of each source, by its dialect
gw.parameters("Customers.filter(p => p.country == country)")
	.forEach(p -> System.out.println(p.get("name").asText() + ": " + p.get("type").asText()));   // country: string
```

## Consultas nomeadas {#named}

Os projetos da aplicação de um schema declaram consultas por nome ([Projetos](../../data-gateway/Admin.md#projects)):
`[<namespace>.]<query>`, como `Northwind.customersOf`. Uma credencial vê as que seu papel pode executar.

| | |
| --- | --- |
| `queries()` → `List<NamedQuery>` | as consultas nomeadas: `name`, `description`, `parameters`, `model`, `writes` |
| `query(name, data, options)` → `JsonNode` | executa uma pelo nome, com seus parâmetros |
| `query(name, data, options, Customer[].class)` | o mesmo, decodificado numa classe |

```java
for (NamedQuery q : gw.queries()) System.out.println(q.name() + (q.writes() ? " (writes)" : ""));
Customer[] customers = gw.query("Northwind.customersOf", Map.of("country", "Argentina"), null, Customer[].class);
```

No MCP cada consulta nomeada é a ferramenta `query_[<namespace>__]<query>` (o nome de uma ferramenta não tem ponto); o
cliente a chama por você. `queries()` funciona por REST, e por WebSocket e MCP com um gateway ≥ 9.6.
`POST /queries/{name}` executa só os elementos de `type: query`; um script de um projeto é executado a partir de um
script com `orm.executeQuery` ([Scripts](#scripts)).

## Procedures {#procedures}

`callProcedure(name, parameters, options)` chama uma procedure ou uma função de um banco de dados que o schema declara
(`domain.procedures`; o papel precisa da ação `call`). Responde `{ out, rows, value }`: seus parâmetros de saída, suas
linhas e o valor de uma função. Por REST (`POST /call/{name}`), WebSocket (`procedure.call`) e MCP (`orm_call`,
gateway ≥ 9.6). As opções dão o stage e a view.

```java
JsonNode result = gw.callProcedure("customerTotals", Map.of("customerId", "ALFKI"), null);
double total = result.path("out").path("total").asDouble();
JsonNode rows = result.path("rows");
```

## Scripts {#scripts}

`executeScript(script, data, options)` executa um [script do λORM](../../usage/Script.md) numa transação: tudo é
escrito, ou nada. Responde o valor da sua última instrução (`JsonNode`, ou uma classe com
`executeScript(script, data, options, type)`). O gateway precisa de `scripts: { enabled: true }` e o papel da ação
`script`.

```java
// a script of λORM: its statements run in the gateway, in one transaction
String script = """
	orm.execute("Countries.insert().include(p => p.states)", country);
	orm.execute("Countries.updateAll(p => ({ name: name })).filter(p => p.iso3 == iso3)", { name: "Argentina!", iso3: country.iso3 });
	orm.execute("Countries.filter(p => p.iso3 == iso3).include(p => p.states)", { iso3: country.iso3 })
	""";
Country[] committed = gw.executeScript(script, Map.of("country", argentina), null, Country[].class);
```

Num script há `orm.execute(query, data)` e `orm.executeQuery(name, data, options)` (uma consulta nomeada, ou um script
de um projeto depois que seus testes passam). Seus limites são os da configuração do gateway
(`scripts: { maxLength: 20000, timeoutMs: 30000, maxIterations: 100000 }`): `ScriptOptions` tem `timeout(ms)` e
`maxIterations(n)`, além de todas as opções de `QueryOptions`, mas o gateway mantém seus próprios limites. Um script
que lança (`throw { status: 422, message: "…" }`) é uma `GatewayException` com esse status, e nada dele fica. Mais em
[Transações](Transactions.md).

## O schema {#schema}

`gw.schema()` lê o schema como o gateway o carregou, com o que a credencial pode ver. Um nome que não existe é
`NOT_FOUND`.

| `gw.schema()` | |
| --- | --- |
| `.get()` | o schema inteiro |
| `.version()` | sua versão (`VersionInfo`) |
| `.domain()` | o domínio: entidades e enums |
| `.entities()`, `.entities(view)` | as entidades do domínio; as do domínio de uma view (gateway ≥ 9.5): as que ela tem, com as propriedades que mostra |
| `.entity(name)` | uma entidade |
| `.enums()`, `.enumOf(name)` | os enums, um enum |
| `.sources()`, `.source(name)` | as fontes (`Source`: `name`, `dialect`, `mapping`, `capabilities`, `entities`) |
| `.mappings()`, `.mapping(name)`, `.entityMapping(mapping, entity)` | os mappings, um mapping, uma entidade de um mapping |
| `.stages()`, `.stage(name)` | os stages, um stage |
| `.views()` | as views que a credencial pode usar |
| `.typings()` | as declarações TypeScript do domínio (REST; WebSocket e MCP com um gateway ≥ 9.6) |
| `.search(text)` → `DomainSearch` | as entidades, propriedades e relações cujo nome contém o texto, como linhas compactas (`matches`, `more`, `hint`, `didYouMean`) |
| `.describe(List.of(…))` → `DescribedEntities` | algumas entidades, duas linhas cada; os nomes que não existem à parte, com os mais próximos |

`search` e `describe` são para schemas grandes: um agente, ou uma ferramenta, lê o que precisa sem o domínio inteiro.

```java
for (Source s : gw.schema().sources()) {
	System.out.println(s.name() + " " + s.dialect() + (s.capabilities() != null && s.capabilities().transactions() ? " (transactions)" : ""));
}
gw.schema().search("customer").matches().forEach(System.out::println);
```

`Source.capabilities()` (gateway ≥ 9.6) diz o que a fonte pode fazer: `transactions`, `locks`, `joins`, `sequences`.

## Os stages {#stages}

`gw.stage()` trabalha sobre os dados de um stage (o papel precisa das ações de cada um):

| `gw.stage()` | |
| --- | --- |
| `.exists(stage)` | se o stage tem suas tabelas |
| `.export(stage)` → `ObjectNode` | os dados do stage (o `SchemaData` do λORM) |
| `.importData(stage, data)` | carrega dados, como `export` os dá, no stage |

```java
ObjectNode data = gw.stage().export("default");
gw.stage().importData("test", data);
```

Criar as tabelas de um stage (`push`), apagá-las e os outros comandos são do [cliente de administração](Admin.md).

## O gateway {#gateway}

| | |
| --- | --- |
| `gw.general().version()` | a versão do gateway (`VersionInfo`) |
| `gw.general().health()` | se está no ar (`Health`: `message`, `time`, `uptime`) |
| `gw.general().ping()` | que responde, sem verificar o schema (`Pong`); no MCP, o `ping` do próprio MCP |
| `gw.general().schemas()` | os schemas do gateway e seu estado (`SchemaState`: `path`, `status`, `since`, `restarts`, `error`), numa conexão à sua raiz (uma URL sem schema); REST e WebSocket |
| `gw.whoami()` | a credencial: `name`, `permissions`, `schema`, `scripts`, e o resto em `other()` (a view e o stage escolhidos, os que pode escolher, o que seu papel lê e escreve por entidade); REST, e WebSocket e MCP com um gateway ≥ 9.6 |

```java
try (GatewayClient root = GatewayClient.connect("http://localhost:8080", options)) {
	root.general().schemas().forEach(s -> System.out.println(s.path() + " " + s.status()));
}
Whoami me = gw.whoami();
System.out.println(me.name() + " " + me.permissions() + " " + me.other().get("view"));
```

## Ainda não disponível {#not-yet}

O cliente tem estas operações, mas o gateway responde `501` a elas (uma `GatewayException` com `status()` 501):

- `executeQueued(query, topic, data, chunk, options)`: uma consulta enfileirada para rodar em segundo plano.
- `approval(id)` e `GatewayClient.isApprovalPending(result)`: uma escrita que espera uma pessoa aprová-la.
