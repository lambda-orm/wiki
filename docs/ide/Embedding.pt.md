# Na sua própria aplicação {#in-your-own-application}

Há duas formas: [elementos padrão](#elements), para um portal de qualquer framework, e [componentes React](#react).

## Em qualquer portal: elementos padrão {#elements}

```sh
npm install @lambdaorm/ui
```

A UI como elementos padrão, para um portal feito com qualquer framework ou com nenhum. Um só import traz tudo o que eles
precisam: React, Monaco com os seus workers, e os estilos. O portal lhes dá a API, como obter uma credencial, o idioma e
as suas cores.

```html
<script type="module">
  import '@lambdaorm/ui/elements'
  document.querySelector('dg-workspace').getToken = () => sessionStorage.getItem('token')
</script>
<dg-workspace api="/data" lang="es"></dg-workspace>
```

| Elemento | O que é | Os seus próprios atributos | Eventos |
| --- | --- | --- | --- |
| `<dg-workspace>` | o workspace inteiro: explorador, entidades, consultas, diagramas, administração | `no-admin`, `workspace-key` (separa o que é guardado no navegador: o gateway e o usuário), `max-tabs`, `operations`, `no-history` | `dg-result` |
| `<dg-query>` | um editor de consultas com as suas ações e o seu resultado | `query` (o seu primeiro texto), `operations` (`plan,execute`), `no-history` | `dg-result` |
| `<dg-query-tabs>` | vários deles em abas | `diagram` (uma primeira aba com o domínio), `max-tabs`, `operations`, `no-history` | `dg-result` |
| `<dg-diagram>` | o domínio de um esquema | `entities` (`Orders,Customers`), `focus-entity` | `dg-entity` (`{ schema, entity }`, um duplo clique) |

Todos têm `api` (o transporte REST do gateway, como a página o alcança), `schema` (sem ele, é escolhido; não em
`<dg-workspace>`), `lang` (por padrão, o da página), `theme` (`light`, `dark`) e `culture` (dos números e das datas:
`es-AR`); e as propriedades `getToken()` (enviado como `Authorization: Bearer`) e `headers` (um objeto, ou uma função
que o dá: `{ 'X-Api-Key': key }`), pedidas a cada requisição: nenhuma credencial é guardada. Cada atributo também é uma
propriedade (`maxTabs`, `noAdmin`).

- **O gateway não responde CORS:** o portal encaminha `api` para ele, a partir da sua própria origem. Com nginx:
  `location /data/ { proxy_pass http://data-gateway:9291/; }`.
- **Cores e fonte**, no elemento ou em qualquer ancestral: `--dg-bg`, `--dg-fg`, `--dg-muted`, `--dg-border`,
  `--dg-accent`, `--dg-on-accent` (o que é escrito sobre ele), `--dg-panel`, `--dg-font`. Os diálogos também as usam. Os
  editores e os desenhos só seguem `theme`.
- **Altura:** `<dg-workspace>` ocupa a que recebe; os outros vão até o fim da janela.
- São desenhados na página, não em um shadow root: um estilo do portal sobre elementos sem classe (`button { … }`)
  alcança o que os elementos não definem.
- **Vite**, durante o desenvolvimento: `optimizeDeps: { exclude: ['@lambdaorm/ui'] }`, ou ele não encontra os workers.
- **Sem um bundler:** copie `elements/` do pacote para o portal e use `import '/ui/elements/index.js'`.
- **Metro** (Expo, React Native web) não consegue empacotar o Monaco: copie `elements/` do pacote para `public/data-ui/` e
  carregue-o a partir da tela, uma vez. Os tipos continuam vindo do pacote
  (`import type { DgWorkspace } from '@lambdaorm/ui/elements'`).

    ```ts
    const script = document.createElement('script')
    script.type = 'module'
    script.src = '/data-ui/index.js'
    document.head.append(script)
    ```

- **Content-Security-Policy:** `font-src data:`, `style-src 'unsafe-inline'` (Monaco), e `worker-src blob:` só quando os
  arquivos são de outra origem.

As conexões com vários gateways, a segurança, as aprovações e a IA são páginas da IDE: não estão nos elementos.

## Com React {#react}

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
| `files` | do `QueryWorkbench` e do `Workspace`: um `FileSinkPort`, onde **gravar em arquivo** escreve; `files={false}` esconde a ação |
| `FileSinkPort` | `direct` (true: escrito à medida que as linhas chegam, sem limite; false: guardado até o fim, até `maxStreamRows`) e `open(suggestedName, gzip)`, que pergunta onde e dá um `FileSink` (`name`, `path` quando a plataforma o diz, `write`, `close`, `abort`), ou `undefined` quando o usuário cancela |
| `BrowserFileSinks` | o `FileSinkPort` padrão: a File System Access API no Chrome e no Edge (direto), senão um download no fim. Um navegador dá só o nome do arquivo |
| `ExecutionOutcome` | o que o histórico guarda de uma execução: status ou erro, linhas, bytes, tempo total, tempo até as primeiras linhas, o arquivo (`file.path` quando há). Nunca as suas linhas |

A IDE desktop dá a `files` o seu próprio `FileSinkPort`: o diálogo nativo, o arquivo escrito pelo app (com gzip quando
pedido), e o seu caminho completo.
