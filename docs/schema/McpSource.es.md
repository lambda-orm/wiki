# Un servidor MCP como fuente {#mcp-source}

El dialecto **`Mcp`** hace de las tools de un servidor [MCP](https://modelcontextprotocol.io) las operaciones de las
entidades del dominio: una tool lista las filas, otra da una por su clave, otras escriben. Úsalo para un producto que
tiene un servidor MCP y ninguna API ni base de datos a mano: sus datos se consultan y se relacionan con las mismas
expresiones que tus tablas.

Funciona como [una API REST](HttpSource.md): lo que la tool no puede filtrar, ordenar o agrupar se hace en memoria.
Necesita data-gateway ≥ 9.38.0.

!!! note "Nota"
    Esta es una fuente **de la que** lee λORM. El MCP que el gateway **sirve** a los agentes de IA es otra cosa:
    [MCP](../data-gateway/Mcp.md).

```yaml
infrastructure:
  mappings:
    - name: gitea
      entities:
        - name: Repos
          mapping: repo_read                        # the tool that lists its rows
          mcp:
            list: "repo_read?method=list_my_repos"  # with a fixed argument
            params: [page, perPage]                 # the arguments of the list that are not a field
          properties:
            - { name: fullName, mapping: full_name }
            - { name: perPage, mapping: per_page }
        - name: Issues
          mapping: list_issues
          mcp:
            get: "issue_read?method=get&number={id}"   # the tool of one, with its key
            filters: [state]                           # the fields the tool filters by
            insert: none                               # it has none: an insert is an error
  sources:
    - name: gitea
      dialect: Mcp
      mapping: gitea
      connection: { url: https://gitea.example.com/mcp, headers: { Authorization: 'Bearer ${GITEA_TOKEN}' } }
```

16 [productos conocidos](KnownSchemas.md#kinds) vienen con este mapping hecho (`gitea_mcp`, `grafana_mcp`,
`netbox_mcp`…).

## Las tools de una entidad {#tools}

El `mapping` de la entidad es la tool que lista sus filas. La clave `mcp` del mapping de la entidad dice el resto:

| Clave | Descripción |
| --- | --- |
| `list` | la tool de la lista, cuando necesita argumentos fijos: `tool?argument=value` |
| `get` | la tool de una fila, con su clave: `issue_read?method=get&number={id}`. Sin ella, la fila se busca en la lista |
| `insert`, `update`, `delete` | las tools que escriben. Lo que no se declara no existe: escribir es un error |
| `items` | dónde están las filas en la respuesta, cuando están dentro de un objeto (`data.items`) |
| `filters` | las propiedades por las que filtra la tool, como argumentos; el resto del filtro se ejecuta en memoria |
| `params` | las propiedades que son argumentos de la lista y no campos de la respuesta (`page`, `perPage`): se dan en el filtro, por igualdad, unidas con `&&` |
| `none` (como valor de `list`, `get`, `insert`, `update` o `delete`) | el servidor no la tiene |

## La conexión {#connection}

Por HTTP (Streamable HTTP):

| Clave | Descripción |
| --- | --- |
| `url` | la dirección del servidor |
| `headers` | sus headers, con el token en una [variable](SchemaDefinition-EnvironmentVariables.md) |
| `auth` | OAuth2 client credentials, como [una API](HttpSource.md#authentication) |
| `forward` | headers tomados del [contexto](Context.md) de quien ejecuta la consulta, como [una API](HttpSource.md#authentication) |
| `timeout` | ms de espera de una tool |

Como un programa (stdio), que el gateway arranca en su propio contenedor:

```yaml
connection: { command: gitea-mcp, args: [-t, stdio], env: { GITEA_ACCESS_TOKEN: '${GITEA_TOKEN}' } }
```

Quien edita un esquema podría ejecutar así cualquier programa de la máquina, por eso está desactivado: el gateway
necesita `LAMBDAORM_MCP_STDIO=true` en su entorno, y el programa en su imagen. `forward` necesita una `url`.

## Lo que no puede hacer {#limits}

- No hay rollback: dentro de una transacción sus escrituras esperan al commit, como [las de una
  API](HttpSource.md#transactions).
- `push`, `pull`, `drop` y `fetch` no tienen nada que comparar: no tiene tablas.
- Una lista que viene en páginas da una página: un `count` o un `sum` es de esa página.
