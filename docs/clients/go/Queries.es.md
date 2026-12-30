# Consultas {#queries}

Una consulta es el texto de una expresión de λORM ([el lenguaje de consultas](../../queries/Query-Language.md)); sus
variables llegan en sus datos. El gateway la ejecuta con los permisos de la credencial, en todos los transportes.

## Execute {#execute}

```go
func (c *Client) Execute(ctx context.Context, query string, data any, options *QueryOptions) (any, error)
func ExecuteInto[T any](ctx context.Context, c *Client, query string, data any, options *QueryOptions) (T, error)
```

- `data` es cualquier cosa que se convierta en un objeto JSON: un `map[string]any`, un struct con tags `json` (el
  modelo de `dgw build -l go`), un slice para un `bulkInsert`, o `nil` (ninguno).
- `Execute` responde el resultado como JSON decodificado en `any`: una lectura da `[]any` de `map[string]any`, los
  números como `float64`. `ExecuteInto[T]` lo decodifica en `T`: un slice de structs, un struct, un slice de un tipo
  propio para la forma de un `map`.
- Una escritura responde lo que responde λORM: un insert, las claves que generó; un update o un delete, las filas que
  cambió.

```go
type Product struct {
	ID    int64   `json:"id"`
	Name  string  `json:"name"`
	Price float64 `json:"price"`
}

// una lectura en el modelo
products, err := gateway.ExecuteInto[[]Product](ctx, gw,
	"Products.filter(p => p.price > minPrice).sort(p => desc(p.price)).page(1, 10)",
	map[string]any{"minPrice": 50}, nil)

// un map responde su propia forma
type byCategory struct {
	Category string  `json:"category"`
	Total    float64 `json:"total"`
}
totals, err := gateway.ExecuteInto[[]byCategory](ctx, gw,
	"Products.map(p => ({ category: p.category.name, total: sum(p.price) }))", nil, nil)

// un insert: las claves que generó
result, err := gw.Execute(ctx, "Categories.insert()", map[string]any{"name": "Drinks"}, nil)
// un update: las filas que cambió
changed, err := gw.Execute(ctx, "Products.updateAll(p => ({ price: p.price * 1.1 })).filter(p => p.categoryId == id)",
	map[string]any{"id": 1}, nil)
```

Un resultado que no se decodifica en `T` es un error con el código `internal`. Todo el lenguaje:
[Select](../../queries/Select.md), [Insert](../../queries/Insert.md), [Update](../../queries/Update.md),
[Delete](../../queries/Delete.md), [Include](../../queries/Include.md), [Grouping](../../queries/Grouping.md).

## Cómo llegan las filas {#rows}

Desde la 0.14.0, con un gateway ≥ 9.50.0 y por `http(s)://`, las filas llegan en binario (`application/vnd.lambdaorm.rows`) y pasan
directo al tipo del programa: `ExecuteInto`, las consultas con nombre, las transacciones y `Stream`. No hay nada que cambiar: los valores son los mismos que con JSON, y con un
gateway anterior, por WebSocket y por MCP es JSON.

Se decodifican mientras llegan, así que la respuesta entera no está en memoria. Se respetan los tags de `encoding/json` y un
`UnmarshalJSON` propio.

## Las opciones de una consulta {#options}

`*gateway.QueryOptions` (`nil`: los valores predeterminados):

| Campo | |
| --- | --- |
| `Stage` | el stage; vacío, el de la conexión (`WithStage`, `?stage=`), si no el predeterminado del rol |
| `View` | la `view.role` con la que trabaja el usuario; vacío, la primera que la credencial puede usar |
| `Context` | `map[string]any`: las claves del contexto que el esquema deja elegir al cliente ([Seguridad](../../data-gateway/Security.md#context)) |
| `IncludeNull` | una lectura conserva las propiedades cuyo valor es `null` (por defecto se omiten) |
| `IncludeEmpty` | una lectura conserva las propiedades cuyo valor es `""` o `[]` (un include sin filas) |
| `MaxRows` | una consulta entre fuentes: las filas que puede traer para ordenar o agrupar en memoria |
| `ChunkSize` | las filas de cada sentencia de un bulk insert ([BulkInsert](../../queries/BulkInsert.md)) |
| `TryAllCan` | se pasa a λORM como su opción `tryAllCan` |
| `BatchSize` | solo para [`Stream`](Streams.md): las filas de cada lote (1 a 10 000) |

```go
rows, err := gw.Execute(ctx, "Customers.include(p => p.orders)", nil,
	&gateway.QueryOptions{Stage: "default", IncludeNull: true, IncludeEmpty: true})
```

## Lo que hace una consulta, sin ejecutarla {#metadata}

| Método | Responde |
| --- | --- |
| `Plan(ctx, query, *QueryOptions) (Object, error)` | las sentencias que ejecutaría, en qué fuente y dialecto |
| `Metadata(ctx, query) (Object, error)` | lo que lee y devuelve |
| `Model(ctx, query) ([]Object, error)` | las propiedades que devuelve, con sus tipos |
| `Parameters(ctx, query) ([]Object, error)` | las variables que necesita, con sus tipos |
| `Constraints(ctx, query) (Object, error)` | las restricciones que comprueba una escritura |

`gateway.Object` es `map[string]any`.

```go
plan, err := gw.Plan(ctx, "Orders.filter(p => p.customerId == id).include(p => p.details)", nil)
params, err := gw.Parameters(ctx, "Products.filter(p => p.price > minPrice)")   // cada uno: nombre y tipo
```

Más sobre lo que responden: [Metadatos](../../queries/Metadata.md).

## Consultas con nombre {#named}

Las consultas de los proyectos de la aplicación (`[<namespace>.]<query>`, [proyectos](../../data-gateway/Admin.md#projects))
se ejecutan por su nombre, con sus parámetros; el cliente nunca ve su texto.

```go
func (c *Client) Queries(ctx context.Context) ([]NamedQuery, error)
func (c *Client) Query(ctx context.Context, name string, data any, options *QueryOptions) (any, error)
func QueryInto[T any](ctx context.Context, c *Client, name string, data any, options *QueryOptions) (T, error)
```

`NamedQuery` tiene `Name`, `Description`, `Parameters`, `Model` y `Writes` (si escribe): solo las consultas que la
credencial puede usar.

```go
queries, err := gw.Queries(ctx)
for _, q := range queries {
	fmt.Println(q.Name, q.Writes)
}
top, err := gateway.QueryInto[[]Product](ctx, gw, "Shop.topProducts", map[string]any{"limit": 5}, nil)
```

En MCP cada consulta con nombre es la herramienta `query_[<namespace>__]<query>`, sus parámetros como sus argumentos;
`Query` la llama por usted. `Query` ejecuta solo los elementos de `type: query`
([REST](../../data-gateway/Rest.md#named-queries)).

## Scripts {#scripts}

Un script de λORM se ejecuta en el gateway, **en una transacción**: se escribe todo, o nada. El gateway necesita
`scripts: { enabled: true }`. Su valor es el de su última sentencia.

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

`ScriptOptions` incluye `QueryOptions` y añade `Timeout` (ms) y `MaxIterations`. El gateway ignora esos dos:
sus límites son los de su configuración (`scripts: { maxLength, timeoutMs, maxIterations }`). En un script,
`orm.execute(query, data)` y `orm.executeQuery(name, data, options)` (una consulta con nombre, o un script de un
proyecto cuando pasan sus pruebas). Un `throw { status: 422, message: "…" }` lo hace fallar con ese status, y lo
revierte. El lenguaje de los scripts y sus límites: [Script](../../usage/Script.md).

## El esquema {#schema}

`gw.Schema` es el esquema tal como lo cargó el gateway, filtrado por la vista de la credencial. Un nombre que no existe
falla con el código `not_found`.

| Método | Responde |
| --- | --- |
| `Get(ctx)` | el esquema entero (`Object`) |
| `Version(ctx)` | su versión (`VersionInfo{Version}`) |
| `Domain(ctx)` | el dominio: sus entidades y enums |
| `Entities(ctx)`, `Entity(ctx, name)` | las entidades, una entidad |
| `Enums(ctx)`, `Enum(ctx, name)` | los enums, un enum |
| `Sources(ctx)`, `Source(ctx, name)` | las fuentes (`Source{Name, Dialect}`) |
| `Mappings(ctx)`, `Mapping(ctx, name)`, `EntityMapping(ctx, mapping, entity)` | los mappings, uno, una entidad de uno |
| `Stages(ctx)`, `Stage(ctx, name)` | los stages, un stage |
| `Views(ctx)` | las vistas que la credencial puede usar (`[]string`) |
| `Search(ctx, text)` | las entidades, propiedades y relaciones cuyo nombre contiene el texto, una línea compacta cada una (`DomainSearch{Matches, More, Hint, DidYouMean}`: `More` más allá de 40) |
| `Describe(ctx, entities)` | algunas entidades, dos líneas cada una; los nombres que no existen aparte, con los más parecidos (`DescribedEntities{Entities, NotFound}`) |
| `Typings(ctx)` | las declaraciones TypeScript del dominio, como texto |

`Search` y `Describe` son para un esquema grande: el mismo texto compacto que lee un agente de IA por MCP.

```go
found, err := gw.Schema.Search(ctx, "price")
described, err := gw.Schema.Describe(ctx, []string{"Products", "Prodcts"})
// described.NotFound: [{Name: Prodcts, DidYouMean: [Products]}]
```

## Los datos de un stage {#stage}

`gw.Stage` exporta e importa los datos de un stage (el `SchemaData` de λORM):

```go
exists, err := gw.Stage.Exists(ctx, "default")
data, err := gw.Stage.Export(ctx, "default")        // Object
err = gw.Stage.Import(ctx, "test", data)            // tal como lo da Export
```

## El gateway {#gateway}

| Método | Responde | Transportes |
| --- | --- | --- |
| `General.Ping(ctx)` | `Pong{Message: "pong", Time}`: el gateway responde, sin comprobar el esquema | todos (en MCP, su propio `ping`, sin `Time`) |
| `General.Health(ctx)` | `Health{Message, Time, Uptime}` | todos |
| `General.Version(ctx)` | `VersionInfo{Version}` del gateway | todos |
| `General.Schemas(ctx)` | `[]SchemaState{Path, Status, Since, Restarts, Error}`, en una conexión a la raíz del gateway | REST, WebSocket |
| `Whoami(ctx)` | `*Whoami{Name, Permissions, Schema, Scripts}`: la credencial y lo que puede hacer | REST; WebSocket y MCP con un gateway ≥ 9.6 |

```go
root, err := gateway.Connect(ctx, "http://localhost:8080")   // sin esquema
states, err := root.General.Schemas(ctx)

me, err := gw.Whoami(ctx)
fmt.Println(me.Name, me.Permissions, me.Scripts)
```

## Todavía no disponibles {#not-yet}

Dos operaciones del cliente todavía no están disponibles en el gateway: responde 501.

- `ExecuteQueued(ctx, query, topic, data, chunk, options)` encola una consulta para que el gateway la ejecute en
  segundo plano (por WebSocket, las notificaciones `queue.completed` y `queue.failed` avisan cuando termina:
  [Streams](Streams.md#on)).
- `Approval(ctx, id)` e `IsApprovalPending(result)`: una escritura que espera que una persona la apruebe responde en el
  acto un `ApprovalPending{Approval, Status, ExpiresAt, Message}`; `Approval` dice su estado (`pending`, `approved`,
  `done` con su `Result`, `failed`, `rejected` con su `Reason`, `expired`)
  ([aprobaciones](../../data-gateway/Security.md#approvals)).

```go
result, err := gw.Execute(ctx, "Products.deleteAll()", nil, nil)
if pending, ok := gateway.IsApprovalPending(result); ok {
	state, err := gw.Approval(ctx, pending.Approval)
	// …
}
```
