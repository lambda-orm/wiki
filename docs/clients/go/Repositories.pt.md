# Repositórios e consultas tipadas {#repositories}

Uma consulta como texto roda como está ([Consultas](Queries.md)). Com o código que o `dgw build -l go` escreve, um
programa tem também os tipos das suas entidades, um repositório por entidade e o metamodelo para consultas que o
compilador verifica. Tudo termina como o mesmo texto de λORM, executado pelo gateway com as permissões da credencial.

## dgw build -l go {#build}

O [`dgw`](../cli/index.md) pede ao gateway o código do schema (a ação `sourceCode.write`) e o escreve:

```sh
dgw build -l go --out countries/domain
```

```text
metamodel.go  model.go  repository_country.go  repository_state.go
```

| Flag | |
| --- | --- |
| `-l`, `--language go` | a linguagem (`go`, também `golang`) |
| `-O`, `--out <pasta>` | onde escrever o código |
| `--namespace <pacote>` | o pacote do código; por padrão, a última pasta de `paths.domain` do schema (`countries/domain` → `domain`) |
| `-m`, `--model` / `-r`, `--repositories` | só o modelo (`model.go`, `metamodel.go`) ou só os repositórios; ambos quando nenhum é dado |
| `--view <view.role>` | o domínio desse papel: o código tem só o que o papel vê, e seus repositórios usam essa view |
| `--all-roles` | cada papel de `--view` na sua própria pasta |
| `--write` | também o escreve no workspace do schema, no gateway |

O modelo e o metamodelo são reescritos a cada build; um repositório só é escrito quando não está lá: é seu para
acrescentar métodos. O mesmo a partir de um programa: `admin.Build` ([Administração](Admin.md#build)).

## O código gerado {#generated}

`model.go`: um struct por entidade, com nome no singular, com tags `json`; os enums como constantes.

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

- Tipos: `integer` → `int64`, `decimal` → `float64`, `boolean` → `bool`, textos e datas → `string`, outros → `any`.
- Uma propriedade obrigatória é um valor; uma opcional, ou um `boolean`, um ponteiro, para que um valor não atribuído
  não seja enviado (`omitempty`) e `false` possa ser. `gateway.Ptr(v)` dá o ponteiro: `Population: gateway.Ptr(int64(45))`.
- Uma relação para muitos é um slice; uma relação para um, um ponteiro.

`repository_country.go`: o repositório da entidade, sobre `gateway.Repository[T]` do cliente:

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

`metamodel.go`: `QCountry`, `QState`…, o metamodelo de cada entidade para as [consultas tipadas](#typed) (gateway ≥ 9.6).

## Repositórios {#repository}

```go
func NewRepository[T any](client *Client, name string, options RepositoryOptions) *Repository[T]
```

`NewCountryRepository(client)` é `NewRepository[Country](client, "Countries", …)`; um repositório também pode ser
criado sem código gerado. `RepositoryOptions{Stage, View}` é onde suas consultas rodam (vazio: os da conexão).
`r.Name` é o nome da entidade, `r.Client()` sua conexão.

| Método | |
| --- | --- |
| `Insert(ctx, entity, include...)` | insere uma entidade (com as relações de `include`): o que o λORM responde, suas chaves |
| `BulkInsert(ctx, entities, include...)` | insere várias |
| `Update(ctx, entity, include...)` | atualiza uma entidade pela chave: as linhas |
| `Merge(ctx, entity, include...)`, `BulkMerge(ctx, entities, include...)` | atualiza, ou insere o que não está |
| `Upsert(ctx, entity, include...)` | insere ou atualiza: as linhas |
| `Delete(ctx, entity, include...)`, `BulkDelete(ctx, entities, include...)` | apaga pelas chaves; `BulkDelete` responde o número de linhas apagadas (`int64`; gateway ≥ 9.38.7) |
| `List(ctx, data)` | todas as entidades, lidas em `T` |
| `Execute(ctx, query, data)` | uma consulta dada depois do nome da entidade: `.filter(p => p.id == id)` |
| `Query()` | uma consulta por suas cláusulas ([abaixo](#query)) |

`include` são relações como o λORM as escreve: `"p => p.states"`, `"p => [p.states, p.region]"`.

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

Mais sobre repositórios: [Repositórios](../../usage/Repository.md).

## Consultas de um repositório {#query}

`Query()` constrói uma consulta da entidade por suas cláusulas, cada uma um texto de λORM, na ordem do λORM: `Filter`,
`Include`, `Having`, `Map`, `Sort`, `Page`. Roda com uma ação:

| Ação | |
| --- | --- |
| `List(ctx, data) ([]T, error)` | suas linhas, lidas em `T` |
| `First(ctx, data) (*T, error)` | a primeira linha, `nil` quando não há |
| `Execute(ctx, data) (any, error)` | seu resultado como vem (um `Map` responde outras formas que `T`) |
| `DeleteAll(ctx, data) (int64, error)` | apaga as linhas do seu `Filter`: quantas |
| `UpdateAll(ctx, set, data) (int64, error)` | atribui o que `set` diz nas linhas do seu `Filter`: `"p => { name: concat(p.name, '!') }"` |
| `Insert(ctx, entity)`, `BulkInsert(ctx, entities)` | insere com as relações do seu `Include` |
| `Text() string` | a consulta de λORM que executa |

```go
arg, err := countries.Query().
	Filter("p => p.iso3 == iso3").
	Include("p => p.states.filter(s => s.name.startsWith('B'))").
	First(ctx, map[string]any{"iso3": "ARG"})

q := countries.Query().Filter("p => p.name.startsWith('A')").Map("p => { country: p.name, code: p.iso3 }").Sort("p => p.country")
fmt.Println(q.Text())   // Countries.filter(p => p.name.startsWith('A')).map(p => { country: p.name, code: p.iso3 }).sort(p => p.country)
```

Uma `Query` guarda suas cláusulas: não compartilhe uma entre goroutines.

## Consultas tipadas {#typed}

`gateway.Typed(repository, NewQEntity)` constrói a consulta com o metamodelo da entidade: o compilador verifica cada
propriedade e cada tipo, e cada valor que encontra vai para os dados da consulta como uma variável (`_v1`, `_v2`…),
nunca para o seu texto.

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

| Cláusula | Recebe |
| --- | --- |
| `Filter(func(M) query.Condition)` | as linhas de uma condição |
| `Include(func(M) query.Expr)` | uma relação (`p.Category()`), várias (`query.Many(p.Customer(), p.Details())`), uma lista com suas próprias cláusulas |
| `Having(func(M) query.Condition)` | os grupos de um `Map` com agregados: `query.Count().Gt(5)` |
| `Map(func(M) query.Projection)` | o que cada linha responde: `query.Project("name", p.Name).And("total", p.Price.Sum())` |
| `Sort(func(M) query.Expr)` | `p.Name`, `p.Name.Desc()`, `query.Many(p.Region, p.Name.Desc())` |
| `Page(page, records)` | uma página, a partir de 1 |

| Ação | |
| --- | --- |
| `List(ctx)`, `First(ctx)` | suas linhas em `T`, a primeira |
| `TypedList[R](ctx, q)` | suas linhas em `R`, a forma do seu `Map` |
| `Execute(ctx, data)` | seu resultado como vem, com as variáveis de `data` (`query.Var`) |
| `DeleteAll(ctx)` | apaga as linhas do seu `Filter` (sem ele: todas) |
| `UpdateAll(ctx, func(M) query.Projection)` | atribui valores nas linhas do seu `Filter`: `query.Project("price", query.Val(price))` |
| `Text()`, `Values()`, `Data(data)` | seu texto de λORM, os valores que encontrou por suas variáveis, e os dados com que roda |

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

### O metamodelo {#metamodel}

`QProduct` embute `query.Entity` e tem um campo por propriedade, do tipo das suas expressões, e um método por relação:
`p.Category()` é um `QCategory`, `p.Details()` uma `query.List[QDetail]`, que recebe seus próprios `Filter`, `Include`,
`Map` e `Sort` dentro de um include:

```go
Include(func(c domain.QCountry) query.Expr {
	return c.States().
		Filter(func(s domain.QState) query.Condition { return s.Name.StartsWith("B") }).
		Sort(func(s domain.QState) query.Expr { return s.Name })
})
```

Uma propriedade cujo nome é um dos métodos de `query.Entity` (`Count`, `Eq`, `String`…) ganha um `_` depois (`Count_`).

### As expressões (pacote query) {#expressions}

São só as do λORM, sem funções nem cláusulas próprias:

| Tipo | Expressões |
| --- | --- |
| toda expressão | `Eq`, `Ne` (com `nil`: `isNull`, `isNotNull`), `IsNull`, `IsNotNull`, `In` (um slice, ou um `Var`), `Nvl`, `Count`, `Asc`, `Desc` |
| `query.Condition` | `And`, `Or`, `Not`; `query.All(…)` (`&&`), `query.Any(…)` (`\|\|`); uma propriedade `boolean` é uma condição |
| `query.Number` | `Gt`, `Ge`, `Lt`, `Le`, `Between`, `Plus`, `Minus`, `Times`, `Div`, `Abs`, `Ceil`, `Floor`, `Round(decimals)`, `Sum`, `Avg`, `Min`, `Max` |
| `query.String` | `Like`, `StartsWith`, `Includes`, `Concat`, `Lower`, `Upper`, `Trim`, `Substr(from, length)`, `Min`, `Max` |
| `query.Date` | `Gt`, `Ge`, `Lt`, `Le`, `Between`, `Year`, `Month`, `Day`, `AddDay`, `AddMonth`, `DayDiff`, `Min`, `Max`; `query.Now()`, `query.Today()` |
| valores | `query.Val(v)` um valor, `query.Var("name")` uma variável dos dados dados a `Execute`, `query.Count()` `count(1)` |
| projeções | `query.Project(name, expr).And(name, expr)`; `query.Many(…)` várias expressões numa cláusula |

Uma propriedade de outro tipo (json, vector…) é um `query.Value`, com as operações de toda expressão. Mais, para todos
os clientes: [Consultas tipadas](../../usage/TypedQueries.md).
