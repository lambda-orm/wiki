# Repositories und typisierte Abfragen {#repositories}

Eine Abfrage als Text läuft so, wie sie ist ([Abfragen](Queries.md)). Mit dem Code, den `dgw build -l go` schreibt, hat
ein Programm außerdem die Typen seiner Entitäten, ein Repository pro Entität und das Metamodell für Abfragen, die der
Compiler prüft. Alles endet als derselbe λORM-Text, den das Gateway mit den Berechtigungen der Anmeldedaten ausführt.

## dgw build -l go {#build}

[`dgw`](../cli/index.md) fragt das Gateway nach dem Code des Schemas (die Aktion `sourceCode.write`) und schreibt ihn:

```sh
dgw build -l go --out countries/domain
```

```text
metamodel.go  model.go  repository_country.go  repository_state.go
```

| Flag | |
| --- | --- |
| `-l`, `--language go` | die Sprache (`go`, auch `golang`) |
| `-O`, `--out <Ordner>` | wohin der Code geschrieben wird |
| `--namespace <Paket>` | das Paket des Codes; standardmäßig der letzte Ordner von `paths.domain` des Schemas (`countries/domain` → `domain`) |
| `-m`, `--model` / `-r`, `--repositories` | nur das Modell (`model.go`, `metamodel.go`) oder nur die Repositories; beides, wenn keines angegeben ist |
| `--view <view.role>` | die Domäne dieser Rolle: Der Code hat nur, was die Rolle sieht, und seine Repositories nutzen diese View |
| `--all-roles` | jede Rolle von `--view` in ihrem eigenen Ordner |
| `--write` | schreibt ihn auch in den Workspace des Schemas, im Gateway |

Modell und Metamodell werden bei jedem Build neu geschrieben; ein Repository nur, wenn es noch nicht da ist: Es gehört
Ihnen, um Methoden hinzuzufügen. Dasselbe aus einem Programm: `admin.Build` ([Administration](Admin.md#build)).

## Der erzeugte Code {#generated}

`model.go`: ein Struct pro Entität, im Singular benannt, mit `json`-Tags; die Enums als Konstanten.

```go
// Country is an entity of Countries.
type Country struct {
	Name   string  `json:"name,omitempty"`
	Iso3   string  `json:"iso3,omitempty"`
	States []State `json:"states,omitempty"`
}

// State is an entity of States.
type State struct {
	Id          int64    `json:"id,omitempty"`
	Name        string   `json:"name,omitempty"`
	CountryCode string   `json:"countryCode,omitempty"`
	Country     *Country `json:"country,omitempty"`
}
```

- Typen: `integer` → `int64`, `decimal` → `float64`, `boolean` → `bool`, Texte und Daten → `string`, andere → `any`.
- Eine Pflichteigenschaft ist ein Wert; eine optionale, oder ein `boolean`, ein Zeiger, damit ein nicht gesetzter Wert
  nicht gesendet wird (`omitempty`) und `false` gesendet werden kann. `gateway.Ptr(v)` liefert den Zeiger:
  `Population: gateway.Ptr(int64(45))`.
- Eine Relation zu vielen ist ein Slice; eine Relation zu einem, ein Zeiger.

`repository_country.go`: das Repository der Entität, auf `gateway.Repository[T]` des Clients:

```go
// CountryRepository is the repository of Countries: its methods and queries (dgw build doesn't rewrite it).
type CountryRepository struct {
	*gateway.Repository[Country]
}

// NewCountryRepository is the repository of Countries on a connection to the gateway.
func NewCountryRepository(client *gateway.Client) *CountryRepository {
	return &CountryRepository{gateway.NewRepository[Country](client, "Countries", gateway.RepositoryOptions{})}
}
```

`metamodel.go`: `QCountry`, `QState`…, das Metamodell jeder Entität für die [typisierten Abfragen](#typed) (Gateway ≥ 9.6).

## Repositories {#repository}

```go
func NewRepository[T any](client *Client, name string, options RepositoryOptions) *Repository[T]
```

`NewCountryRepository(client)` ist `NewRepository[Country](client, "Countries", …)`; ein Repository geht auch ohne
erzeugten Code. `RepositoryOptions{Stage, View}` legt fest, wo seine Abfragen laufen (leer: die der Verbindung).
`r.Name` ist der Name der Entität, `r.Client()` ihre Verbindung.

| Methode | |
| --- | --- |
| `Insert(ctx, entity, include...)` | fügt eine Entität ein (mit den Relationen von `include`): was λORM liefert, ihre Schlüssel |
| `BulkInsert(ctx, entities, include...)` | fügt mehrere ein |
| `Update(ctx, entity, include...)` | aktualisiert eine Entität über ihren Schlüssel: die Zeilen |
| `Merge(ctx, entity, include...)`, `BulkMerge(ctx, entities, include...)` | aktualisiert oder fügt ein, was fehlt |
| `Upsert(ctx, entity, include...)` | fügt ein oder aktualisiert: die Zeilen |
| `Delete(ctx, entity, include...)`, `BulkDelete(ctx, entities, include...)` | löscht über die Schlüssel; `BulkDelete` antwortet die Anzahl der gelöschten Zeilen (`int64`; Gateway ≥ 9.38.7) |
| `List(ctx, data)` | alle Entitäten, in `T` gelesen |
| `Execute(ctx, query, data)` | eine Abfrage nach dem Namen der Entität: `.filter(p => p.id == id)` |
| `Query()` | eine Abfrage über ihre Klauseln ([unten](#query)) |

`include` sind Relationen, wie λORM sie schreibt: `"p => p.states"`, `"p => [p.states, p.region]"`.

```go
countries := domain.NewCountryRepository(client)
country := domain.Country{Name: "Argentina", Iso3: "ARG", States: []domain.State{{Id: 1, Name: "Bs As"}, {Id: 2, Name: "Cordoba"}}}
if _, err := countries.Insert(ctx, country, "p => p.states"); err != nil {
	return err
}
country.Name = "Argentina!"
rows, err := countries.Update(ctx, country)
all, err := countries.List(ctx, nil)
```

Mehr zu Repositories: [Repositories](../../usage/Repository.md).

## Abfragen eines Repositorys {#query}

`Query()` baut eine Abfrage der Entität über ihre Klauseln, jede ein λORM-Text, in der Reihenfolge von λORM: `Filter`,
`Include`, `Having`, `Map`, `Sort`, `Page`. Sie läuft mit einer Aktion:

| Aktion | |
| --- | --- |
| `List(ctx, data) ([]T, error)` | ihre Zeilen, in `T` gelesen |
| `First(ctx, data) (*T, error)` | die erste Zeile, `nil`, wenn es keine gibt |
| `Execute(ctx, data) (any, error)` | ihr Ergebnis, wie es kommt (ein `Map` liefert andere Formen als `T`) |
| `DeleteAll(ctx, data) (int64, error)` | löscht die Zeilen ihres `Filter`: wie viele |
| `UpdateAll(ctx, set, data) (int64, error)` | setzt, was `set` sagt, in den Zeilen ihres `Filter`: `"p => { name: concat(p.name, '!') }"` |
| `Insert(ctx, entity)`, `BulkInsert(ctx, entities)` | fügt mit den Relationen ihres `Include` ein |
| `Text() string` | die λORM-Abfrage, die sie ausführt |

```go
arg, err := countries.Query().
	Filter("p => p.iso3 == iso3").
	Include("p => p.states.filter(s => s.name.startsWith('B'))").
	First(ctx, map[string]any{"iso3": "ARG"})

q := countries.Query().Filter("p => p.name.startsWith('A')").Map("p => { country: p.name, code: p.iso3 }").Sort("p => p.country")
fmt.Println(q.Text())   // Countries.filter(p => p.name.startsWith('A')).map(p => { country: p.name, code: p.iso3 }).sort(p => p.country)
```

Eine `Query` behält ihre Klauseln: nicht zwischen Goroutinen teilen.

## Typisierte Abfragen {#typed}

`gateway.Typed(repository, NewQEntity)` baut die Abfrage mit dem Metamodell der Entität: Der Compiler prüft jede
Eigenschaft und jeden Typ, und jeder Wert, auf den sie trifft, geht als Variable (`_v1`, `_v2`…) in die Daten der
Abfrage, nie in ihren Text.

```go
func Typed[T any, M any](repository *Repository[T], meta func(string) M) *TypedQuery[T, M]
func TypedList[R any, T any, M any](ctx context.Context, q *TypedQuery[T, M]) ([]R, error)
```

```go
import "github.com/lambda-orm/data-gateway/packages/client-go/query"

products := domain.NewProductRepository(client)
rows, err := gateway.Typed(products.Repository, domain.NewQProduct).
	Filter(func(p domain.QProduct) query.Condition {
		return p.Price.Gt(minPrice).And(p.Category().Name.Eq("Beverages"))
	}).
	Include(func(p domain.QProduct) query.Expr { return p.Category() }).
	Sort(func(p domain.QProduct) query.Expr { return query.Many(p.Category().Name, p.Price.Desc()) }).
	Page(1, 20).
	List(ctx)
// Products.filter(p => p.price > _v1 && p.category.name == _v2).include(p => p.category)…
```

| Klausel | Nimmt |
| --- | --- |
| `Filter(func(M) query.Condition)` | die Zeilen einer Bedingung |
| `Include(func(M) query.Expr)` | eine Relation (`p.Category()`), mehrere (`query.Many(p.Customer(), p.Details())`), eine Liste mit eigenen Klauseln |
| `Having(func(M) query.Condition)` | die Gruppen eines `Map` mit Aggregaten: `query.Count().Gt(5)` |
| `Map(func(M) query.Projection)` | was jede Zeile liefert: `query.Project("name", p.Name).And("total", p.Price.Sum())` |
| `Sort(func(M) query.Expr)` | `p.Name`, `p.Name.Desc()`, `query.Many(p.Region, p.Name.Desc())` |
| `Page(page, records)` | eine Seite, ab 1 |

| Aktion | |
| --- | --- |
| `List(ctx)`, `First(ctx)` | ihre Zeilen in `T`, die erste |
| `TypedList[R](ctx, q)` | ihre Zeilen in `R`, die Form ihres `Map` |
| `Execute(ctx, data)` | ihr Ergebnis, wie es kommt, mit den Variablen von `data` (`query.Var`) |
| `DeleteAll(ctx)` | löscht die Zeilen ihres `Filter` (ohne: alle) |
| `UpdateAll(ctx, func(M) query.Projection)` | setzt Werte in den Zeilen ihres `Filter`: `query.Project("price", query.Val(price))` |
| `Text()`, `Values()`, `Data(data)` | ihr λORM-Text, die gefundenen Werte nach ihren Variablen, und die Daten, mit denen sie läuft |

```go
type total struct {
	Country string `json:"country"`
	States  int64  `json:"states"`
}
many := gateway.Typed(states.Repository, domain.NewQState).
	Having(func(s domain.QState) query.Condition { return query.Count().Gt(30) }).
	Map(func(s domain.QState) query.Projection {
		return query.Project("country", s.Country().Name).And("states", query.Count())
	}).
	Sort(func(s domain.QState) query.Expr { return s.Country().Name })
totals, err := gateway.TypedList[total](ctx, many)
```

### Das Metamodell {#metamodel}

`QProduct` bettet `query.Entity` ein und hat ein Feld pro Eigenschaft, vom Typ ihrer Ausdrücke, und eine Methode pro
Relation: `p.Category()` ist ein `QCategory`, `p.Details()` eine `query.List[QDetail]`, die innerhalb eines Includes
eigene `Filter`, `Include`, `Map` und `Sort` nimmt:

```go
Include(func(c domain.QCountry) query.Expr {
	return c.States().
		Filter(func(s domain.QState) query.Condition { return s.Name.StartsWith("B") }).
		Sort(func(s domain.QState) query.Expr { return s.Name })
})
```

Eine Eigenschaft, deren Name eine Methode von `query.Entity` ist (`Count`, `Eq`, `String`…), bekommt ein `_` angehängt
(`Count_`).

### Die Ausdrücke (Paket query) {#expressions}

Es sind nur die von λORM, ohne eigene Funktionen oder Klauseln:

| Typ | Ausdrücke |
| --- | --- |
| jeder Ausdruck | `Eq`, `Ne` (mit `nil`: `isNull`, `isNotNull`), `IsNull`, `IsNotNull`, `In` (ein Slice oder ein `Var`), `Nvl`, `Count`, `Asc`, `Desc` |
| `query.Condition` | `And`, `Or`, `Not`; `query.All(…)` (`&&`), `query.Any(…)` (`\|\|`); eine `boolean`-Eigenschaft ist eine Bedingung |
| `query.Number` | `Gt`, `Ge`, `Lt`, `Le`, `Between`, `Plus`, `Minus`, `Times`, `Div`, `Abs`, `Ceil`, `Floor`, `Round(decimals)`, `Sum`, `Avg`, `Min`, `Max` |
| `query.String` | `Like`, `StartsWith`, `Includes`, `Concat`, `Lower`, `Upper`, `Trim`, `Substr(from, length)`, `Min`, `Max` |
| `query.Date` | `Gt`, `Ge`, `Lt`, `Le`, `Between`, `Year`, `Month`, `Day`, `AddDay`, `AddMonth`, `DayDiff`, `Min`, `Max`; `query.Now()`, `query.Today()` |
| Werte | `query.Val(v)` ein Wert, `query.Var("name")` eine Variable der an `Execute` gegebenen Daten, `query.Count()` `count(1)` |
| Projektionen | `query.Project(name, expr).And(name, expr)`; `query.Many(…)` mehrere Ausdrücke in einer Klausel |

Eine Eigenschaft eines anderen Typs (json, vector…) ist ein `query.Value`, mit den Operationen jedes Ausdrucks. Mehr,
für alle Clients: [Typisierte Abfragen](../../usage/TypedQueries.md).
