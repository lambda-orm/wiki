# Repositorios y consultas tipadas {#repositories}

Una consulta como texto se ejecuta tal cual ([Consultas](Queries.md)). Con el código que escribe `dgw build -l go`, un
programa tiene además los tipos de sus entidades, un repositorio por entidad y el metamodelo para consultas que
comprueba el compilador. Todo termina como el mismo texto de λORM, que el gateway ejecuta con los permisos de la
credencial.

## dgw build -l go {#build}

[`dgw`](../cli/index.md) pide al gateway el código del esquema (la acción `sourceCode.write`) y lo escribe:

```sh
dgw build -l go --out countries/domain
```

```text
metamodel.go  model.go  repository_country.go  repository_state.go
```

| Flag | |
| --- | --- |
| `-l`, `--language go` | el lenguaje (`go`, también `golang`) |
| `-O`, `--out <carpeta>` | dónde escribir el código |
| `--namespace <paquete>` | el paquete del código; por defecto, la última carpeta de `paths.domain` del esquema (`countries/domain` → `domain`) |
| `-m`, `--model` / `-r`, `--repositories` | solo el modelo (`model.go`, `metamodel.go`) o solo los repositorios; ambos si no se da ninguno |
| `--view <view.role>` | el dominio de ese rol: el código tiene solo lo que ve el rol, y sus repositorios usan esa vista |
| `--all-roles` | cada rol de `--view` en su propia carpeta |
| `--write` | también lo escribe en el workspace del esquema, en el gateway |

El modelo y el metamodelo se reescriben en cada build; un repositorio se escribe solo si no está: es suyo para añadirle
métodos. Lo mismo desde un programa: `admin.Build` ([Administración](Admin.md#build)).

## El código generado {#generated}

`model.go`: un struct por entidad, con el nombre en singular, con tags `json`; los enums como constantes.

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

- Tipos: `integer` → `int64`, `decimal` → `float64`, `boolean` → `bool`, textos y fechas → `string`, otros → `any`.
- Una propiedad requerida es un valor; una opcional, o un `boolean`, un puntero, para que un valor sin asignar no se
  envíe (`omitempty`) y `false` sí se pueda enviar. `gateway.Ptr(v)` da el puntero: `Population: gateway.Ptr(int64(45))`.
- Una relación a muchos es un slice; una relación a uno, un puntero.

`repository_country.go`: el repositorio de la entidad, sobre `gateway.Repository[T]` del cliente:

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

`metamodel.go`: `QCountry`, `QState`…, el metamodelo de cada entidad para las [consultas tipadas](#typed) (gateway ≥ 9.6).

## Repositorios {#repository}

```go
func NewRepository[T any](client *Client, name string, options RepositoryOptions) *Repository[T]
```

`NewCountryRepository(client)` es `NewRepository[Country](client, "Countries", …)`; también se puede crear un
repositorio sin código generado. `RepositoryOptions{Stage, View}` es dónde se ejecutan sus consultas (vacío: los de la
conexión). `r.Name` es el nombre de la entidad, `r.Client()` su conexión.

| Método | |
| --- | --- |
| `Insert(ctx, entity, include...)` | inserta una entidad (con las relaciones de `include`): lo que responde λORM, sus claves |
| `BulkInsert(ctx, entities, include...)` | inserta varias |
| `Update(ctx, entity, include...)` | actualiza una entidad por su clave: las filas |
| `Merge(ctx, entity, include...)`, `BulkMerge(ctx, entities, include...)` | actualiza, o inserta lo que no está |
| `Upsert(ctx, entity, include...)` | inserta o actualiza: las filas |
| `Delete(ctx, entity, include...)`, `BulkDelete(ctx, entities, include...)` | borra por las claves; `BulkDelete` responde el número de filas borradas (`int64`; gateway ≥ 9.38.7) |
| `List(ctx, data)` | todas las entidades, leídas en `T` |
| `Execute(ctx, query, data)` | una consulta dada después del nombre de la entidad: `.filter(p => p.id == id)` |
| `Query()` | una consulta por sus cláusulas ([abajo](#query)) |

`include` son relaciones como las escribe λORM: `"p => p.states"`, `"p => [p.states, p.region]"`.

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

Más sobre repositorios: [Repositorios](../../usage/Repository.md).

## Consultas de un repositorio {#query}

`Query()` construye una consulta de la entidad por sus cláusulas, cada una un texto de λORM, en el orden de λORM:
`Filter`, `Include`, `Having`, `Map`, `Sort`, `Page`. Se ejecuta con una acción:

| Acción | |
| --- | --- |
| `List(ctx, data) ([]T, error)` | sus filas, leídas en `T` |
| `First(ctx, data) (*T, error)` | la primera fila, `nil` si no hay |
| `Execute(ctx, data) (any, error)` | su resultado tal como llega (un `Map` responde otras formas que `T`) |
| `DeleteAll(ctx, data) (int64, error)` | borra las filas de su `Filter`: cuántas |
| `UpdateAll(ctx, set, data) (int64, error)` | asigna lo que dice `set` en las filas de su `Filter`: `"p => { name: concat(p.name, '!') }"` |
| `Insert(ctx, entity)`, `BulkInsert(ctx, entities)` | inserta con las relaciones de su `Include` |
| `Text() string` | la consulta de λORM que ejecuta |

```go
arg, err := countries.Query().
	Filter("p => p.iso3 == iso3").
	Include("p => p.states.filter(s => s.name.startsWith('B'))").
	First(ctx, map[string]any{"iso3": "ARG"})

q := countries.Query().Filter("p => p.name.startsWith('A')").Map("p => { country: p.name, code: p.iso3 }").Sort("p => p.country")
fmt.Println(q.Text())   // Countries.filter(p => p.name.startsWith('A')).map(p => { country: p.name, code: p.iso3 }).sort(p => p.country)
```

Una `Query` guarda sus cláusulas: no comparta una entre goroutines.

## Consultas tipadas {#typed}

`gateway.Typed(repository, NewQEntity)` construye la consulta con el metamodelo de la entidad: el compilador comprueba
cada propiedad y cada tipo, y cada valor que encuentra va a los datos de la consulta como una variable (`_v1`,
`_v2`…), nunca a su texto.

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

| Cláusula | Recibe |
| --- | --- |
| `Filter(func(M) query.Condition)` | las filas de una condición |
| `Include(func(M) query.Expr)` | una relación (`p.Category()`), varias (`query.Many(p.Customer(), p.Details())`), una lista con sus propias cláusulas |
| `Having(func(M) query.Condition)` | los grupos de un `Map` con agregados: `query.Count().Gt(5)` |
| `Map(func(M) query.Projection)` | lo que responde cada fila: `query.Project("name", p.Name).And("total", p.Price.Sum())` |
| `Sort(func(M) query.Expr)` | `p.Name`, `p.Name.Desc()`, `query.Many(p.Region, p.Name.Desc())` |
| `Page(page, records)` | una página, desde 1 |

| Acción | |
| --- | --- |
| `List(ctx)`, `First(ctx)` | sus filas en `T`, la primera |
| `TypedList[R](ctx, q)` | sus filas en `R`, la forma de su `Map` |
| `Execute(ctx, data)` | su resultado tal como llega, con las variables de `data` (`query.Var`) |
| `DeleteAll(ctx)` | borra las filas de su `Filter` (sin él: todas) |
| `UpdateAll(ctx, func(M) query.Projection)` | asigna valores en las filas de su `Filter`: `query.Project("price", query.Val(price))` |
| `Text()`, `Values()`, `Data(data)` | su texto de λORM, los valores que encontró por sus variables, y los datos con los que se ejecuta |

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

### El metamodelo {#metamodel}

`QProduct` incluye `query.Entity` y tiene un campo por propiedad, del tipo de sus expresiones, y un método por relación:
`p.Category()` es un `QCategory`, `p.Details()` un `query.List[QDetail]`, que recibe sus propios `Filter`, `Include`,
`Map` y `Sort` dentro de un include:

```go
Include(func(c domain.QCountry) query.Expr {
	return c.States().
		Filter(func(s domain.QState) query.Condition { return s.Name.StartsWith("B") }).
		Sort(func(s domain.QState) query.Expr { return s.Name })
})
```

Una propiedad cuyo nombre es uno de los métodos de `query.Entity` (`Count`, `Eq`, `String`…) lleva un `_` detrás
(`Count_`).

### Las expresiones (paquete query) {#expressions}

Son solo las de λORM, sin funciones ni cláusulas propias:

| Tipo | Expresiones |
| --- | --- |
| toda expresión | `Eq`, `Ne` (con `nil`: `isNull`, `isNotNull`), `IsNull`, `IsNotNull`, `In` (un slice, o un `Var`), `Nvl`, `Count`, `Asc`, `Desc` |
| `query.Condition` | `And`, `Or`, `Not`; `query.All(…)` (`&&`), `query.Any(…)` (`\|\|`); una propiedad `boolean` es una condición |
| `query.Number` | `Gt`, `Ge`, `Lt`, `Le`, `Between`, `Plus`, `Minus`, `Times`, `Div`, `Abs`, `Ceil`, `Floor`, `Round(decimals)`, `Sum`, `Avg`, `Min`, `Max` |
| `query.String` | `Like`, `StartsWith`, `Includes`, `Concat`, `Lower`, `Upper`, `Trim`, `Substr(from, length)`, `Min`, `Max` |
| `query.Date` | `Gt`, `Ge`, `Lt`, `Le`, `Between`, `Year`, `Month`, `Day`, `AddDay`, `AddMonth`, `DayDiff`, `Min`, `Max`; `query.Now()`, `query.Today()` |
| valores | `query.Val(v)` un valor, `query.Var("name")` una variable de los datos dados a `Execute`, `query.Count()` `count(1)` |
| proyecciones | `query.Project(name, expr).And(name, expr)`; `query.Many(…)` varias expresiones en una cláusula |

Una propiedad de otro tipo (json, vector…) es un `query.Value`, con las operaciones de toda expresión. Más, para todos
los clientes: [Consultas tipadas](../../usage/TypedQueries.md).
