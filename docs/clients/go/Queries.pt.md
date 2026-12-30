# Consultas {#queries}

Uma consulta é o texto de uma expressão de λORM ([a linguagem de consultas](../../queries/Query-Language.md)); suas
variáveis chegam nos seus dados. O gateway a executa com as permissões da credencial, em todos os transportes.

## Execute {#execute}

```go
func (c *Client) Execute(ctx context.Context, query string, data any, options *QueryOptions) (any, error)
func ExecuteInto[T any](ctx context.Context, c *Client, query string, data any, options *QueryOptions) (T, error)
```

- `data` é qualquer coisa que vire um objeto JSON: um `map[string]any`, um struct com tags `json` (o modelo de
  `dgw build -l go`), um slice para um `bulkInsert`, ou `nil` (nenhum).
- `Execute` responde o resultado como JSON decodificado em `any`: uma leitura dá `[]any` de `map[string]any`, os
  números como `float64`. `ExecuteInto[T]` o decodifica em `T`: um slice de structs, um struct, um slice de um tipo
  próprio para a forma de um `map`.
- Uma escrita responde o que o λORM responde: um insert, as chaves que gerou; um update ou um delete, as linhas que
  mudou.

```go
type Product struct {
	ID    int64   `json:"id"`
	Name  string  `json:"name"`
	Price float64 `json:"price"`
}

// uma leitura no modelo
products, err := gateway.ExecuteInto[[]Product](ctx, gw,
	"Products.filter(p => p.price > minPrice).sort(p => desc(p.price)).page(1, 10)",
	map[string]any{"minPrice": 50}, nil)

// um map responde sua própria forma
type byCategory struct {
	Category string  `json:"category"`
	Total    float64 `json:"total"`
}
totals, err := gateway.ExecuteInto[[]byCategory](ctx, gw,
	"Products.map(p => ({ category: p.category.name, total: sum(p.price) }))", nil, nil)

// um insert: as chaves que gerou
result, err := gw.Execute(ctx, "Categories.insert()", map[string]any{"name": "Drinks"}, nil)
// um update: as linhas que mudou
changed, err := gw.Execute(ctx, "Products.updateAll(p => ({ price: p.price * 1.1 })).filter(p => p.categoryId == id)",
	map[string]any{"id": 1}, nil)
```

Um resultado que não se decodifica em `T` é um erro com o código `internal`. Toda a linguagem:
[Select](../../queries/Select.md), [Insert](../../queries/Insert.md), [Update](../../queries/Update.md),
[Delete](../../queries/Delete.md), [Include](../../queries/Include.md), [Grouping](../../queries/Grouping.md).

## Como as linhas chegam {#rows}

Desde a 0.14.0, com um gateway ≥ 9.50.0 e por `http(s)://`, as linhas chegam em binário (`application/vnd.lambdaorm.rows`) e vão
direto para o tipo do programa: `ExecuteInto`, as consultas nomeadas, as transações e `Stream`. Não há nada a mudar: os valores são os mesmos que com JSON, e com um
gateway anterior, por WebSocket e por MCP é JSON.

São decodificadas enquanto chegam, então a resposta inteira não fica em memória. As tags de `encoding/json` e um `UnmarshalJSON`
próprio são respeitados.

## As opções de uma consulta {#options}

`*gateway.QueryOptions` (`nil`: os padrões):

| Campo | |
| --- | --- |
| `Stage` | o stage; vazio, o da conexão (`WithStage`, `?stage=`), senão o padrão do papel |
| `View` | a `view.role` com que o usuário trabalha; vazio, a primeira que a credencial pode usar |
| `Context` | `map[string]any`: as chaves do contexto que o schema deixa o cliente escolher ([Segurança](../../data-gateway/Security.md#context)) |
| `IncludeNull` | uma leitura mantém as propriedades cujo valor é `null` (omitidas por padrão) |
| `IncludeEmpty` | uma leitura mantém as propriedades cujo valor é `""` ou `[]` (um include sem linhas) |
| `MaxRows` | uma consulta entre fontes: as linhas que pode trazer para ordenar ou agrupar em memória |
| `ChunkSize` | as linhas de cada sentença de um bulk insert ([BulkInsert](../../queries/BulkInsert.md)) |
| `TryAllCan` | passado ao λORM como sua opção `tryAllCan` |
| `BatchSize` | só para [`Stream`](Streams.md): as linhas de cada lote (1 a 10 000) |

```go
rows, err := gw.Execute(ctx, "Customers.include(p => p.orders)", nil,
	&gateway.QueryOptions{Stage: "default", IncludeNull: true, IncludeEmpty: true})
```

## O que uma consulta faz, sem executá-la {#metadata}

| Método | Responde |
| --- | --- |
| `Plan(ctx, query, *QueryOptions) (Object, error)` | as sentenças que executaria, em que fonte e dialeto |
| `Metadata(ctx, query) (Object, error)` | o que lê e devolve |
| `Model(ctx, query) ([]Object, error)` | as propriedades que devolve, com seus tipos |
| `Parameters(ctx, query) ([]Object, error)` | as variáveis de que precisa, com seus tipos |
| `Constraints(ctx, query) (Object, error)` | as restrições que uma escrita verifica |

`gateway.Object` é `map[string]any`.

```go
plan, err := gw.Plan(ctx, "Orders.filter(p => p.customerId == id).include(p => p.details)", nil)
params, err := gw.Parameters(ctx, "Products.filter(p => p.price > minPrice)")   // cada um: nome e tipo
```

Mais sobre o que respondem: [Metadados](../../queries/Metadata.md).

## Consultas nomeadas {#named}

As consultas dos projetos da aplicação (`[<namespace>.]<query>`, [projetos](../../data-gateway/Admin.md#projects))
rodam pelo seu nome, com seus parâmetros; o cliente nunca vê seu texto.

```go
func (c *Client) Queries(ctx context.Context) ([]NamedQuery, error)
func (c *Client) Query(ctx context.Context, name string, data any, options *QueryOptions) (any, error)
func QueryInto[T any](ctx context.Context, c *Client, name string, data any, options *QueryOptions) (T, error)
```

`NamedQuery` tem `Name`, `Description`, `Parameters`, `Model` e `Writes` (se escreve): só as consultas que a credencial
pode usar.

```go
queries, err := gw.Queries(ctx)
for _, q := range queries {
	fmt.Println(q.Name, q.Writes)
}
top, err := gateway.QueryInto[[]Product](ctx, gw, "Shop.topProducts", map[string]any{"limit": 5}, nil)
```

No MCP cada consulta nomeada é a ferramenta `query_[<namespace>__]<query>`, seus parâmetros como seus argumentos;
`Query` a chama por você. `Query` executa só os elementos de `type: query`
([REST](../../data-gateway/Rest.md#named-queries)).

## Scripts {#scripts}

Um script de λORM roda no gateway, **em uma transação**: tudo é escrito, ou nada. O gateway precisa de
`scripts: { enabled: true }`. Seu valor é o da sua última sentença.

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

`ScriptOptions` embute `QueryOptions` e acrescenta `Timeout` (ms) e `MaxIterations`. O gateway ignora esses
dois: seus limites são os da sua configuração (`scripts: { maxLength, timeoutMs, maxIterations }`). Num script,
`orm.execute(query, data)` e `orm.executeQuery(name, data, options)` (uma consulta nomeada, ou um script de um projeto
depois que seus testes passam). Um `throw { status: 422, message: "…" }` o faz falhar com esse status, e o desfaz. A
linguagem dos scripts e seus limites: [Script](../../usage/Script.md).

## O schema {#schema}

`gw.Schema` é o schema como o gateway o carregou, filtrado pela view da credencial. Um nome que não existe falha com o
código `not_found`.

| Método | Responde |
| --- | --- |
| `Get(ctx)` | o schema inteiro (`Object`) |
| `Version(ctx)` | sua versão (`VersionInfo{Version}`) |
| `Domain(ctx)` | o domínio: suas entidades e enums |
| `Entities(ctx)`, `Entity(ctx, name)` | as entidades, uma entidade |
| `Enums(ctx)`, `Enum(ctx, name)` | os enums, um enum |
| `Sources(ctx)`, `Source(ctx, name)` | as fontes (`Source{Name, Dialect}`) |
| `Mappings(ctx)`, `Mapping(ctx, name)`, `EntityMapping(ctx, mapping, entity)` | os mappings, um, uma entidade de um |
| `Stages(ctx)`, `Stage(ctx, name)` | os stages, um stage |
| `Views(ctx)` | as views que a credencial pode usar (`[]string`) |
| `Search(ctx, text)` | as entidades, propriedades e relações cujo nome contém o texto, uma linha compacta cada (`DomainSearch{Matches, More, Hint, DidYouMean}`: `More` além de 40) |
| `Describe(ctx, entities)` | algumas entidades, duas linhas cada; os nomes que não existem à parte, com os mais próximos (`DescribedEntities{Entities, NotFound}`) |
| `Typings(ctx)` | as declarações TypeScript do domínio, como texto |

`Search` e `Describe` são para um schema grande: o mesmo texto compacto que um agente de IA lê pelo MCP.

```go
found, err := gw.Schema.Search(ctx, "price")
described, err := gw.Schema.Describe(ctx, []string{"Products", "Prodcts"})
// described.NotFound: [{Name: Prodcts, DidYouMean: [Products]}]
```

## Os dados de um stage {#stage}

`gw.Stage` exporta e importa os dados de um stage (o `SchemaData` do λORM):

```go
exists, err := gw.Stage.Exists(ctx, "default")
data, err := gw.Stage.Export(ctx, "default")        // Object
err = gw.Stage.Import(ctx, "test", data)            // como Export o dá
```

## O gateway {#gateway}

| Método | Responde | Transportes |
| --- | --- | --- |
| `General.Ping(ctx)` | `Pong{Message: "pong", Time}`: o gateway responde, sem verificar o schema | todos (no MCP, seu próprio `ping`, sem `Time`) |
| `General.Health(ctx)` | `Health{Message, Time, Uptime}` | todos |
| `General.Version(ctx)` | `VersionInfo{Version}` do gateway | todos |
| `General.Schemas(ctx)` | `[]SchemaState{Path, Status, Since, Restarts, Error}`, numa conexão à raiz do gateway | REST, WebSocket |
| `Whoami(ctx)` | `*Whoami{Name, Permissions, Schema, Scripts}`: a credencial e o que pode fazer | REST; WebSocket e MCP com um gateway ≥ 9.6 |

```go
root, err := gateway.Connect(ctx, "http://localhost:8080")   // sem schema
states, err := root.General.Schemas(ctx)

me, err := gw.Whoami(ctx)
fmt.Println(me.Name, me.Permissions, me.Scripts)
```

## Ainda não disponíveis {#not-yet}

Duas operações do cliente ainda não estão disponíveis no gateway: ele responde 501.

- `ExecuteQueued(ctx, query, topic, data, chunk, options)` enfileira uma consulta para o gateway executar em segundo
  plano (por WebSocket, as notificações `queue.completed` e `queue.failed` avisam quando termina:
  [Streams](Streams.md#on)).
- `Approval(ctx, id)` e `IsApprovalPending(result)`: uma escrita que espera uma pessoa aprová-la responde na hora um
  `ApprovalPending{Approval, Status, ExpiresAt, Message}`; `Approval` diz seu estado (`pending`, `approved`, `done` com
  seu `Result`, `failed`, `rejected` com seu `Reason`, `expired`) ([aprovações](../../data-gateway/Security.md#approvals)).

```go
result, err := gw.Execute(ctx, "Products.deleteAll()", nil, nil)
if pending, ok := gateway.IsApprovalPending(result); ok {
	state, err := gw.Approval(ctx, pending.Approval)
	// …
}
```
