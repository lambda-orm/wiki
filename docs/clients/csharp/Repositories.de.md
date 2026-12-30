# Repositories und typisierte Abfragen {#repositories}

Ein Repository ist die Entität eines Schemas als Klasse des Programms: ihre Zeilen ins Modell gelesen, ihre
Schreibvorgänge als Methoden, ihre Abfragen aus Klauseln gebaut. Jede Methode ist eine Abfrage von λORM, die das
Gateway mit den Berechtigungen der Anmeldedaten ausführt ([Repository](../../usage/Repository.md)).

## Der Code eines Schemas: dgw build {#build}

[`dgw build -l csharp`](../cli/index.md) fragt das Gateway nach dem Code der Domäne des Schemas (Gateway ≥ 9.3) und
schreibt ihn in einen Ordner:

```sh
dgw build -l csharp --out Countries/Domain
```

```text
CountryRepository.cs  Metamodel.cs  Model.cs  StateRepository.cs
```

| Datei | Inhalt |
| --- | --- |
| `Model.cs` | eine Klasse pro Entität, mit ihren Eigenschaften und Relationen (`Country`, `State`), im Namespace von `paths.domain` des Schemas |
| `<Entity>Repository.cs` | ein Repository pro Entität, ein `Repository<T>` des Clients: `new CountryRepository(client)` |
| `Metamodel.cs` | das Metamodell jeder Entität für die [typisierten Abfragen](#typed) (`QCountry`, `QState`; Gateway ≥ 9.6) |

| Flag | |
| --- | --- |
| `--out <Ordner>` | der Ordner dieser Maschine, in den die Dateien kommen |
| `--namespace <ns>` | der Namespace des Codes (standardmäßig der von `paths.domain`) |
| `-m`, `-r` | nur das Modell oder nur die Repositories (beides, wenn keines angegeben ist) |
| `--view <view.role>` | die Domäne, die diese Rolle sieht |
| `--all-roles` | jede Rolle von `--view` in ihrem Ordner |
| `--write` | schreibt es auch in den Workspace des Schemas |

Modell und Metamodell werden bei jedem Build neu geschrieben: Führen Sie ihn erneut aus, wenn sich das Schema ändert.
Ein Repository gehört Ihnen, sobald es geschrieben ist: Fügen Sie eigene Methoden hinzu. Dasselbe aus einem Programm:
[`AdminClient.BuildAsync`](Admin.md#build).

## Repository&lt;T&gt; {#repository}

```csharp
public class Repository<T>(GatewayClient client, string name, RepositoryOptions? options = null)
```

`T` ist die Klasse der Entität, `name` ihr Name in der Domäne (`"Countries"`). Ein generiertes Repository ist eines
davon mit festgelegter Entität; ein `Repository<T>` lässt sich auch direkt erzeugen. `RepositoryOptions` sagt, wo seine
Abfragen laufen: `Stage` und `View` (null: die der Verbindung).

```csharp
var countries = new CountryRepository(client);
var inTest = new Repository<Country>(client, "Countries", new RepositoryOptions { Stage = "test" });
```

| Methode | Antwortet |
| --- | --- |
| `InsertAsync(entity, include)` | fügt eine Entität ein, mit den Relationen von `include`, falls angegeben: was λORM antwortet (ihre Schlüssel) |
| `BulkInsertAsync(entities, include)` | fügt mehrere ein |
| `UpdateAsync(entity, include)` | `long`: aktualisiert eine Entität über ihren Schlüssel, die Zeilen |
| `MergeAsync(entity, include)` | `long`: aktualisiert oder fügt ein |
| `UpsertAsync(entity, include)` | `long`: fügt ein oder aktualisiert |
| `DeleteAsync(entity, include)` | `long`: löscht eine Entität über ihren Schlüssel |
| `BulkDeleteAsync(entities, include)`, `BulkMergeAsync(entities, include)` | löscht bzw. mergt mehrere; `BulkDeleteAsync` antwortet die Anzahl der gelöschten Zeilen (`long`; Gateway ≥ 9.38.7) |
| `ListAsync(data)` | `List<T>`: alle Entitäten |
| `ExecuteAsync(query, data)` | führt eine Abfrage aus, die nach dem Namen der Entität folgt: `.filter(p => p.id == id)` |
| `Query()` | eine [Abfrage über ihre Klauseln](#query) |
| `Query(p => new QCountry(p))` | eine [typisierte Abfrage](#typed) |

`include` ist der Text eines Includes von λORM: `"p => p.states"`, `"p => [p.states, p.region]"`.

```csharp
var country = new Country { Name = "Argentina", Iso3 = "ARG",
    States = [new State { Id = 1, Name = "Bs As" }, new State { Id = 2, Name = "Cordoba" }] };
await countries.InsertAsync(country, "p => p.states");

country.Name = "Argentina!";
await countries.UpdateAsync(country);
await countries.DeleteAsync(country, "p => p.states");
```

## Eine Abfrage über ihre Klauseln {#query}

`repository.Query()` baut eine `Query<T>`, eine Abfrage der Entität über ihre Klauseln als Texte von λORM, in der
Reihenfolge von λORM: filter, include, having, map, sort, page.

| Klausel | |
| --- | --- |
| `Filter(predicate)` | behält die Zeilen eines Prädikats: `"p => p.region == region"` |
| `Include(relations)` | holt Relationen: `"p => p.states"`, `"p => [p.states, p.region]"` |
| `Having(predicate)` | filtert die Gruppen eines `Map` mit Aggregaten |
| `Map(projection)` | was jede Zeile antwortet: `"p => { name: p.name, count: count(1) }"` |
| `Sort(order)` | sortiert die Zeilen: `"p => p.name"`, `"p => [p.region, desc(p.name)]"` |
| `Page(page, records)` | eine Seite der Zeilen, ab 1 |

| Aktion | Antwortet |
| --- | --- |
| `ListAsync(data)` | `List<T>`: ihre Zeilen |
| `FirstAsync(data)` | `T?`: die erste Zeile, oder null |
| `ExecuteAsync(data)`, `ExecuteAsync<R>(data)` | ihr Ergebnis, wie es kommt, oder in `R` gelesen (die Form ihres `Map`) |
| `DeleteAllAsync(data)` | `long`: löscht die Zeilen ihres `Filter` |
| `UpdateAllAsync(set, data)` | `long`: setzt `set` (`"p => { name: concat(p.name, '!') }"`) in den Zeilen ihres `Filter` |
| `InsertAsync(entity)`, `BulkInsertAsync(entities)` | fügt mit den Relationen ihres `Include` ein |

`Text` ist die Abfrage von λORM, die sie ausführt; `ActionText(action)` die einer Aktion mit ihren Klauseln.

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

## Typisierte Abfragen {#typed}

`repository.Query(p => new QProduct(p))` baut eine `TypedQuery<T, M>` mit dem Metamodell der Entität: Der Compiler
prüft jede Eigenschaft und jeden Operator. Sie schreibt denselben Text von λORM wie `Query()`, und jeder Wert, auf den
sie trifft, geht als Variable (`_v1`, `_v2`…) in die Daten der Abfrage, nie in den Text
([Typisierte Abfragen](../../usage/TypedQueries.md)).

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

Sie hat die Klauseln und Aktionen von `Query()` (`Filter`, `Include`, `Having`, `Map`, `Sort`, `Page`; `ListAsync`,
`FirstAsync`, `ExecuteAsync`, `DeleteAllAsync`, `UpdateAllAsync`), mit Lambdas des Metamodells statt Texten. `Text`
ist die Abfrage von λORM, `Values` die Werte, auf die sie traf, nach den Namen ihrer Variablen, und `Data(data)` die
Daten, mit denen sie läuft: ihre Werte und die übergebenen.

### Das Metamodell {#metamodel}

`Metamodel.cs` hat eine Klasse pro Entität auf `EntityPath`: jede Eigenschaft ein Ausdruck ihres Typs, jede Relation
das Metamodell ihrer Entität.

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

| Typ der Eigenschaft | Ausdruck | Was er hat |
| --- | --- | --- |
| `integer`, `decimal` | `NumberExpr` | `> >= < <=` (`Gt`, `Ge`, `Lt`, `Le`), `Between`, `+ - * /` (`Plus`, `Minus`, `Times`, `Div`), `Sum`, `Avg`, `Max`, `Min`, `Round`, `Abs`, `Ceil`, `Floor` |
| `string` | `StringExpr` | die Vergleiche, `Like`, `StartsWith`, `Includes`, `Upper`, `Lower`, `Trim`, `Substr`, `Concat`, `Max`, `Min` |
| `date`, `dateTime` | `DateExpr` | die Vergleiche, `Year`, `Month`, `Day`, `AddDay`, `AddMonth`, `DayDiff`, `Max`, `Min` |
| `boolean` | `Condition` | selbst eine Bedingung |
| andere (json, vector, point…) | `ValueExpr` | was jeder Ausdruck hat |
| eine Relation zu einem | das Metamodell ihrer Entität | ihre Eigenschaften: `p.Category.Name` |
| eine Relation zu vielen | `ListPath<E>` | in einem `Include` eigene Klauseln: `Filter`, `Map`, `Sort`, `Include` |

Jeder Ausdruck hat `Eq`, `Ne` (mit `null`: `IsNull`, `IsNotNull`), `IsNull`, `IsNotNull`, `In(values)` oder
`In(Var.Of("ids"))`, `Count`, `Nvl`, `Asc`, `Desc`.

### Bedingungen, Variablen und Funktionen {#expressions}

| | |
| --- | --- |
| `a & b`, `a \| b`, `!a` | und, oder, nicht (`And`, `Or`, `Not`); `Condition.All(…)`, `Condition.Any(…)` mehrerer |
| `Var.Of("name")` | eine Variable der Daten, die der Aktion übergeben werden: `.Filter(p => p.Region.Eq(Var.Of("region"))).ListAsync(new { region = "Europe" })` |
| `Fn.Count()`, `Fn.Today()`, `Fn.Now()`, `Fn.Value(v)` | `count(1)`, heute, jetzt, ein Wert als Ausdruck |
| `Many.Of(a, b, …)` | mehrere einzubeziehende Relationen, oder mehrere Sortierungen |
| `Projection.Of(name, expr).And(name, expr)` | was ein `Map` antwortet, oder was ein `UpdateAllAsync` setzt |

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

Es gibt nur die Ausdrücke von λORM: Eine typisierte Abfrage sagt nie etwas, das λORM nicht ausführen kann.
