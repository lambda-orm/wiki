# Repositorios y consultas tipadas {#repositories}

Un repositorio es la entidad de un schema como una clase del programa: sus filas leídas en el modelo, sus escrituras
por métodos, sus consultas armadas por cláusulas. Cada método es una consulta de λORM que el gateway ejecuta con los
permisos de la credencial ([Repositorio](../../usage/Repository.md)).

## El código de un schema: dgw build {#build}

[`dgw build -l csharp`](../cli/index.md) le pide al gateway el código del dominio del schema (gateway ≥ 9.3) y lo
escribe en una carpeta:

```sh
dgw build -l csharp --out Countries/Domain
```

```text
CountryRepository.cs  Metamodel.cs  Model.cs  StateRepository.cs
```

| Archivo | Qué tiene |
| --- | --- |
| `Model.cs` | una clase por entidad, con sus propiedades y sus relaciones (`Country`, `State`), en el namespace de `paths.domain` del schema |
| `<Entity>Repository.cs` | un repositorio por entidad, un `Repository<T>` del cliente: `new CountryRepository(client)` |
| `Metamodel.cs` | el metamodelo de cada entidad para las [consultas tipadas](#typed) (`QCountry`, `QState`; gateway ≥ 9.6) |

| Flag | |
| --- | --- |
| `--out <carpeta>` | la carpeta de esta máquina donde van los archivos |
| `--namespace <ns>` | el namespace del código (por defecto el de `paths.domain`) |
| `-m`, `-r` | solo el modelo, o solo los repositorios (los dos cuando no se da ninguno) |
| `--view <view.role>` | el dominio que ve ese rol |
| `--all-roles` | cada rol de `--view` en su carpeta |
| `--write` | también lo escribe en el workspace del schema |

El modelo y el metamodelo se reescriben en cada build: vuelve a ejecutarlo cuando cambia el schema. Un repositorio es
tuyo una vez escrito: agrégale tus propios métodos. Lo mismo desde un programa: [`AdminClient.BuildAsync`](Admin.md#build).

## Repository&lt;T&gt; {#repository}

```csharp
public class Repository<T>(GatewayClient client, string name, RepositoryOptions? options = null)
```

`T` es la clase de la entidad, `name` su nombre en el dominio (`"Countries"`). Un repositorio generado es uno de estos
con su entidad fijada; un `Repository<T>` también se puede crear directamente. `RepositoryOptions` dice dónde corren
sus consultas: `Stage` y `View` (null: los de la conexión).

```csharp
var countries = new CountryRepository(client);
var inTest = new Repository<Country>(client, "Countries", new RepositoryOptions { Stage = "test" });
```

| Método | Responde |
| --- | --- |
| `InsertAsync(entity, include)` | inserta una entidad, con las relaciones de `include` si se da: lo que responde λORM (sus claves) |
| `BulkInsertAsync(entities, include)` | inserta varias |
| `UpdateAsync(entity, include)` | `long`: actualiza una entidad por su clave, las filas |
| `MergeAsync(entity, include)` | `long`: actualiza o inserta |
| `UpsertAsync(entity, include)` | `long`: inserta o actualiza |
| `DeleteAsync(entity, include)` | `long`: borra una entidad por su clave |
| `BulkDeleteAsync(entities, include)`, `BulkMergeAsync(entities, include)` | borra, o fusiona, varias; `BulkDeleteAsync` responde el número de filas borradas (`long`; gateway ≥ 9.38.7) |
| `ListAsync(data)` | `List<T>`: todas las entidades |
| `ExecuteAsync(query, data)` | ejecuta una consulta dada después del nombre de la entidad: `.filter(p => p.id == id)` |
| `Query()` | una [consulta por sus cláusulas](#query) |
| `Query(p => new QCountry(p))` | una [consulta tipada](#typed) |

`include` es el texto de un include de λORM: `"p => p.states"`, `"p => [p.states, p.region]"`.

```csharp
var country = new Country { Name = "Argentina", Iso3 = "ARG",
    States = [new State { Id = 1, Name = "Bs As" }, new State { Id = 2, Name = "Cordoba" }] };
await countries.InsertAsync(country, "p => p.states");

country.Name = "Argentina!";
await countries.UpdateAsync(country);
await countries.DeleteAsync(country, "p => p.states");
```

## Una consulta por sus cláusulas {#query}

`repository.Query()` arma una `Query<T>`, una consulta de la entidad por sus cláusulas como textos de λORM, en el
orden de λORM: filter, include, having, map, sort, page.

| Cláusula | |
| --- | --- |
| `Filter(predicate)` | conserva las filas de un predicado: `"p => p.region == region"` |
| `Include(relations)` | trae relaciones: `"p => p.states"`, `"p => [p.states, p.region]"` |
| `Having(predicate)` | filtra los grupos de un `Map` con agregados |
| `Map(projection)` | lo que responde cada fila: `"p => { name: p.name, count: count(1) }"` |
| `Sort(order)` | ordena las filas: `"p => p.name"`, `"p => [p.region, desc(p.name)]"` |
| `Page(page, records)` | una página de las filas, desde 1 |

| Acción | Responde |
| --- | --- |
| `ListAsync(data)` | `List<T>`: sus filas |
| `FirstAsync(data)` | `T?`: la primera fila, o null |
| `ExecuteAsync(data)`, `ExecuteAsync<R>(data)` | su resultado tal cual, o leído en `R` (la forma de su `Map`) |
| `DeleteAllAsync(data)` | `long`: borra las filas de su `Filter` |
| `UpdateAllAsync(set, data)` | `long`: pone `set` (`"p => { name: concat(p.name, '!') }"`) en las filas de su `Filter` |
| `InsertAsync(entity)`, `BulkInsertAsync(entities)` | inserta con las relaciones de su `Include` |

`Text` es la consulta de λORM que ejecuta; `ActionText(action)` la de una acción con sus cláusulas.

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

## Consultas tipadas {#typed}

`repository.Query(p => new QProduct(p))` arma una `TypedQuery<T, M>` con el metamodelo de la entidad: el compilador
comprueba cada propiedad y cada operador. Escribe el mismo texto de λORM que `Query()`, y todo valor que encuentra va
a los datos de la consulta como una variable (`_v1`, `_v2`…), nunca al texto
([Consultas tipadas](../../usage/TypedQueries.md)).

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

Tiene las cláusulas y las acciones de `Query()` (`Filter`, `Include`, `Having`, `Map`, `Sort`, `Page`; `ListAsync`,
`FirstAsync`, `ExecuteAsync`, `DeleteAllAsync`, `UpdateAllAsync`), con lambdas del metamodelo en vez de textos.
`Text` es la consulta de λORM, `Values` los valores que encontró por los nombres de sus variables, y `Data(data)` los
datos con que corre: sus valores y los dados.

### El metamodelo {#metamodel}

`Metamodel.cs` tiene una clase por entidad sobre `EntityPath`: cada propiedad una expresión de su tipo, cada relación
el metamodelo de su entidad.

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

| Tipo de la propiedad | Expresión | Qué tiene |
| --- | --- | --- |
| `integer`, `decimal` | `NumberExpr` | `> >= < <=` (`Gt`, `Ge`, `Lt`, `Le`), `Between`, `+ - * /` (`Plus`, `Minus`, `Times`, `Div`), `Sum`, `Avg`, `Max`, `Min`, `Round`, `Abs`, `Ceil`, `Floor` |
| `string` | `StringExpr` | las comparaciones, `Like`, `StartsWith`, `Includes`, `Upper`, `Lower`, `Trim`, `Substr`, `Concat`, `Max`, `Min` |
| `date`, `dateTime` | `DateExpr` | las comparaciones, `Year`, `Month`, `Day`, `AddDay`, `AddMonth`, `DayDiff`, `Max`, `Min` |
| `boolean` | `Condition` | una condición en sí |
| otros (json, vector, point…) | `ValueExpr` | lo que tiene toda expresión |
| una relación a uno | el metamodelo de su entidad | sus propiedades: `p.Category.Name` |
| una relación a muchos | `ListPath<E>` | en un `Include`, sus propias cláusulas: `Filter`, `Map`, `Sort`, `Include` |

Toda expresión tiene `Eq`, `Ne` (con `null`: `IsNull`, `IsNotNull`), `IsNull`, `IsNotNull`, `In(values)` o
`In(Var.Of("ids"))`, `Count`, `Nvl`, `Asc`, `Desc`.

### Condiciones, variables y funciones {#expressions}

| | |
| --- | --- |
| `a & b`, `a \| b`, `!a` | y, o, no (`And`, `Or`, `Not`); `Condition.All(…)`, `Condition.Any(…)` de varias |
| `Var.Of("name")` | una variable de los datos dados a la acción: `.Filter(p => p.Region.Eq(Var.Of("region"))).ListAsync(new { region = "Europe" })` |
| `Fn.Count()`, `Fn.Today()`, `Fn.Now()`, `Fn.Value(v)` | `count(1)`, hoy, ahora, un valor como expresión |
| `Many.Of(a, b, …)` | varias relaciones a incluir, o varios órdenes |
| `Projection.Of(name, expr).And(name, expr)` | lo que responde un `Map`, o lo que pone un `UpdateAllAsync` |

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

Solo existen las expresiones de λORM: una consulta tipada nunca dice algo que λORM no pueda ejecutar.
