# Na sua própria aplicação {#in-your-own-application}

A IDE é construída com [`@lambdaorm/ui`](https://www.npmjs.com/package/@lambdaorm/ui), uma biblioteca de componentes
React que qualquer aplicação web pode usar contra um Data Gateway: o workspace inteiro, ou um editor de consultas, um
diagrama, o formulário de uma entidade. O gateway não responde CORS: a aplicação o chama pelo seu próprio backend, como
faz a IDE.

```sh
npm install @lambdaorm/ui react react-dom
```

```tsx
import { Workspace } from '@lambdaorm/ui'
import '@lambdaorm/ui/styles.css'

<Workspace
  baseUrl="/api/gateway"                         // your backend, which forwards to the gateway (it answers no CORS)
  headers={() => ({ 'X-Api-Key': key })}         // how to authenticate; the library keeps no credential
  locale="es"
  theme="dark"
  workspaceKey={`gateway.example.com|${user}`}   // separates what is saved
/>
```

| Componente | O que é |
| --- | --- |
| `Workspace` | o workspace inteiro: explorador, formulários de entidades, consultas e o seu [assistente](QueryWizard.md), itens salvos e diagramas |
| `QueryWorkbench` | um editor de consultas com as suas ações e o seu resultado |
| `QueryTabs` | vários workbenches em abas |
| `DomainDiagram` | um diagrama do domínio (uma entidade e as suas vizinhas, o modelo inteiro, ou entidades escolhidas) |
| `EntityView` | o formulário de uma entidade |
| `ResultViewer` | um resultado como árvore, tabela, JSON ou YAML, com cópia e exportação |
| `QueryPlanView` | o plano de uma consulta, como diagrama em swimlanes e como YAML ([Consultas](Plan.md)) |
| `TraceView` | o trace de uma execução: os seus spans como árvore com os seus tempos, ao vivo ([Consultas](Trace.md)) |
| `ExecutionHistory` | as execuções de um esquema, como a aba **histórico** as mostra ([Consultas](Queries.md#history)) |
| `FilePath` | o arquivo em que um resultado foi gravado: o seu caminho (ou o seu nome), com um botão que o copia |
| `ExpressionInput` | um editor de uma expressão do 3xpr, verificada pelo gateway |
| `SchemaEditor` | o `lambdaORM.yaml` de um esquema, verificado enquanto é escrito ([Administração](Administration.md#the-yaml)) |
| `SchemaForms` | os formulários dos elementos de um esquema ([Administração](Administration.md#forms)) |
| `CommandsPanel` | as ações de um esquema, um stage ou um source, com as suas prévias e jobs |
| `SourceView` | a vista de um source: a sua conexão, as suas tabelas, o seu diagrama e as suas ações ([Sources](Sources.md)) |
| `StageDiagram` | o diagrama de um stage ([Administração](Administration.md#the-diagram-of-a-stage)) |
| `HistoryView` | o histórico de um esquema, ou de um dos seus elementos |

O que é salvo pode ir para outro lugar que não o navegador, passando `store` (um `WorkspaceStore`, por exemplo um
backend próprio). Vários gateways cabem em um `Workspace` com `connections` (cada um com o seu nome, o seu `baseUrl`,
os seus `headers` ou o seu próprio `fetch`), como faz a IDE; `pages` e `openPage` mostram páginas da sua aplicação (uma
conta, as preferências) como abas.

## Resultados grandes e arquivos {#large-results-and-files}

O workbench lê uma consulta em streaming e a grava num arquivo
([Consultas](Queries.md#large-results)):

| Nome | O que é |
| --- | --- |
| `QueryApiPort.stream` | uma leitura em streaming: as linhas para `onRows` à medida que chegam (`RestQueryApi.stream`: `POST /execute` como NDJSON, um gateway ≥ 8.2). Uma `api` sem ele executa cada consulta como antes |
| `WorkbenchController.maxStreamRows` | as linhas que uma leitura em streaming guarda, e as que um arquivo escrito no fim aceita (100 000) |
| `maxTextBytes` | do `ResultViewer`: passado esse tamanho (10 MB) as visões json e yaml não são montadas |
| `files` | do `QueryWorkbench` e do `Workspace`: um `FileSinkPort`, onde **gravar em arquivo…** escreve; `files={false}` esconde a ação |
| `FileSinkPort` | `direct` (true: escrito à medida que as linhas chegam, sem limite; false: guardado até o fim, até `maxStreamRows`) e `open(suggestedName, gzip)`, que pergunta onde e dá um `FileSink` (`name`, `path` quando a plataforma o diz, `write`, `close`, `abort`), ou `undefined` quando o usuário cancela |
| `BrowserFileSinks` | o `FileSinkPort` padrão: a File System Access API no Chrome e no Edge (direto), senão um download no fim. Um navegador dá só o nome do arquivo |
| `ExecutionOutcome` | o que o histórico guarda de uma execução: status ou erro, linhas, bytes, tempo total, tempo até as primeiras linhas, o arquivo (`file.path` quando há). Nunca as suas linhas |

A IDE desktop dá a `files` o seu próprio `FileSinkPort`: o diálogo nativo, o arquivo escrito pelo app (com gzip quando
pedido), e o seu caminho completo.
