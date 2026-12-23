# Um servidor MCP como fonte {#mcp-source}

O dialeto **`Mcp`** torna as ferramentas de um servidor [MCP](https://modelcontextprotocol.io) as operações das entidades
do domínio: uma ferramenta lista as linhas, outra dá uma pela sua chave, outras escrevem. Use-o para um produto que tem um
servidor MCP e nenhuma API nem banco de dados à mão: os seus dados são consultados e relacionados com as mesmas
expressões que as suas tabelas.

Funciona como [uma API REST](HttpSource.md): o que a ferramenta não consegue filtrar, ordenar ou agrupar é feito em
memória. Precisa de data-gateway ≥ 9.38.0.

!!! note "Nota"
    Esta é uma fonte **da qual** o λORM lê. O MCP que o gateway **serve** aos agentes de IA é outra coisa:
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

16 [produtos conhecidos](KnownSchemas.md#kinds) já vêm com este mapeamento feito (`gitea_mcp`, `grafana_mcp`,
`netbox_mcp`…).

## As ferramentas de uma entidade {#tools}

O `mapping` da entidade é a ferramenta que lista as suas linhas. A chave `mcp` do mapeamento da entidade diz o resto:

| Chave | Descrição |
| --- | --- |
| `list` | a ferramenta da lista, quando precisa de argumentos fixos: `tool?argument=value` |
| `get` | a ferramenta de uma linha, com a sua chave: `issue_read?method=get&number={id}`. Sem ela, a linha é procurada na lista |
| `insert`, `update`, `delete` | as ferramentas que escrevem. O que não é declarado não existe: escrever é um erro |
| `items` | onde estão as linhas na resposta, quando ficam dentro de um objeto (`data.items`) |
| `filters` | as propriedades pelas quais a ferramenta filtra, como argumentos; o resto do filtro é executado em memória |
| `params` | as propriedades que são argumentos da lista e não campos da resposta (`page`, `perPage`): são dadas no filtro, por igualdade, unidas com `&&` |
| `none` (como valor de `list`, `get`, `insert`, `update` ou `delete`) | o servidor não a tem |

## A conexão {#connection}

Por HTTP (Streamable HTTP):

| Chave | Descrição |
| --- | --- |
| `url` | o endereço do servidor |
| `headers` | os seus cabeçalhos, com o token em uma [variável](SchemaDefinition-EnvironmentVariables.md) |
| `auth` | client credentials de OAuth2, como [uma API](HttpSource.md#authentication) |
| `forward` | cabeçalhos tirados do [contexto](Context.md) de quem executa a consulta, como [uma API](HttpSource.md#authentication) |
| `timeout` | ms de espera por uma ferramenta |

Como um programa (stdio), iniciado pelo gateway no seu próprio contêiner:

```yaml
connection: { command: gitea-mcp, args: [-t, stdio], env: { GITEA_ACCESS_TOKEN: '${GITEA_TOKEN}' } }
```

Quem edita um esquema poderia executar assim qualquer programa da máquina, por isso está desligado: o gateway precisa de
`LAMBDAORM_MCP_STDIO=true` no seu ambiente, e do programa na sua imagem. `forward` precisa de uma `url`.

## O que não consegue fazer {#limits}

- Não há rollback: dentro de uma transação, as suas escritas esperam o commit, como [as de uma
  API](HttpSource.md#transactions).
- `push`, `pull`, `drop` e `fetch` não têm nada para comparar: não há tabelas.
- Uma lista que vem em páginas dá uma página: um `count` ou um `sum` é dessa página.
