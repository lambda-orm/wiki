# Abfragen {#queries}

Eine Abfrage ist der Text eines [λORM-Ausdrucks](../../queries/Query-Language.md) mit seinen Variablen in `data`. Das
Gateway führt sie mit den Berechtigungen der Anmeldedaten aus, auf dem Stage und der View, die die Optionen nennen.

## Ausführen {#execute}

```python
gw.execute(query: str, data=None, options=None, *, factory=None) -> Any
```

`data` ist alles, was JSON annimmt, und außerdem Dataclasses (über ihr `to_json()`, wenn sie eines haben, sonst
`asdict`), Enums (ihr Wert), Datums- und Zeitwerte (ISO 8601), Dezimalzahlen, UUIDs, Sets und Tupel (Listen) und Bytes
(Base64). Das Ergebnis ist, was das Gateway als JSON antwortet: `list`, `dict`, Zahlen, Texte.

```python
# a read: its rows, dicts
products = gw.execute("Products.filter(p => p.categoryId == categoryId).sort(p => p.name)", {"categoryId": 1})

# a write: what λORM answers (an insert, the keys it generated; an update or a delete, the rows)
created = gw.execute("Categories.insert()", {"name": "Drinks", "description": "soft drinks"})
print(created["id"])
```

`factory=` macht aus jeder Zeile (oder aus dem Ergebnis selbst, wenn es keine Liste ist) einen Wert des Programms:
eine Dataclass, ein `from_json` des Modells von `dgw build`.

```python
from dataclasses import dataclass

@dataclass
class Total:
    country: str
    states: int

totals = gw.execute("States.map(p => { country: p.country.name, states: count(p.id) })",
                    factory=lambda row: Total(**row))
```

Die Abfragesprache, ihre Klauseln und Funktionen stehen unter [Abfragen](../../queries/Query-Language.md):
[select](../../queries/Select.md), [include](../../queries/Include.md), [Gruppierung](../../queries/Grouping.md),
[insert](../../queries/Insert.md), [update](../../queries/Update.md), [delete](../../queries/Delete.md).

## Die Optionen einer Abfrage {#options}

`options` ist eine `QueryOptions` (eine Dataclass), eine `ScriptOptions` oder ein `dict` mit den Namen des Gateways
(`{"stage": "test", "batchSize": 500}`). Leere Werte sind die Standards des Gateways.

| `QueryOptions` | |
| --- | --- |
| `stage` | der Stage, auf dem die Abfrage läuft (der `stage` der Verbindung füllt ihn, wenn er leer ist) |
| `view` | die View des Schemas, die die Abfrage sieht: eine `view.role` ([Rolle und Stage](../../data-gateway/Security.md#choice)) |
| `context` | ein `dict`: der Kontext, den die Standardwerte und die Constraints lesen (nur die Schlüssel, die das Schema den Client wählen lässt: [Kontext](../../data-gateway/Security.md#context)) |
| `include_null`, `include_empty` | ein Lesen behält die Eigenschaften, deren Wert `None` bzw. `""` und `[]` ist (standardmäßig lässt es sie weg) |
| `chunk_size` | die Zeilen jeder Anweisung eines Includes |
| `try_all_can` | prüft alle Constraints und meldet alle, die scheitern |
| `max_rows` | eine Abfrage über mehrere Sources: die Zeilen, die sie zum Sortieren oder Gruppieren im Speicher holen darf |
| `batch_size` | nur für ein [Lesen im Streaming](Streams.md): die Zeilen jedes Batches |

```python
from lambdaorm_gateway import QueryOptions

options = QueryOptions(stage="test", view="shop.seller", context={"region": "EU"}, include_null=True)
customers = gw.execute("Customers.filter(p => p.country == country)", {"country": "Germany"}, options)
```

## Was eine Abfrage tun würde {#plan}

Diese Operationen führen die Abfrage nicht aus:

| | Antwortet |
| --- | --- |
| `plan(query, options)` | `dict`: die Anweisungen, die sie ausführen würde, auf welcher Source und in welchem Dialekt |
| `metadata(query)` | `dict`: was sie liest und zurückgibt |
| `model(query)` | `list`: die Eigenschaften, die sie zurückgibt, mit ihren Typen |
| `parameters(query)` | `list`: die Variablen, die sie braucht, mit ihren Typen |
| `constraints(query)` | `dict`: die Constraints, die ein Schreibvorgang prüft |

```python
plan = gw.plan("Orders.include(p => p.details).filter(p => p.id == id)")
for p in gw.parameters("Products.filter(p => p.price > minPrice)"):
    print(p["name"], p["type"])
```

Mehr unter [Metadaten](../../queries/Metadata.md).

## Benannte Abfragen {#named}

Die Projekte eines Schemas können Abfragen mit Namen deklarieren ([die Anwendung](../../schema/SchemaDefinition-Application.md)).
Ein Programm führt sie über ihren vollen Namen `<Projekt>.<Abfrage>` mit ihren Parametern aus, ohne ihren Text zu
kennen:

```python
for q in gw.queries():
    print(q["name"], [p["name"] for p in q.get("parameters", [])], q.get("writes"))

beverages = gw.query("Northwind.categoryByName", {"name": "Beverages"})
```

| | |
| --- | --- |
| `queries()` | die, die die Anmeldedaten nutzen dürfen, jede mit `name`, `description`, `parameters`, `model` und `writes` (nie ihr Text) |
| `query(name, data, options, factory=)` | führt eine über ihren Namen aus: `POST /queries/{name}` bei REST, das Tool `query_[<namespace>__]<Abfrage>` bei MCP |

Das Gateway führt über den Namen nur die Elemente vom `type: query` aus; ein Skript eines Projekts wird aus einem
Skript mit `orm.executeQuery` aufgerufen ([Skript](../../usage/Script.md#a-script-with-a-name-in-a-project)). Benannte
Abfragen auf jedem Transport: [REST](../../data-gateway/Rest.md#named-queries),
[MCP](../../data-gateway/Mcp.md#named-queries).

## Prozeduren {#procedures}

```python
gw.call_procedure(name: str, parameters=None, options=None) -> dict
```

Ruft eine Prozedur oder Funktion einer Datenbank auf, die das Schema deklariert (`domain.procedures`; die Rolle braucht
die Aktion `call`). `parameters` gehen über ihre Namen (ein `dict`) oder in ihrer Reihenfolge (eine `list`). Sie
antwortet `{ out, outList, rows, value }`: die Ausgabeparameter, die zurückgegebenen Zeilen, den Wert einer Funktion.
Über REST ist es `POST /call/{name}`, über WebSocket `procedure.call`, über MCP das Tool `orm_call` (Gateway ≥ 9.6).

```python
result = gw.call_procedure("Totals", {"year": 1997})   # a procedure the schema declares
for row in result.get("rows") or []:
    print(row)
```

## Skripte {#scripts}

```python
gw.execute_script(script: str, data=None, options=None, *, factory=None) -> Any
```

Ein Skript von λORM läuft im Gateway in einer Transaktion: alle seine Schreibvorgänge oder keiner. Sein Wert ist der
seiner letzten Anweisung. Das Gateway braucht `scripts.enabled` in seiner Konfiguration ([Skript](../../usage/Script.md)).

```python
categories = gw.execute_script(
    """
    orm.execute("Categories.insert()", category);
    orm.execute("Categories.filter(p => p.name == name)", { name: category.name })
    """,
    {"category": {"name": "Drinks", "description": "soft drinks"}},
)
```

Im Gateway ruft ein Skript nur `orm.execute(query, data)` und `orm.executeQuery(name, data, options)` auf, und seine
Grenzen sind die der Konfiguration (`scripts: { maxLength, timeoutMs, maxIterations }`): `timeout` und
`max_iterations` von `ScriptOptions` (eine `QueryOptions` mit diesen beiden zusätzlich) werden nicht übernommen. Um
mehrere Dinge mit eigenem Code dazwischen zu schreiben, nutzen Sie eine [interaktive Transaktion](Transactions.md).

## Das Schema {#schema}

`gw.schema` liest das Schema, wie das Gateway es geladen hat, gefiltert nach dem, was die Anmeldedaten sehen. Ein Name,
den es nicht gibt, wirft den Code `NOT_FOUND`.

| `gw.schema` | Antwortet |
| --- | --- |
| `get()` | das ganze Schema |
| `version()` | `{ version }` des Schemas |
| `domain()` | die Entitäten und die Enums |
| `entities()`, `entity(name)` | die Entitäten, oder eine |
| `enums()`, `enum(name)` | die Enums, oder eines |
| `sources()`, `source(name)` | die Sources (`name`, `dialect`), oder eine |
| `mappings()`, `mapping(name)`, `entity_mapping(mapping, entity)` | die Mappings, eines, oder eine Entität eines Mappings |
| `stages()`, `stage(name)` | die Stages, oder einer |
| `views()` | die Views, die die Anmeldedaten nutzen dürfen |
| `search(text)` | die Entitäten, Eigenschaften und Relationen, deren Name den Text enthält, je eine Zeile (`matches`; `more` über 40 hinaus, `didYouMean`, wenn nichts passt) |
| `describe([entities])` | zwei Zeilen pro Entität, und die Namen, die es nicht gibt, mit den nächstliegenden (`notFound`) |
| `typings()` | die TypeScript-Deklarationen der Domäne, als Text |

```python
for line in gw.schema.search("price")["matches"]:
    print(line)
print(gw.schema.describe(["Products", "Categories"]))
```

## Die Stages {#stages}

`gw.stage` liest und lädt die Daten eines Stages, als `SchemaData` von λORM:

| `gw.stage` | |
| --- | --- |
| `exists(stage)` | `bool`: ob der Stage seine Tabellen hat |
| `export(stage)` | die Daten des Stages |
| `import_(stage, data)` | lädt Daten (wie `export` sie liefert) in den Stage (`import` ist ein Wort von Python) |

```python
data = gw.stage.export("default")
gw.stage.import_("test", data)
```

Die Struktur des Stages (push, pull, drop…) ist ein Befehl des [Admin-Clients](Admin.md#commands).

## Das Gateway und die Anmeldedaten {#gateway}

| | Antwortet |
| --- | --- |
| `general.version()` | `{ version }` des Gateways |
| `general.health()` | ob es läuft |
| `general.ping()` | `{ message: "pong", time }`: es antwortet, ohne das Schema zu prüfen (bei MCP das eigene `ping` von MCP) |
| `general.schemas()` | die Schemas und ihr Zustand, bei einer Verbindung zur [Wurzel](Connection.md#root) |
| `whoami()` | `{ name, permissions, schema, scripts, … }`: die Anmeldedaten und was sie dürfen |

```python
me = gw.whoami()
print(me["name"], me["permissions"])
```

## Freigaben {#approvals}

Ein Schreibvorgang, den das Gateway zurückhält, bis eine Person ihn freigibt, antwortet sofort mit einer offenen
Freigabe ([Freigaben](../../data-gateway/Security.md#approvals)). `is_approval_pending(result)` liefert sie (oder
`None`), und `approval(id)` ihren aktuellen Zustand (`pending`, `approved`, `done` mit ihrem `result`, `failed`,
`rejected` mit ihrem `reason`, `expired`). Die Freigaben sind noch nicht verfügbar: Das Gateway beantwortet sie mit
501.

```python
from lambdaorm_gateway import is_approval_pending

result = gw.execute("Orders.delete()", {"id": 10248})
pending = is_approval_pending(result)
if pending:
    print(gw.approval(pending["approval"])["status"])
```
