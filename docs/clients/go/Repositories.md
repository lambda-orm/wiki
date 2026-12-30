# Repositories and typed queries {#repositories}

A query as text runs as it is ([Queries](Queries.md)). With the code that `dgw build -l go` writes, a program also has
the types of its entities, a repository per entity and the metamodel for queries checked by the compiler. Everything
ends as the same text of λORM, run by the gateway with the permissions of the credential.

## dgw build -l go {#build}

[`dgw`](../cli/index.md) asks the gateway for the code of the schema (the action `sourceCode.write`) and writes it:

```sh
dgw build -l go --out countries/domain
```

```text
metamodel.go  model.go  repository_country.go  repository_state.go
```

| Flag | |
| --- | --- |
| `-l`, `--language go` | the language (`go`, also `golang`) |
| `-O`, `--out <folder>` | where to write the code |
| `--namespace <package>` | the package of the code; by default, the last folder of `paths.domain` of the schema (`countries/domain` → `domain`) |
| `-m`, `--model` / `-r`, `--repositories` | only the model (`model.go`, `metamodel.go`) or only the repositories; both when neither is given |
| `--view <view.role>` | the domain of that role: the code has only what the role sees, and its repositories use that view |
| `--all-roles` | each role of `--view` in its own folder |
| `--write` | also write it in the workspace of the schema, in the gateway |

The model and the metamodel are rewritten on each build; a repository is written only when it isn't there: it is yours
to add methods to. The same from a program: `admin.Build` ([Administration](Admin.md#build)).

## The generated code {#generated}

`model.go`: a struct per entity, named in the singular, with `json` tags; the enums as constants.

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

- Types: `integer` → `int64`, `decimal` → `float64`, `boolean` → `bool`, texts and dates → `string`, others → `any`.
- A required property is a value; an optional one, or a `boolean`, a pointer, so that a value not set is not sent
  (`omitempty`) and `false` can be. `gateway.Ptr(v)` gives the pointer: `Population: gateway.Ptr(int64(45))`.
- A relation to many is a slice; a relation to one, a pointer.

`repository_country.go`: the repository of the entity, on `gateway.Repository[T]` of the client:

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

`metamodel.go`: `QCountry`, `QState`…, the metamodel of each entity for the [typed queries](#typed) (gateway ≥ 9.6).

## Repositories {#repository}

```go
func NewRepository[T any](client *Client, name string, options RepositoryOptions) *Repository[T]
```

`NewCountryRepository(client)` is `NewRepository[Country](client, "Countries", …)`; a repository can also be made
without generated code. `RepositoryOptions{Stage, View}` is where its queries run (empty: those of the connection).
`r.Name` is the name of the entity, `r.Client()` its connection.

| Method | |
| --- | --- |
| `Insert(ctx, entity, include...)` | inserts an entity (with the relations of `include`): what λORM answers, its keys |
| `BulkInsert(ctx, entities, include...)` | inserts several |
| `Update(ctx, entity, include...)` | updates an entity by its key: the rows |
| `Merge(ctx, entity, include...)`, `BulkMerge(ctx, entities, include...)` | updates, or inserts what isn't there |
| `Upsert(ctx, entity, include...)` | inserts or updates: the rows |
| `Delete(ctx, entity, include...)`, `BulkDelete(ctx, entities, include...)` | deletes by the keys; `BulkDelete` answers the number of rows deleted (`int64`; gateway ≥ 9.38.7) |
| `List(ctx, data)` | every entity, read into `T` |
| `Execute(ctx, query, data)` | a query given after the name of the entity: `.filter(p => p.id == id)` |
| `Query()` | a query by its clauses ([below](#query)) |

`include` are relations as λORM writes them: `"p => p.states"`, `"p => [p.states, p.region]"`.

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

More on repositories: [Repositories](../../usage/Repository.md).

## Queries of a repository {#query}

`Query()` builds a query of the entity by its clauses, each one a text of λORM, in the order of λORM: `Filter`,
`Include`, `Having`, `Map`, `Sort`, `Page`. It runs with an action:

| Action | |
| --- | --- |
| `List(ctx, data) ([]T, error)` | its rows, read into `T` |
| `First(ctx, data) (*T, error)` | the first row, `nil` when there is none |
| `Execute(ctx, data) (any, error)` | its result as it comes (a `Map` answers other shapes than `T`) |
| `DeleteAll(ctx, data) (int64, error)` | deletes the rows of its `Filter`: how many |
| `UpdateAll(ctx, set, data) (int64, error)` | sets what `set` says in the rows of its `Filter`: `"p => { name: concat(p.name, '!') }"` |
| `Insert(ctx, entity)`, `BulkInsert(ctx, entities)` | inserts with the relations of its `Include` |
| `Text() string` | the query of λORM it runs |

```go
arg, err := countries.Query().
	Filter("p => p.iso3 == iso3").
	Include("p => p.states.filter(s => s.name.startsWith('B'))").
	First(ctx, map[string]any{"iso3": "ARG"})

q := countries.Query().Filter("p => p.name.startsWith('A')").Map("p => { country: p.name, code: p.iso3 }").Sort("p => p.country")
fmt.Println(q.Text())   // Countries.filter(p => p.name.startsWith('A')).map(p => { country: p.name, code: p.iso3 }).sort(p => p.country)
```

A `Query` keeps its clauses: don't share one between goroutines.

## Typed queries {#typed}

`gateway.Typed(repository, NewQEntity)` builds the query with the metamodel of the entity: the compiler checks each
property and each type, and every value it meets goes to the data of the query as a variable (`_v1`, `_v2`…), never
into its text.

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

| Clause | Takes |
| --- | --- |
| `Filter(func(M) query.Condition)` | the rows of a condition |
| `Include(func(M) query.Expr)` | one relation (`p.Category()`), several (`query.Many(p.Customer(), p.Details())`), a list with its own clauses |
| `Having(func(M) query.Condition)` | the groups of a `Map` with aggregates: `query.Count().Gt(5)` |
| `Map(func(M) query.Projection)` | what each row answers: `query.Project("name", p.Name).And("total", p.Price.Sum())` |
| `Sort(func(M) query.Expr)` | `p.Name`, `p.Name.Desc()`, `query.Many(p.Region, p.Name.Desc())` |
| `Page(page, records)` | a page, from 1 |

| Action | |
| --- | --- |
| `List(ctx)`, `First(ctx)` | its rows into `T`, the first one |
| `TypedList[R](ctx, q)` | its rows into `R`, the shape of its `Map` |
| `Execute(ctx, data)` | its result as it comes, with the variables of `data` (`query.Var`) |
| `DeleteAll(ctx)` | deletes the rows of its `Filter` (none: all of them) |
| `UpdateAll(ctx, func(M) query.Projection)` | sets values in the rows of its `Filter`: `query.Project("price", query.Val(price))` |
| `Text()`, `Values()`, `Data(data)` | its text of λORM, the values it met by their variables, and the data it runs with |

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

### The metamodel {#metamodel}

`QProduct` embeds `query.Entity` and has a field per property, of the type of its expressions, and a method per
relation: `p.Category()` is a `QCategory`, `p.Details()` a `query.List[QDetail]`, which takes its own `Filter`,
`Include`, `Map` and `Sort` inside an include:

```go
Include(func(c domain.QCountry) query.Expr {
	return c.States().
		Filter(func(s domain.QState) query.Condition { return s.Name.StartsWith("B") }).
		Sort(func(s domain.QState) query.Expr { return s.Name })
})
```

A property whose name is one of the methods of `query.Entity` (`Count`, `Eq`, `String`…) gets a `_` after it (`Count_`).

### The expressions (package query) {#expressions}

They are the ones of λORM only, with no functions or clauses of their own:

| Type | Expressions |
| --- | --- |
| every expression | `Eq`, `Ne` (with `nil`: `isNull`, `isNotNull`), `IsNull`, `IsNotNull`, `In` (a slice, or a `Var`), `Nvl`, `Count`, `Asc`, `Desc` |
| `query.Condition` | `And`, `Or`, `Not`; `query.All(…)` (`&&`), `query.Any(…)` (`\|\|`); a `boolean` property is a condition |
| `query.Number` | `Gt`, `Ge`, `Lt`, `Le`, `Between`, `Plus`, `Minus`, `Times`, `Div`, `Abs`, `Ceil`, `Floor`, `Round(decimals)`, `Sum`, `Avg`, `Min`, `Max` |
| `query.String` | `Like`, `StartsWith`, `Includes`, `Concat`, `Lower`, `Upper`, `Trim`, `Substr(from, length)`, `Min`, `Max` |
| `query.Date` | `Gt`, `Ge`, `Lt`, `Le`, `Between`, `Year`, `Month`, `Day`, `AddDay`, `AddMonth`, `DayDiff`, `Min`, `Max`; `query.Now()`, `query.Today()` |
| values | `query.Val(v)` a value, `query.Var("name")` a variable of the data given to `Execute`, `query.Count()` `count(1)` |
| projections | `query.Project(name, expr).And(name, expr)`; `query.Many(…)` several expressions in one clause |

A property of another type (json, vector…) is a `query.Value`, with the operations of every expression. More, for every
client: [Typed queries](../../usage/TypedQueries.md).
