# Documentação para o agente

Um agente precisa de mais que as tools: como se escreve um `lambdaORM.yaml`, a linguagem de consultas, os scripts, como
trabalhar com o gateway. **O próprio gateway serve isso**, a toda credencial, como resources MCP e duas tools: os guias
escritos para um agente e as páginas em inglês desta wiki, copiadas no gateway quando ele é lançado.

- Funciona **sem internet**, e o agente lê a documentação **da versão que lhe responde**, nunca a de outra.
- Não há uma segunda documentação para agentes que possa ficar para trás: as páginas são as desta wiki.

## Os guias

Páginas curtas escritas para um agente, a porta para o resto; cada uma liga as páginas que aprofundam.

| Resource | O que diz |
| --- | --- |
| `lambdaorm://guide/expressions` | a linguagem de consultas: expressões lambda, não SQL; select, filter, include, agrupar, insert, update, delete |
| `lambdaorm://guide/work` | como trabalhar como a IDE: ler e avaliar o modelo, salvar no workbench, alterar o modelo, rodar comandos com prévia, projetos |
| `lambdaorm://guide/schema` | as seções do `lambdaORM.yaml` e qual `model_patch` altera cada uma |
| `lambdaorm://guide/scripts` | os scripts 3xpr: várias consultas e lógica em uma chamada |

As instruções que o agente recebe ao se conectar o mandam para `guide/expressions` e `guide/work`.

## As páginas da wiki

Cada página das seções *Data Gateway*, *Data Gateway IDE*, *Consultas*, *Esquema*, *Uso* e *Agentes de IA* (esta desde
data-gateway 9.24.0), em inglês,
como `lambdaorm://docs/<seção>/<página>`:

```text
lambdaorm://docs/queries/Select
lambdaorm://docs/schema/SchemaDefinition
lambdaorm://docs/schema/Views
lambdaorm://docs/data-gateway/Security
lambdaorm://docs/ai/Roles
```

`resources/list` dá cada uma com seu título e uma linha do que diz.

## Buscar e ler

| Tool | O que faz |
| --- | --- |
| `docs_search` `{ text }` | busca nos guias e nas páginas (títulos, cabeçalhos, texto) e dá as melhores, cada uma com sua URI, seu título e os trechos que coincidem |
| `docs_read` `{ uri }` | lê um guia ou uma página inteira, por sua URI (`lambdaorm://docs/queries/Include`) ou seu nome (`queries/Include`, `guide/schema`) |

As duas são para toda credencial. Muitos clientes não mostram os resources ao modelo; uma tool sempre chega, então um
agente pode contar com `docs_search` + `docs_read`.

```json
→ docs_search { "text": "include a relation with a filter" }
← { "results": [ { "uri": "lambdaorm://docs/queries/Include", "title": "Include", "description": "…", "score": 12.5,
                   "snippets": [ "…" ] }, … ], "total": 7 }
```

## O esquema como resource

| Resource | Conteúdo |
| --- | --- |
| `lambdaorm://schema/domain` | o domínio inteiro do esquema, como sua view o vê (JSON) |
| `lambdaorm://entities/{entity}` | uma entidade |

Em um esquema grande, `schema_search` e `schema_describe` leem só o necessário ([Tools](Tools.md#schema)).

No IDE (1.28.0), *Administração › AI › MCP › Resources* lista todos os resources do MCP de um esquema, como grade ou
como cartões, filtrados por suas palavras: URI, título, descrição, grupo e tipo. Um clique abre um com seu conteúdo
(Markdown ou JSON); um modelo (`lambdaorm://entities/{entity}`) pede antes seus parâmetros. É o que o agente lê, como o
agente lê.

## Dizer ao agente por onde começar

Uma linha no prompt, ou no `CLAUDE.md` do projeto, poupa-lhe adivinhar:

```markdown
Trabalhe o esquema `northwind` só pelo seu MCP. Comece com gateway_whoami e leia lambdaorm://guide/work.
As consultas são expressões lambda do λORM, não SQL (lambdaorm://guide/expressions). Antes de alterar o modelo,
rode model_review e me conte os achados.
```
