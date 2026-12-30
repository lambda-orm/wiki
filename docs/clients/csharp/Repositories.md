# Repositories and typed queries {#repositories}

A repository is the entity of a schema as a class of the program: its rows read into the model, its writes by
methods, its queries built by clauses. Each method is a query of λORM that the gateway runs with the permissions of
the credential ([Repository](../../usage/Repository.md)).

## The code of a schema: dgw build {#build}

[`dgw build -l csharp`](../cli/index.md) asks the gateway for the code of the domain of the schema (gateway ≥ 9.3) and
writes it in a folder:

```sh
dgw build -l csharp --out Countries/Domain
```

```text
CountryRepository.cs  Metamodel.cs  Model.cs  StateRepository.cs
```

| File | What it has |
| --- | --- |
| `Model.cs` | a class per entity, with its properties and its relations (`Country`, `State`), in the namespace of `paths.domain` of the schema |
| `<Entity>Repository.cs` | a repository per entity, a `Repository<T>` of the client: `new CountryRepository(client)` |
| `Metamodel.cs` | the metamodel of each entity for the [typed queries](#typed) (`QCountry`, `QState`; gateway ≥ 9.6) |

| Flag | |
| --- | --- |
| `--out <folder>` | the folder of this machine the files go to |
| `--namespace <ns>` | the namespace of the code (by default the one of `paths.domain`) |
| `-m`, `-r` | only the model, or only the repositories (both when neither is given) |
| `--view <view.role>` | the domain that role sees |
| `--all-roles` | each role of `--view` in its folder |
| `--write` | also write it in the workspace of the schema |

The model and the metamodel are rewritten on each build: run it again when the schema changes. A repository is yours
once written: add your own methods to it. The same from a program: [`AdminClient.BuildAsync`](Admin.md#build).

## Repository&lt;T&gt; {#repository}

```csharp
public class Repository<T>(GatewayClient client, string name, RepositoryOptions? options = null)
```

`T` is the class of the entity, `name` its name in the domain (`"Countries"`). A generated repository is one of these
with its entity set; a `Repository<T>` can also be created directly. `RepositoryOptions` says where its queries run:
`Stage` and `View` (null: those of the connection).

```csharp
var countries = new CountryRepository(client);
var inTest = new Repository<Country>(client, "Countries", new RepositoryOptions { Stage = "test" });
```

| Method | Answers |
| --- | --- |
| `InsertAsync(entity, include)` | inserts an entity, with the relations of `include` if given: what λORM answers (its keys) |
| `BulkInsertAsync(entities, include)` | inserts several |
| `UpdateAsync(entity, include)` | `long`: updates an entity by its key, the rows |
| `MergeAsync(entity, include)` | `long`: updates or inserts |
| `UpsertAsync(entity, include)` | `long`: inserts or updates |
| `DeleteAsync(entity, include)` | `long`: deletes an entity by its key |
| `BulkDeleteAsync(entities, include)`, `BulkMergeAsync(entities, include)` | deletes, or merges, several; `BulkDeleteAsync` answers the number of rows deleted (`long`; gateway ≥ 9.38.7) |
| `ListAsync(data)` | `List<T>`: every entity |
| `ExecuteAsync(query, data)` | runs a query given after the name of the entity: `.filter(p => p.id == id)` |
| `Query()` | a [query by its clauses](#query) |
| `Query(p => new QCountry(p))` | a [typed query](#typed) |

`include` is the text of an include of λORM: `"p => p.states"`, `"p => [p.states, p.region]"`.

```csharp
var country = new Country { Name = "Argentina", Iso3 = "ARG",
    States = [new State { Id = 1, Name = "Bs As" }, new State { Id = 2, Name = "Cordoba" }] };
await countries.InsertAsync(country, "p => p.states");

country.Name = "Argentina!";
await countries.UpdateAsync(country);
await countries.DeleteAsync(country, "p => p.states");
```

## A query by its clauses {#query}

`repository.Query()` builds a `Query<T>`, a query of the entity by its clauses as texts of λORM, in the order of
λORM: filter, include, having, map, sort, page.

| Clause | |
| --- | --- |
| `Filter(predicate)` | keeps the rows of a predicate: `"p => p.region == region"` |
| `Include(relations)` | brings relations: `"p => p.states"`, `"p => [p.states, p.region]"` |
| `Having(predicate)` | filters the groups of a `Map` with aggregates |
| `Map(projection)` | what each row answers: `"p => { name: p.name, count: count(1) }"` |
| `Sort(order)` | orders the rows: `"p => p.name"`, `"p => [p.region, desc(p.name)]"` |
| `Page(page, records)` | a page of the rows, from 1 |

| Action | Answers |
| --- | --- |
| `ListAsync(data)` | `List<T>`: its rows |
| `FirstAsync(data)` | `T?`: the first row, or null |
| `ExecuteAsync(data)`, `ExecuteAsync<R>(data)` | its result as it comes, or read into `R` (the shape of its `Map`) |
| `DeleteAllAsync(data)` | `long`: deletes the rows of its `Filter` |
| `UpdateAllAsync(set, data)` | `long`: sets `set` (`"p => { name: concat(p.name, '!') }"`) in the rows of its `Filter` |
| `InsertAsync(entity)`, `BulkInsertAsync(entities)` | inserts with the relations of its `Include` |

`Text` is the query of λORM it runs; `ActionText(action)` the one of an action with its clauses.

```csharp
var query = countries.Query()
    .Filter("p => p.name.startsWith('A')")
    .Map("p => { country: p.name, code: p.iso3 }")
    .Sort("p => p.country");
Console.WriteLine(query.Text);
// Countries.filter(p => p.name.startsWith('A')).map(p => { country: p.name, code: p.iso3 }).sort(p => p.country)
foreach (var row in await query.ExecuteAsync<List<Row>>()) Console.WriteLine($"{row.Code} {row.Country}");

var first = await countries.Query()
    .Filter("p => p.name.startsWith(letter)")
    .Include("p => p.states.filter(s => s.name.startsWith('B'))")
    .FirstAsync(new { letter = "B" });

await countries.Query().Include("p => p.states").BulkInsertAsync(data);
long deleted = await countries.Query().Filter("p => p.region == region").DeleteAllAsync(new { region = "Antarctic" });

record Row(string Country, string Code);
```

## Typed queries {#typed}

`repository.Query(p => new QProduct(p))` builds a `TypedQuery<T, M>` with the metamodel of the entity: the compiler
checks every property and every operator. It writes the same text of λORM as `Query()`, and every value it meets goes
to the data of the query as a variable (`_v1`, `_v2`…), never into the text ([Typed queries](../../usage/TypedQueries.md)).

```csharp
using LambdaOrm.DataGateway.Typed;

var expensive = await products.Query(p => new QProduct(p))
    .Filter(p => p.Price > minPrice & p.Category.Name.Eq("Beverages"))
    .Include(p => p.Category)
    .Sort(p => Many.Of(p.Category.Name, p.Price.Desc()))
    .Page(1, 20)
    .ListAsync();
// Products.filter(p => p.price > _v1 && p.category.name == _v2).include(p => p.category)…

var byCategory = await products.Query(p => new QProduct(p))
    .Having(p => Fn.Count() > 5)
    .Map(p => Projection.Of("category", p.Category.Name).And("products", Fn.Count()).And("avg", p.Price.Avg()))
    .ExecuteAsync<List<Row>>();
```

It has the clauses and the actions of `Query()` (`Filter`, `Include`, `Having`, `Map`, `Sort`, `Page`; `ListAsync`,
`FirstAsync`, `ExecuteAsync`, `DeleteAllAsync`, `UpdateAllAsync`), with lambdas of the metamodel instead of texts.
`Text` is the query of λORM, `Values` the values it met by the names of their variables, and `Data(data)` the data it
runs with: its values and those given.

### The metamodel {#metamodel}

`Metamodel.cs` has a class per entity on `EntityPath`: each property an expression of its type, each relation the
metamodel of its entity.

```csharp
public sealed class QProduct(string path) : EntityPath(path)
{
    public NumberExpr Id => Number("id");
    public StringExpr Name => Text("name");
    public NumberExpr Price => Number("price");
    public Condition Discontinued => Bool("discontinued");
    public QCategory Category => One("category", p => new QCategory(p));
    public ListPath<QOrderDetail> Details => Many("details", p => new QOrderDetail(p));
}
```

| Type of the property | Expression | What it has |
| --- | --- | --- |
| `integer`, `decimal` | `NumberExpr` | `> >= < <=` (`Gt`, `Ge`, `Lt`, `Le`), `Between`, `+ - * /` (`Plus`, `Minus`, `Times`, `Div`), `Sum`, `Avg`, `Max`, `Min`, `Round`, `Abs`, `Ceil`, `Floor` |
| `string` | `StringExpr` | the comparisons, `Like`, `StartsWith`, `Includes`, `Upper`, `Lower`, `Trim`, `Substr`, `Concat`, `Max`, `Min` |
| `date`, `dateTime` | `DateExpr` | the comparisons, `Year`, `Month`, `Day`, `AddDay`, `AddMonth`, `DayDiff`, `Max`, `Min` |
| `boolean` | `Condition` | a condition itself |
| others (json, vector, point…) | `ValueExpr` | what every expression has |
| a relation to one | the metamodel of its entity | its properties: `p.Category.Name` |
| a relation to many | `ListPath<E>` | in an `Include`, its own clauses: `Filter`, `Map`, `Sort`, `Include` |

Every expression has `Eq`, `Ne` (with `null`: `IsNull`, `IsNotNull`), `IsNull`, `IsNotNull`, `In(values)` or
`In(Var.Of("ids"))`, `Count`, `Nvl`, `Asc`, `Desc`.

### Conditions, variables and functions {#expressions}

| | |
| --- | --- |
| `a & b`, `a \| b`, `!a` | and, or, not (`And`, `Or`, `Not`); `Condition.All(…)`, `Condition.Any(…)` of several |
| `Var.Of("name")` | a variable of the data given to the action: `.Filter(p => p.Region.Eq(Var.Of("region"))).ListAsync(new { region = "Europe" })` |
| `Fn.Count()`, `Fn.Today()`, `Fn.Now()`, `Fn.Value(v)` | `count(1)`, today, now, a value as an expression |
| `Many.Of(a, b, …)` | several relations to include, or several orders |
| `Projection.Of(name, expr).And(name, expr)` | what a `Map` answers, or what an `UpdateAllAsync` sets |

```csharp
// a relation to many with its own clauses
var argentina = await countries.Query(p => new QCountry(p))
    .Filter(p => p.Iso3.Eq("ARG"))
    .Include(p => p.States.Filter(s => s.Name.StartsWith("B")).Sort(s => s.Name))
    .FirstAsync();

// a write: the rows of the filter
long updated = await products.Query(p => new QProduct(p))
    .Filter(p => p.Discontinued)
    .UpdateAllAsync(p => Projection.Of("price", p.Price * 1.1));
```

Only the expressions of λORM exist: a typed query never says what λORM can't run.
