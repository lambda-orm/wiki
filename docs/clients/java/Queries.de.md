# Abfragen {#queries}

Eine Abfrage ist ein Text der [Abfragesprache von λORM](../../queries/Query-Language.md)
(`Products.filter(p => p.price > minPrice)`), und ihre Daten sind ihre Variablen. Das Gateway prüft sie gegen das
Schema und die Berechtigungen der Anmeldedaten, plant sie auf den Quellen des Stages und führt sie aus.

## execute {#execute}

| | |
| --- | --- |
| `execute(query)` | eine Abfrage ohne Variablen: ihr Ergebnis als `JsonNode` |
| `execute(query, data, options)` | mit Variablen und Optionen (beide dürfen null sein): `JsonNode` |
| `execute(query, data, options, Product.class)` | ihr Ergebnis in eine Klasse dekodiert (ein Array, `Product[].class`, für eine Liste) |
| `execute(query, data, options, new TypeReference<List<Product>>() {})` | ihr Ergebnis in einen generischen Typ dekodiert |

`data` ist eine `Map`, ein Record, ein POJO oder ein `JsonNode`: Jackson schreibt es als die Variablen der Abfrage. Das
Ergebnis ist, was die Abfrage antwortet: die Zeilen eines Lesens (eine Liste, oder ein Objekt mit `first()`), die
Schlüssel eines `insert`, die Anzahl der Zeilen eines `update` oder `delete`.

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

Ein Lesen von λORM lässt die Eigenschaften weg, deren Wert null, `""` oder `[]` ist: bilden Sie Ihre Klassen so ab,
dass eine fehlende Eigenschaft null ist (Jackson tut das standardmäßig), oder verlangen Sie sie mit `includeNull` und
`includeEmpty`.

## Wie die Zeilen ankommen {#rows}

Seit 0.12.0, mit einem Gateway ≥ 9.50.0 und über `http(s)://`, kommen die Zeilen binär an (`application/vnd.lambdaorm.rows`) und gehen
direkt in Ihre Klassen: `execute`, die benannten Abfragen, die Transaktionen und die Streams. Es ist nichts zu ändern: Die Werte sind dieselben wie mit JSON, und mit einem
älteren Gateway, über WebSocket und über MCP ist es JSON.

Sie werden gelesen, während sie ankommen. Für große Ergebnisse:

- Ein Objekt, das in mehreren Zeilen steht (der Kunde seiner Bestellungen), kommt einmal. Ein **Record** ist dann in allen dasselbe Objekt;
  eine veränderbare Klasse ist eines pro Zeile, außer `.sharedObjects()` sagt, dass sie geteilt werden dürfen.
- Die Datumstypen von `java.time` brauchen kein Modul von Jackson. Ein Feld mit eigenem `@JsonDeserialize` funktioniert, ist aber langsamer.
- Um die Zeilen zu durchlaufen, ohne sie zu behalten: [`readRows`](Streams.md#stream).

## Die Optionen einer Abfrage {#options}

`QueryOptions` ist ein Builder; null nimmt die Optionen der Verbindung.

| `new QueryOptions()` | |
| --- | --- |
| `.stage(stage)` | der Stage, auf dem die Abfrage läuft (standardmäßig der der Verbindung) |
| `.view(view)` | die View des Schemas, die die Abfrage sieht: eine `view.role` der Anmeldedaten ([Verbindung](Connection.md#stage-view)) |
| `.context(map)` | die Schlüssel des Kontexts, die das Schema einen Client wählen lässt ([Der Kontext](../../data-gateway/Security.md#context)) (Gateway ≥ 9.8) |
| `.chunkSize(n)` | die Zeilen jedes Satzes eines Include |
| `.maxRows(n)` | eine Abfrage über mehrere Quellen: die Zeilen, die sie zum Sortieren oder Gruppieren in den Speicher holen darf ([Über Quellen hinweg](../../queries/CrossSource.md)) |
| `.tryAllCan(true)` | ein Schreiben prüft alle Constraints und antwortet alle, die scheitern, nicht nur den ersten |
| `.includeNull(true)` | ein Lesen behält die Eigenschaften, deren Wert null ist |
| `.includeEmpty(true)` | ein Lesen behält die Eigenschaften, deren Wert `""` oder `[]` ist (ein Include ohne Zeilen) |
| `.batchSize(n)` | nur für `stream`: die Zeilen jedes Batches, 1 bis 10 000 ([Streams](Streams.md)) |

```java
JsonNode rows = gw.execute("Orders.include(p => p.details).page(1, 50)", null,
	new QueryOptions().stage("reports").view("shop.auditor").includeNull(true));
```

## Was eine Abfrage tun würde {#plan}

Ohne sie auszuführen, sagt das Gateway, was eine Abfrage braucht und was sie ausführen würde
([Metadaten](../../queries/Metadata.md)):

| | |
| --- | --- |
| `plan(query, options)` → `ObjectNode` | die Sätze, die sie ausführen würde, auf welcher Quelle und in welchem Dialekt |
| `metadata(query)` → `ObjectNode` | was sie liest und zurückgibt |
| `model(query)` → `List<ObjectNode>` | die Eigenschaften, die sie zurückgibt, mit ihren Typen |
| `parameters(query)` → `List<ObjectNode>` | die Variablen, die sie braucht, mit ihren Typen |
| `constraints(query)` → `ObjectNode` | die Constraints, die ein Schreiben prüft |

```java
ObjectNode plan = gw.plan("Customers.filter(p => p.country == country).include(p => p.orders)", null);
System.out.println(plan.toPrettyString());          // the SELECT of each source, by its dialect
gw.parameters("Customers.filter(p => p.country == country)")
	.forEach(p -> System.out.println(p.get("name").asText() + ": " + p.get("type").asText()));   // country: string
```

## Benannte Abfragen {#named}

Die Projekte der Anwendung eines Schemas deklarieren Abfragen mit Namen
([Projekte](../../data-gateway/Admin.md#projects)): `[<namespace>.]<query>`, etwa `Northwind.customersOf`. Die
Anmeldedaten sehen die, die ihre Rolle ausführen darf.

| | |
| --- | --- |
| `queries()` → `List<NamedQuery>` | die benannten Abfragen: `name`, `description`, `parameters`, `model`, `writes` |
| `query(name, data, options)` → `JsonNode` | führt eine nach ihrem Namen aus, mit ihren Parametern |
| `query(name, data, options, Customer[].class)` | dasselbe, in eine Klasse dekodiert |

```java
for (NamedQuery q : gw.queries()) System.out.println(q.name() + (q.writes() ? " (writes)" : ""));
Customer[] customers = gw.query("Northwind.customersOf", Map.of("country", "Argentina"), null, Customer[].class);
```

Auf MCP ist jede benannte Abfrage das Tool `query_[<namespace>__]<query>` (ein Toolname hat keinen Punkt); der Client ruft
es für Sie auf. `queries()` funktioniert über REST, und über WebSocket und MCP mit einem Gateway ≥ 9.6.
`POST /queries/{name}` führt nur die Elemente mit `type: query` aus; ein Skript eines Projekts wird aus einem Skript mit
`orm.executeQuery` ausgeführt ([Skripte](#scripts)).

## Prozeduren {#procedures}

`callProcedure(name, parameters, options)` ruft eine Prozedur oder Funktion einer Datenbank auf, die das Schema
deklariert (`domain.procedures`; die Rolle braucht die Aktion `call`). Es antwortet `{ out, rows, value }`: ihre
Ausgabeparameter, ihre Zeilen und den Wert einer Funktion. Über REST (`POST /call/{name}`), WebSocket
(`procedure.call`) und MCP (`orm_call`, Gateway ≥ 9.6). Die Optionen geben Stage und View an.

```java
JsonNode result = gw.callProcedure("customerTotals", Map.of("customerId", "ALFKI"), null);
double total = result.path("out").path("total").asDouble();
JsonNode rows = result.path("rows");
```

## Skripte {#scripts}

`executeScript(script, data, options)` führt ein [Skript von λORM](../../usage/Script.md) in einer Transaktion aus:
alles wird geschrieben, oder nichts. Es antwortet den Wert seiner letzten Anweisung (`JsonNode`, oder eine Klasse mit
`executeScript(script, data, options, type)`). Das Gateway braucht `scripts: { enabled: true }` und die Rolle die
Aktion `script`.

```java
// a script of λORM: its statements run in the gateway, in one transaction
String script = """
	orm.execute("Countries.insert().include(p => p.states)", country);
	orm.execute("Countries.updateAll(p => ({ name: name })).filter(p => p.iso3 == iso3)", { name: "Argentina!", iso3: country.iso3 });
	orm.execute("Countries.filter(p => p.iso3 == iso3).include(p => p.states)", { iso3: country.iso3 })
	""";
Country[] committed = gw.executeScript(script, Map.of("country", argentina), null, Country[].class);
```

In einem Skript gibt es `orm.execute(query, data)` und `orm.executeQuery(name, data, options)` (eine benannte Abfrage,
oder ein Skript eines Projekts, sobald seine Tests bestehen). Seine Grenzen sind die der Konfiguration des Gateways
(`scripts: { maxLength: 20000, timeoutMs: 30000, maxIterations: 100000 }`): `ScriptOptions` hat `timeout(ms)` und
`maxIterations(n)` sowie alle Optionen von `QueryOptions`, aber das Gateway behält seine eigenen Grenzen. Ein Skript,
das wirft (`throw { status: 422, message: "…" }`), ist eine `GatewayException` mit diesem Status, und nichts davon
bleibt. Mehr unter [Transaktionen](Transactions.md).

## Das Schema {#schema}

`gw.schema()` liest das Schema, wie das Gateway es geladen hat, mit dem, was die Anmeldedaten sehen dürfen. Ein Name,
den es nicht gibt, ist `NOT_FOUND`.

| `gw.schema()` | |
| --- | --- |
| `.get()` | das ganze Schema |
| `.version()` | seine Version (`VersionInfo`) |
| `.domain()` | die Domäne: Entitäten und Enums |
| `.entities()`, `.entities(view)` | die Entitäten der Domäne; die der Domäne einer View (Gateway ≥ 9.5): die, die sie hat, mit den Eigenschaften, die sie zeigt |
| `.entity(name)` | eine Entität |
| `.enums()`, `.enumOf(name)` | die Enums, ein Enum |
| `.sources()`, `.source(name)` | die Quellen (`Source`: `name`, `dialect`, `mapping`, `capabilities`, `entities`) |
| `.mappings()`, `.mapping(name)`, `.entityMapping(mapping, entity)` | die Mappings, ein Mapping, eine Entität eines Mappings |
| `.stages()`, `.stage(name)` | die Stages, ein Stage |
| `.views()` | die Views, die die Anmeldedaten nutzen können |
| `.typings()` | die TypeScript-Deklarationen der Domäne (REST; WebSocket und MCP mit einem Gateway ≥ 9.6) |
| `.search(text)` → `DomainSearch` | die Entitäten, Eigenschaften und Relationen, deren Name den Text enthält, als kompakte Zeilen (`matches`, `more`, `hint`, `didYouMean`) |
| `.describe(List.of(…))` → `DescribedEntities` | einige Entitäten, je zwei Zeilen; die Namen, die es nicht gibt, getrennt, mit den nächstliegenden |

`search` und `describe` sind für große Schemas: ein Agent oder ein Tool liest, was es braucht, ohne die ganze Domäne.

```java
for (Source s : gw.schema().sources()) {
	System.out.println(s.name() + " " + s.dialect() + (s.capabilities() != null && s.capabilities().transactions() ? " (transactions)" : ""));
}
gw.schema().search("customer").matches().forEach(System.out::println);
```

`Source.capabilities()` (Gateway ≥ 9.6) sagt, was die Quelle kann: `transactions`, `locks`, `joins`, `sequences`.

## Die Stages {#stages}

`gw.stage()` arbeitet mit den Daten eines Stages (die Rolle braucht die jeweiligen Aktionen):

| `gw.stage()` | |
| --- | --- |
| `.exists(stage)` | ob der Stage seine Tabellen hat |
| `.export(stage)` → `ObjectNode` | die Daten des Stages (die `SchemaData` von λORM) |
| `.importData(stage, data)` | lädt Daten, wie `export` sie gibt, in den Stage |

```java
ObjectNode data = gw.stage().export("default");
gw.stage().importData("test", data);
```

Das Anlegen der Tabellen eines Stages (`push`), ihr Löschen und die anderen Befehle gehören zum
[Admin-Client](Admin.md).

## Das Gateway {#gateway}

| | |
| --- | --- |
| `gw.general().version()` | die Version des Gateways (`VersionInfo`) |
| `gw.general().health()` | ob es läuft (`Health`: `message`, `time`, `uptime`) |
| `gw.general().ping()` | dass es antwortet, ohne das Schema zu prüfen (`Pong`); auf MCP das eigene `ping` von MCP |
| `gw.general().schemas()` | die Schemas des Gateways und ihr Zustand (`SchemaState`: `path`, `status`, `since`, `restarts`, `error`), auf einer Verbindung zu seiner Wurzel (eine URL ohne Schema); REST und WebSocket |
| `gw.whoami()` | die Anmeldedaten: `name`, `permissions`, `schema`, `scripts`, und der Rest in `other()` (die gewählte View und der Stage, die wählbaren, was ihre Rolle je Entität liest und schreibt); REST, und WebSocket und MCP mit einem Gateway ≥ 9.6 |

```java
try (GatewayClient root = GatewayClient.connect("http://localhost:8080", options)) {
	root.general().schemas().forEach(s -> System.out.println(s.path() + " " + s.status()));
}
Whoami me = gw.whoami();
System.out.println(me.name() + " " + me.permissions() + " " + me.other().get("view"));
```

## Noch nicht verfügbar {#not-yet}

Der Client hat diese Operationen, aber das Gateway antwortet auf sie mit `501` (eine `GatewayException` mit
`status()` 501):

- `executeQueued(query, topic, data, chunk, options)`: eine Abfrage, die zur Ausführung im Hintergrund eingereiht wird.
- `approval(id)` und `GatewayClient.isApprovalPending(result)`: ein Schreiben, das auf die Freigabe einer Person wartet.
