# Repositórios e consultas tipadas {#repositories}

Um repositório é a entidade de um schema como uma classe do programa: suas linhas lidas no modelo, suas escritas por
métodos, suas consultas montadas por cláusulas. Cada método é uma consulta de λORM que o gateway executa com as
permissões da credencial ([Repositório](../../usage/Repository.md)).

## O código de um schema: dgw build {#build}

[`dgw build -l csharp`](../cli/index.md) pede ao gateway o código do domínio do schema (gateway ≥ 9.3) e o escreve
numa pasta:

```sh
dgw build -l csharp --out Countries/Domain
```

```text
CountryRepository.cs  Metamodel.cs  Model.cs  StateRepository.cs
```

| Arquivo | O que tem |
| --- | --- |
| `Model.cs` | uma classe por entidade, com suas propriedades e suas relações (`Country`, `State`), no namespace de `paths.domain` do schema |
| `<Entity>Repository.cs` | um repositório por entidade, um `Repository<T>` do cliente: `new CountryRepository(client)` |
| `Metamodel.cs` | o metamodelo de cada entidade para as [consultas tipadas](#typed) (`QCountry`, `QState`; gateway ≥ 9.6) |

| Flag | |
| --- | --- |
| `--out <pasta>` | a pasta desta máquina para onde vão os arquivos |
| `--namespace <ns>` | o namespace do código (por padrão o de `paths.domain`) |
| `-m`, `-r` | só o modelo, ou só os repositórios (os dois quando nenhum é dado) |
| `--view <view.role>` | o domínio que esse papel vê |
| `--all-roles` | cada papel de `--view` na sua pasta |
| `--write` | também o escreve no workspace do schema |

O modelo e o metamodelo são reescritos a cada build: rode-o de novo quando o schema muda. Um repositório é seu uma vez
escrito: adicione a ele seus próprios métodos. O mesmo a partir de um programa: [`AdminClient.BuildAsync`](Admin.md#build).

## Repository&lt;T&gt; {#repository}

```csharp
public class Repository<T>(GatewayClient client, string name, RepositoryOptions? options = null)
```

`T` é a classe da entidade, `name` seu nome no domínio (`"Countries"`). Um repositório gerado é um destes com sua
entidade fixada; um `Repository<T>` também pode ser criado diretamente. `RepositoryOptions` diz onde rodam suas
consultas: `Stage` e `View` (null: os da conexão).

```csharp
var countries = new CountryRepository(client);
var inTest = new Repository<Country>(client, "Countries", new RepositoryOptions { Stage = "test" });
```

| Método | Responde |
| --- | --- |
| `InsertAsync(entity, include)` | insere uma entidade, com as relações de `include` se dado: o que λORM responde (suas chaves) |
| `BulkInsertAsync(entities, include)` | insere várias |
| `UpdateAsync(entity, include)` | `long`: atualiza uma entidade pela chave, as linhas |
| `MergeAsync(entity, include)` | `long`: atualiza ou insere |
| `UpsertAsync(entity, include)` | `long`: insere ou atualiza |
| `DeleteAsync(entity, include)` | `long`: apaga uma entidade pela chave |
| `BulkDeleteAsync(entities, include)`, `BulkMergeAsync(entities, include)` | apaga, ou mescla, várias; `BulkDeleteAsync` responde o número de linhas apagadas (`long`; gateway ≥ 9.38.7) |
| `ListAsync(data)` | `List<T>`: todas as entidades |
| `ExecuteAsync(query, data)` | executa uma consulta dada depois do nome da entidade: `.filter(p => p.id == id)` |
| `Query()` | uma [consulta por suas cláusulas](#query) |
| `Query(p => new QCountry(p))` | uma [consulta tipada](#typed) |

`include` é o texto de um include de λORM: `"p => p.states"`, `"p => [p.states, p.region]"`.

```csharp
var country = new Country { Name = "Argentina", Iso3 = "ARG",
    States = [new State { Id = 1, Name = "Bs As" }, new State { Id = 2, Name = "Cordoba" }] };
await countries.InsertAsync(country, "p => p.states");

country.Name = "Argentina!";
await countries.UpdateAsync(country);
await countries.DeleteAsync(country, "p => p.states");
```

## Uma consulta por suas cláusulas {#query}

`repository.Query()` monta uma `Query<T>`, uma consulta da entidade por suas cláusulas como textos de λORM, na ordem
de λORM: filter, include, having, map, sort, page.

| Cláusula | |
| --- | --- |
| `Filter(predicate)` | mantém as linhas de um predicado: `"p => p.region == region"` |
| `Include(relations)` | traz relações: `"p => p.states"`, `"p => [p.states, p.region]"` |
| `Having(predicate)` | filtra os grupos de um `Map` com agregados |
| `Map(projection)` | o que cada linha responde: `"p => { name: p.name, count: count(1) }"` |
| `Sort(order)` | ordena as linhas: `"p => p.name"`, `"p => [p.region, desc(p.name)]"` |
| `Page(page, records)` | uma página das linhas, a partir de 1 |

| Ação | Responde |
| --- | --- |
| `ListAsync(data)` | `List<T>`: suas linhas |
| `FirstAsync(data)` | `T?`: a primeira linha, ou null |
| `ExecuteAsync(data)`, `ExecuteAsync<R>(data)` | seu resultado como vem, ou lido em `R` (a forma do seu `Map`) |
| `DeleteAllAsync(data)` | `long`: apaga as linhas do seu `Filter` |
| `UpdateAllAsync(set, data)` | `long`: põe `set` (`"p => { name: concat(p.name, '!') }"`) nas linhas do seu `Filter` |
| `InsertAsync(entity)`, `BulkInsertAsync(entities)` | insere com as relações do seu `Include` |

`Text` é a consulta de λORM que executa; `ActionText(action)` a de uma ação com suas cláusulas.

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

`repository.Query(p => new QProduct(p))` monta uma `TypedQuery<T, M>` com o metamodelo da entidade: o compilador
verifica cada propriedade e cada operador. Ela escreve o mesmo texto de λORM que `Query()`, e todo valor que encontra
vai para os dados da consulta como uma variável (`_v1`, `_v2`…), nunca para o texto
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

Tem as cláusulas e as ações de `Query()` (`Filter`, `Include`, `Having`, `Map`, `Sort`, `Page`; `ListAsync`,
`FirstAsync`, `ExecuteAsync`, `DeleteAllAsync`, `UpdateAllAsync`), com lambdas do metamodelo em vez de textos. `Text`
é a consulta de λORM, `Values` os valores que encontrou pelos nomes das suas variáveis, e `Data(data)` os dados com que
roda: seus valores e os dados.

### O metamodelo {#metamodel}

`Metamodel.cs` tem uma classe por entidade sobre `EntityPath`: cada propriedade uma expressão do seu tipo, cada
relação o metamodelo da sua entidade.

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

| Tipo da propriedade | Expressão | O que tem |
| --- | --- | --- |
| `integer`, `decimal` | `NumberExpr` | `> >= < <=` (`Gt`, `Ge`, `Lt`, `Le`), `Between`, `+ - * /` (`Plus`, `Minus`, `Times`, `Div`), `Sum`, `Avg`, `Max`, `Min`, `Round`, `Abs`, `Ceil`, `Floor` |
| `string` | `StringExpr` | as comparações, `Like`, `StartsWith`, `Includes`, `Upper`, `Lower`, `Trim`, `Substr`, `Concat`, `Max`, `Min` |
| `date`, `dateTime` | `DateExpr` | as comparações, `Year`, `Month`, `Day`, `AddDay`, `AddMonth`, `DayDiff`, `Max`, `Min` |
| `boolean` | `Condition` | uma condição em si |
| outros (json, vector, point…) | `ValueExpr` | o que toda expressão tem |
| uma relação a um | o metamodelo da sua entidade | suas propriedades: `p.Category.Name` |
| uma relação a muitos | `ListPath<E>` | num `Include`, suas próprias cláusulas: `Filter`, `Map`, `Sort`, `Include` |

Toda expressão tem `Eq`, `Ne` (com `null`: `IsNull`, `IsNotNull`), `IsNull`, `IsNotNull`, `In(values)` ou
`In(Var.Of("ids"))`, `Count`, `Nvl`, `Asc`, `Desc`.

### Condições, variáveis e funções {#expressions}

| | |
| --- | --- |
| `a & b`, `a \| b`, `!a` | e, ou, não (`And`, `Or`, `Not`); `Condition.All(…)`, `Condition.Any(…)` de várias |
| `Var.Of("name")` | uma variável dos dados dados à ação: `.Filter(p => p.Region.Eq(Var.Of("region"))).ListAsync(new { region = "Europe" })` |
| `Fn.Count()`, `Fn.Today()`, `Fn.Now()`, `Fn.Value(v)` | `count(1)`, hoje, agora, um valor como expressão |
| `Many.Of(a, b, …)` | várias relações a incluir, ou várias ordens |
| `Projection.Of(name, expr).And(name, expr)` | o que um `Map` responde, ou o que um `UpdateAllAsync` põe |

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

Só existem as expressões de λORM: uma consulta tipada nunca diz algo que λORM não possa executar.
