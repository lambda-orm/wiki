# Abfragen {#queries}

Eine Abfrage ist der Text eines λORM-Ausdrucks ([die Abfragesprache](../../queries/Query-Language.md)); ihre Variablen
kommen in ihren Daten. Das Gateway führt sie mit den Berechtigungen der Anmeldedaten aus, auf jedem Transport.

## Execute {#execute}

```go
func (c *Client) Execute(ctx context.Context, query string, data any, options *QueryOptions) (any, error)
func ExecuteInto[T any](ctx context.Context, c *Client, query string, data any, options *QueryOptions) (T, error)
```

- `data` ist alles, was zu einem JSON-Objekt wird: eine `map[string]any`, ein Struct mit `json`-Tags (das Modell von
  `dgw build -l go`), ein Slice für ein `bulkInsert`, oder `nil` (keine).
- `Execute` liefert das Ergebnis als in `any` dekodiertes JSON: Ein Lesen ergibt `[]any` aus `map[string]any`, Zahlen
  als `float64`. `ExecuteInto[T]` dekodiert es in `T`: ein Slice von Structs, ein Struct, ein Slice eines eigenen Typs
  für die Form eines `map`.
- Ein Schreiben liefert, was λORM liefert: ein Insert die erzeugten Schlüssel; ein Update oder Delete die geänderten
  Zeilen.

```go
type Product struct {
	ID    int64   `json:"id"`
	Name  string  `json:"name"`
	Price float64 `json:"price"`
}

// ein Lesen in das Modell
products, err := gateway.ExecuteInto[[]Product](ctx, gw,
	"Products.filter(p => p.price > minPrice).sort(p => desc(p.price)).page(1, 10)",
	map[string]any{"minPrice": 50}, nil)

// ein map liefert seine eigene Form
type byCategory struct {
	Category string  `json:"category"`
	Total    float64 `json:"total"`
}
totals, err := gateway.ExecuteInto[[]byCategory](ctx, gw,
	"Products.map(p => ({ category: p.category.name, total: sum(p.price) }))", nil, nil)

// ein Insert: die erzeugten Schlüssel
result, err := gw.Execute(ctx, "Categories.insert()", map[string]any{"name": "Drinks"}, nil)
// ein Update: die geänderten Zeilen
changed, err := gw.Execute(ctx, "Products.updateAll(p => ({ price: p.price * 1.1 })).filter(p => p.categoryId == id)",
	map[string]any{"id": 1}, nil)
```

Ein Ergebnis, das sich nicht in `T` dekodieren lässt, ist ein Fehler mit dem Code `internal`. Die ganze Sprache:
[Select](../../queries/Select.md), [Insert](../../queries/Insert.md), [Update](../../queries/Update.md),
[Delete](../../queries/Delete.md), [Include](../../queries/Include.md), [Grouping](../../queries/Grouping.md).

## Wie die Zeilen ankommen {#rows}

Seit 0.14.0, mit einem Gateway ≥ 9.50.0 und über `http(s)://`, kommen die Zeilen binär an (`application/vnd.lambdaorm.rows`) und gehen
direkt in den Typ des Programms: `ExecuteInto`, die benannten Abfragen, die Transaktionen und `Stream`. Es ist nichts zu ändern: Die Werte sind dieselben wie mit JSON, und mit einem
älteren Gateway, über WebSocket und über MCP ist es JSON.

Sie werden dekodiert, während sie ankommen, die ganze Antwort liegt also nicht im Speicher. Die Tags von `encoding/json` und ein
eigenes `UnmarshalJSON` gelten weiter.

## Die Optionen einer Abfrage {#options}

`*gateway.QueryOptions` (`nil`: die Standardwerte):

| Feld | |
| --- | --- |
| `Stage` | die Stage; leer, die der Verbindung (`WithStage`, `?stage=`), sonst die Standard-Stage der Rolle |
| `View` | die `view.role`, mit der der Benutzer arbeitet; leer, die erste, die die Anmeldedaten nutzen dürfen |
| `Context` | `map[string]any`: die Schlüssel des Kontexts, die das Schema den Client wählen lässt ([Sicherheit](../../data-gateway/Security.md#context)) |
| `IncludeNull` | ein Lesen behält die Eigenschaften mit dem Wert `null` (standardmäßig weggelassen) |
| `IncludeEmpty` | ein Lesen behält die Eigenschaften mit dem Wert `""` oder `[]` (ein Include ohne Zeilen) |
| `MaxRows` | eine quellenübergreifende Abfrage: die Zeilen, die sie zum Sortieren oder Gruppieren in den Speicher holen darf |
| `ChunkSize` | die Zeilen jeder Anweisung eines Bulk-Inserts ([BulkInsert](../../queries/BulkInsert.md)) |
| `TryAllCan` | wird an λORM als dessen Option `tryAllCan` übergeben |
| `BatchSize` | nur für [`Stream`](Streams.md): die Zeilen jedes Batches (1 bis 10 000) |

```go
rows, err := gw.Execute(ctx, "Customers.include(p => p.orders)", nil,
	&gateway.QueryOptions{Stage: "default", IncludeNull: true, IncludeEmpty: true})
```

## Was eine Abfrage tut, ohne sie auszuführen {#metadata}

| Methode | Liefert |
| --- | --- |
| `Plan(ctx, query, *QueryOptions) (Object, error)` | die Anweisungen, die sie ausführen würde, auf welcher Quelle und in welchem Dialekt |
| `Metadata(ctx, query) (Object, error)` | was sie liest und zurückgibt |
| `Model(ctx, query) ([]Object, error)` | die Eigenschaften, die sie zurückgibt, mit ihren Typen |
| `Parameters(ctx, query) ([]Object, error)` | die Variablen, die sie braucht, mit ihren Typen |
| `Constraints(ctx, query) (Object, error)` | die Constraints, die ein Schreiben prüft |

`gateway.Object` ist `map[string]any`.

```go
plan, err := gw.Plan(ctx, "Orders.filter(p => p.customerId == id).include(p => p.details)", nil)
params, err := gw.Parameters(ctx, "Products.filter(p => p.price > minPrice)")   // jeweils: Name und Typ
```

Mehr dazu, was sie liefern: [Metadaten](../../queries/Metadata.md).

## Benannte Abfragen {#named}

Die Abfragen der Projekte der Anwendung (`[<namespace>.]<query>`, [Projekte](../../data-gateway/Admin.md#projects))
laufen über ihren Namen, mit ihren Parametern; der Client sieht nie ihren Text.

```go
func (c *Client) Queries(ctx context.Context) ([]NamedQuery, error)
func (c *Client) Query(ctx context.Context, name string, data any, options *QueryOptions) (any, error)
func QueryInto[T any](ctx context.Context, c *Client, name string, data any, options *QueryOptions) (T, error)
```

`NamedQuery` hat `Name`, `Description`, `Parameters`, `Model` und `Writes` (ob sie schreibt): nur die Abfragen, die
die Anmeldedaten nutzen dürfen.

```go
queries, err := gw.Queries(ctx)
for _, q := range queries {
	fmt.Println(q.Name, q.Writes)
}
top, err := gateway.QueryInto[[]Product](ctx, gw, "Shop.topProducts", map[string]any{"limit": 5}, nil)
```

Über MCP ist jede benannte Abfrage das Tool `query_[<namespace>__]<query>`, ihre Parameter als seine Argumente; `Query`
ruft es für Sie auf. `Query` führt nur die Elemente vom `type: query` aus
([REST](../../data-gateway/Rest.md#named-queries)).

## Skripte {#scripts}

Ein λORM-Skript läuft im Gateway, **in einer Transaktion**: Alles wird geschrieben oder nichts. Das Gateway braucht
`scripts: { enabled: true }`. Sein Wert ist der seiner letzten Anweisung.

```go
func (c *Client) ExecuteScript(ctx context.Context, script string, data any, options *ScriptOptions) (any, error)
func ExecuteScriptInto[T any](ctx context.Context, c *Client, script string, data any, options *ScriptOptions) (T, error)
```

```go
const insertAndRead = `
	orm.execute("Countries.insert().include(p => p.states)", country);
	orm.execute("Countries.filter(p => p.iso3 == iso3).include(p => p.states)", { iso3: country.iso3 })
`
countries, err := gateway.ExecuteScriptInto[[]domain.Country](ctx, gw, insertAndRead,
	map[string]any{"country": country}, nil)
```

`ScriptOptions` bettet `QueryOptions` ein und fügt `Timeout` (ms) und `MaxIterations` hinzu. Das Gateway
ignoriert diese beiden: Seine Grenzen sind die seiner Konfiguration (`scripts: { maxLength, timeoutMs, maxIterations }`).
In einem Skript gibt es `orm.execute(query, data)` und `orm.executeQuery(name, data, options)` (eine benannte Abfrage
oder ein Skript eines Projekts, sobald seine Tests bestehen). Ein `throw { status: 422, message: "…" }` lässt es mit
diesem Status fehlschlagen und macht es rückgängig. Die Sprache der Skripte und ihre Grenzen: [Script](../../usage/Script.md).

## Das Schema {#schema}

`gw.Schema` ist das Schema, wie das Gateway es geladen hat, gefiltert nach der View der Anmeldedaten. Ein Name, den es
nicht gibt, schlägt mit dem Code `not_found` fehl.

| Methode | Liefert |
| --- | --- |
| `Get(ctx)` | das ganze Schema (`Object`) |
| `Version(ctx)` | seine Version (`VersionInfo{Version}`) |
| `Domain(ctx)` | die Domäne: ihre Entitäten und Enums |
| `Entities(ctx)`, `Entity(ctx, name)` | die Entitäten, eine Entität |
| `Enums(ctx)`, `Enum(ctx, name)` | die Enums, ein Enum |
| `Sources(ctx)`, `Source(ctx, name)` | die Quellen (`Source{Name, Dialect}`) |
| `Mappings(ctx)`, `Mapping(ctx, name)`, `EntityMapping(ctx, mapping, entity)` | die Mappings, eines, eine Entität eines Mappings |
| `Stages(ctx)`, `Stage(ctx, name)` | die Stages, eine Stage |
| `Views(ctx)` | die Views, die die Anmeldedaten nutzen dürfen (`[]string`) |
| `Search(ctx, text)` | die Entitäten, Eigenschaften und Relationen, deren Name den Text enthält, je eine kompakte Zeile (`DomainSearch{Matches, More, Hint, DidYouMean}`: `More` über 40 hinaus) |
| `Describe(ctx, entities)` | einige Entitäten, je zwei Zeilen; die Namen, die es nicht gibt, getrennt, mit den ähnlichsten (`DescribedEntities{Entities, NotFound}`) |
| `Typings(ctx)` | die TypeScript-Deklarationen der Domäne, als Text |

`Search` und `Describe` sind für ein großes Schema: derselbe kompakte Text, den ein KI-Agent über MCP liest.

```go
found, err := gw.Schema.Search(ctx, "price")
described, err := gw.Schema.Describe(ctx, []string{"Products", "Prodcts"})
// described.NotFound: [{Name: Prodcts, DidYouMean: [Products]}]
```

## Die Daten einer Stage {#stage}

`gw.Stage` exportiert und importiert die Daten einer Stage (das `SchemaData` von λORM):

```go
exists, err := gw.Stage.Exists(ctx, "default")
data, err := gw.Stage.Export(ctx, "default")        // Object
err = gw.Stage.Import(ctx, "test", data)            // so wie Export es liefert
```

## Das Gateway {#gateway}

| Methode | Liefert | Transporte |
| --- | --- | --- |
| `General.Ping(ctx)` | `Pong{Message: "pong", Time}`: Das Gateway antwortet, ohne das Schema zu prüfen | alle (über MCP dessen eigenes `ping`, ohne `Time`) |
| `General.Health(ctx)` | `Health{Message, Time, Uptime}` | alle |
| `General.Version(ctx)` | `VersionInfo{Version}` des Gateways | alle |
| `General.Schemas(ctx)` | `[]SchemaState{Path, Status, Since, Restarts, Error}`, bei einer Verbindung zur Wurzel des Gateways | REST, WebSocket |
| `Whoami(ctx)` | `*Whoami{Name, Permissions, Schema, Scripts}`: die Anmeldedaten und was sie dürfen | REST; WebSocket und MCP mit einem Gateway ≥ 9.6 |

```go
root, err := gateway.Connect(ctx, "http://localhost:8080")   // ohne Schema
states, err := root.General.Schemas(ctx)

me, err := gw.Whoami(ctx)
fmt.Println(me.Name, me.Permissions, me.Scripts)
```

## Noch nicht verfügbar {#not-yet}

Zwei Operationen des Clients sind im Gateway noch nicht verfügbar: Es antwortet mit 501.

- `ExecuteQueued(ctx, query, topic, data, chunk, options)` reiht eine Abfrage ein, die das Gateway im Hintergrund
  ausführt (über WebSocket melden die Benachrichtigungen `queue.completed` und `queue.failed` ihr Ende:
  [Streams](Streams.md#on)).
- `Approval(ctx, id)` und `IsApprovalPending(result)`: Ein Schreiben, das auf die Freigabe durch eine Person wartet,
  liefert sofort ein `ApprovalPending{Approval, Status, ExpiresAt, Message}`; `Approval` nennt seinen Zustand
  (`pending`, `approved`, `done` mit seinem `Result`, `failed`, `rejected` mit seinem `Reason`, `expired`)
  ([Freigaben](../../data-gateway/Security.md#approvals)).

```go
result, err := gw.Execute(ctx, "Products.deleteAll()", nil, nil)
if pending, ok := gateway.IsApprovalPending(result); ok {
	state, err := gw.Approval(ctx, pending.Approval)
	// …
}
```
