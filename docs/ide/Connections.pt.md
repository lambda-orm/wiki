# Conexões {#connections}

Uma conexão é um gateway com o qual a IDE trabalha: o endereço da sua porta `management` e uma credencial. A IDE não
tem login nem página inicial: ela guarda as suas conexões e, na primeira vez, abre em uma **Nova conexão**. Várias
conexões podem estar abertas ao mesmo tempo, cada uma uma árvore do [explorador](Explorer.md): sua
**Administração** (o que sua credencial pode administrar do gateway) e seus **Esquemas**, com suas abas lado a lado.

Adicione uma conexão por gateway e credencial que você usa: uma local, a de um ambiente de testes, o mesmo gateway com
uma credencial que só lê e outra que administra.

## Uma nova conexão {#a-new-connection}

O **+** da [barra](index.md#the-bar) → **Nova conexão** abre uma aba com os seus passos. Pode-se voltar a qualquer um, e a conexão é guardada no último:

| Passo | O que pede |
| --- | --- |
| **Gateway** | o seu nome e o endereço do seu `management` |
| **Acesso** | a credencial. **Testar** diz quem ela é: `Conectado como admin · data-gateway 9.52.2`, ou por que não conseguiu entrar |
| **Vault** | onde o gateway [procura os valores das suas variáveis](../data-gateway/Configuration.md#vault) |
| **Repositório de configuração** | onde a sua [configuração é guardada](../data-gateway/Configuration.md#repository) |
| **Variáveis** | as que a configuração e os esquemas usam, onde cada uma tem o seu valor, e as que não têm |
| **Resumo** | tudo isso, com o estado dos seus esquemas. **Adicionar a conexão** a guarda e abre a sua página |

**Vault**, **Repositório de configuração** e **Variáveis** são a configuração do gateway, não da conexão: o que se salva neles fica nele. São para uma
credencial com a ação [`settings`](Administration.md#settings); sem ela, o assistente passa do acesso ao resumo e o diz.

!!! note "Ainda não disponível"
    O vault e os tipos de repositório diferentes de git precisam de um gateway posterior ao 9.52.2, que ainda não foi publicado.

Os dois primeiros passos pedem:

| Campo | O que é |
| --- | --- |
| **Nome** | como a conexão é mostrada (`local`, `production`…) |
| **Protocolo** | `REST · http` ou `REST · https` |
| **Endereço do management** | `host:porta/caminho base` do `management` do gateway, **como o servidor da IDE o alcança**: `data-gateway:9090` para uma IDE web no mesmo compose, `localhost:9090` para o aplicativo de desktop na máquina do gateway |
| **Autenticação** | **API key** (seu **Header**, por padrão `X-Api-Key`, e sua **Chave**), **Token Bearer (JWT)** (seu **Token**: uma chave do gateway ou o [token de um provedor de identidade](../data-gateway/Security.md#jwt); quando expira, a conexão avisa e pede um novo), **Basic (usuário e senha)**, **OpenID Connect (entrar)** (seu **Emissor**, **Client ID** e **Scopes**; veja abaixo) ou **Nenhuma** |
| **Lembrar a chave neste navegador** | guardada com a conexão; caso contrário, só naquela aba do navegador, e pedida de novo depois de fechá-la |
| **Outras URLs dos seus transportes** (recolhido) | a **URL do REST**, a **URL do WebSocket** e a **URL do MCP**, só quando a IDE não os alcança nas portas que o gateway informa (um proxy na frente, outra rede) |

**OpenID Connect (entrar)**: a página da connection tem **Entrar**, que abre o login do provedor de identidade (no
navegador, uma janela própria; no app desktop, o navegador do sistema, que volta ao app); o token fica nessa aba e é
renovado antes de vencer; **Sair** encerra também a sessão do provedor. O provedor precisa de um cliente público com
PKCE cujas redirect URIs aceitem a IDE (`…/oidc-callback.html` da IDE, e `http://127.0.0.1:*` para o app desktop); o
servidor da IDE o alcança, então sua origem vai em `DATA_GATEWAY_IDE_TARGETS` ([Implantação](Deploying.md)).

**Mostrar** mostra a chave digitada. Uma credencial que não consegue entrar pode ser adicionada mesmo assim (**Adicioná-la sem testar**), para um gateway que ainda não está no ar.

![Nova conexão](images/ide-new-connection.png)

![O acesso de uma nova conexão](images/ide-connection-access.png)

![O vault de um gateway](images/ide-connection-vault.png)

![As variáveis](images/ide-connection-variables.png)

![O resumo](images/ide-connection-summary.png)

A conexão fica no navegador (no aplicativo de desktop, nos seus dados); seus esquemas, workspaces e o que neles se
salva estão no gateway.

## Sua linha no explorador {#its-row-in-the-explorer}

| Elemento | O que faz |
| --- | --- |
| ▸ | recolhe e expande os seus esquemas |
| seu nome e endereço | abrem a sua página |
| ⟳ **Atualizar** | lê de novo o que mudou em outro lugar: seus esquemas, seus domínios e o que está salvo |
| ⚠ no lugar do seu ícone | algo a ver: o ponteiro sobre ele diz o quê |

Os problemas que ela informa, em vermelho sob o seu nome:

- **Falta a chave: abra a conexão para informá-la** — a chave não foi lembrada e a aba do navegador foi fechada.
- **A credencial não é válida.**
- **O servidor do IDE não chega à data-gateway** — o seu endereço, ou o seu `management` não está exposto; o motivo
  vem em seguida (um destino não permitido: [Implantação](Deploying.md#its-targets)).
- **A sessão terminou: …** — revogada ([abaixo](#sessions)).
- **A sessão expira em 2 minutos: salve o que estiver editando.**

## Sua página {#its-page}

Um clique no seu nome abre **Conexão: nome**:

- **O formulário** acima, com **Salvar** (salvá-la sem mudanças a conecta de novo, depois de uma revogação) e
  **Remover**, que pergunta antes e a remove só da IDE: nada é removido do gateway, e suas abas se fecham.
- **Quem sou aqui** (`GET /admin/me`): o usuário da credencial (e como entrou), seu contexto e seus **Papéis de
  administração**; depois, por esquema, a **Vista.papel** com que trabalha (`crm.company`, *vista crm, papel company*, e
  seus outros papéis ali), o **Stage em uso**, seus **Stages** e suas **Ações**. A view.role e o stage são os escolhidos
  na [aba do esquema](Administration.md#the-schema-tab) (se não, seu primeiro papel, por nome, e o primeiro stage desse
  papel). Um papel que o gateway não tem diz *desconhecido: não dá nada*.

## Sua administração {#administration}

No explorador, cada conexão tem o nó **Administração** sobre seus **Esquemas**, com o que sua credencial pode
administrar; o que precisa de uma permissão que ela não tem não aparece:

```text
northwind  http://data-gateway:9090
├─ Administração
│  ├─ Settings                 suas abas, conforme suas permissões: Informação · Config · Repositório · Persistência · Ações
│  ├─ Segurança                quem entra e o que pode fazer
│  │  ├─ Usuários              (roles)        cada usuário um nó
│  │  ├─ Papéis                (roles)        os papéis de administração, cada um um nó
│  │  ├─ Papéis por schema     (roles)        cada esquema: seus papéis do λORM, com o que o gateway lhes acrescenta
│  │  ├─ Permissões            (roles)        as ações que existem, quem as tem e as ferramentas que mostram
│  │  ├─ Autenticação          (roles)        como se entra
│  │  ├─ Sessões               quem está conectado
│  │  └─ Variáveis             (settings)     onde cada uma tem seu valor
│  ├─ Storages                 (settings)     onde guarda arquivos, cada storage um nó
│  ├─ Interfaces               como é usado de fora
│  │  ├─ Endpoints             HTTP · HTTP SSE · WebSocket · MCP HTTP
│  │  └─ IA
│  │     └─ MCP                Tools · Resources · Prompts
│  ├─ Observabilidade          (observability)   Métricas · Logs · Traces (se o gateway o tiver)
│  └─ Escritas que aguardam    (se o gateway o tiver)
└─ Esquemas
   └─ northwind
```

Um clique no nome de um nó com página a abre; sua seta o expande. Suas páginas trabalham com a [barra](index.md#the-bar)
como todo o resto: **Editar**, **Salvar**, **Cancelar**, **Excluir**, **Voltar à configuração**, recarregar, e a caixa de
busca para filtrar uma lista. **Novo usuário**, **Nova API key**, **Novo papel de administração** e **Novo papel em** um
esquema estão no **+**.

Os usuários, a autenticação e a autorização precisam de `roles` (e data-gateway ≥ 9.14); uma mudança vale na hora, e
ninguém dá um papel ou uma ação que não tem. O que vem da configuração do gateway e é mudado aqui fica no seu estado e
prevalece sobre a configuração; **Voltar à configuração** o desfaz. Cada página tem **Suas alterações**: quem mudou o
quê e quando. Ver [Segurança](../data-gateway/Security.md).

### Usuários {#users}

**Segurança › Usuários** lista os usuários do gateway: **Usuário**, **Papéis**, **Senha** e quantas **API keys**, e se
cada um é *da configuração* ou *da administração*. Os marcados **Dos agentes de IA (o gateway)** (`agent-analyst`,
`agent-developer`…) vêm com o gateway para os [agentes de IA](../ai/Roles.md), sem chave até que uma seja criada. Cada
usuário é um nó próprio:

![Os usuários](images/ide-users.png)

- **Seus papéis em cada schema**: por esquema, seus papéis do λORM (`view.role`), ou *sem papel: nada neste schema*.
  Ao editar, cada esquema tem uma marca para cada um dos seus papéis do λORM, e para os curingas: `*` (todas as views
  e todos os papéis do esquema, `default.owner` também) e `<view>.*` (todos os papéis dessa view). Com vários, trabalha
  com o primeiro por nome, salvo se escolher outro na aba do esquema.
- **Papéis de administração**: uma marca para cada um.
- **Contexto**: um por linha, `variável: valor` (o que leem os `readExp` e `writeExp` de seus papéis).
- **Nova senha** (ou **Sem senha**), as **API keys** que mantém, e **Por quê (opcional)**.
- **Criar uma key** (ou **+** → **Nova API key**, que pede o usuário): um nome, e seu valor, mostrado só uma vez: copie-o.

Um token de um provedor de identidade traz seu usuário e seus papéis nos seus claims: seu usuário não precisa estar
aqui. Ver [usuários](../data-gateway/Security.md#users).

### Papéis {#roles}

O que cada um pode fazer está em três nós de **Segurança**:

- **Papéis**: os **Papéis de administração**, um papel por linha e uma ação do gateway por coluna (`roles`,
  `observability`, `persist`, `schema.admin`, `session.admin`, `settings`). Cada papel é um nó, com uma caixa por
  ação. Não dão nada nos dados de um esquema.
- **Papéis por schema**: um nó por esquema, com seus papéis. Sua página lista, por papel do
  λORM (`view.role`, ou uma view para cada um dos seus papéis sem entrada), o que o gateway lhe acrescenta: seus
  **Stages**, suas **Ações** e seu **Máximo de linhas**; `default` (`default.owner`) tem tudo e não pode ser alterado.
  **Papéis do λORM sem entrada** trabalham no stage do esquema, sem ações; um clique em um o abre, e seu **Editar** lhe
  dá uma entrada. A página de um papel: seus **Stages** (marcas; `todos os stages (*)`; nenhum: o stage do esquema),
  suas **Ações** (uma marca cada, o ponteiro sobre uma diz o que permite:
  [as permissões de administração](Administration.md)), **Máximo de linhas**, *Suas escritas esperam que uma pessoa as
  aprove* e **Por quê (opcional)**. O que o papel lê e escreve está no `lambdaORM.yaml` do esquema
  ([Roles](../schema/Roles.md)), editado na sua view. Entre as ações, `metadata.read` (data-gateway ≥ 9.11) deixa o
  papel ver a metadata completa de uma consulta no seu [plan](Plan.md): as sources e os mappings que ela toca,
  as expressões que leem e escrevem cada campo e os filtros e máscaras da sua view.
- **Permissões**: as ações que existem, **Do gateway (papéis de administração)**, cada uma com o que faz e os **Papéis
  que a têm**, e **De um schema (papéis de um schema)**; ao lado de cada uma, as ferramentas do MCP que ela mostra.
  Depois, uma tabela com cada ferramenta: seu servidor, as permissões que a mostram, e o que mais a configuração
  precisa dizer (✎ marca as que escrevem).

### Autenticação {#access}

**Segurança › Autenticação**: como se entra, como a configuração o diz (`GET /admin/access`): por **Onde** (*em tudo*,
um transporte, um esquema) cada **Método** e sua **Credencial** (os usuários, ou para `jwt` seu emissor e as claims do
seu usuário e dos seus papéis) com seu **Contexto**. Nunca um segredo: as keys e as senhas são dos usuários.

### Persistência {#persist}

A aba **Persistência** de **Settings** (com `roles` ou `persist`): onde o gateway guarda sua administração (as sessões,
os papéis, sua observabilidade, as escritas que aguardam e as mudanças de cada um): seu banco ou arquivo, quem o lê e
grava, quem o diz (*state.source da configuração*, *por padrão: o SQLite do volume*, *a administração*), a cada quanto
as réplicas o releem, se é obrigatório e se pode ser lido agora.

- **Mapping:** o `lambdaORM.yaml` da administração, no Monaco: as entidades, o mapping e a fonte do estado como o λORM os
  usa. Com `persist` seu mapping pode ser editado (a tabela de cada entidade e suas colunas): **Salvar o mapping** copia
  o estado para as tabelas novas e o gateway reinicia.
- **Conexão** (com `persist`): **Agora**, o banco do momento, e **Outro banco**: **Copiar o estado e mover** o copia ali
  com o λORM e o gateway reinicia com ele (as conexões abertas se reconectam); **Voltar à configuração** desfaz. Ver
  [onde o estado é guardado](../data-gateway/Admin.md#persist).

### As ferramentas do seu MCP {#mcp}

**Interfaces › IA › MCP** mostra o que um [agente de IA](../ai/index.md) recebe do gateway. Tem um nó para cada MCP: **Administração**, o do
`management`, e um por esquema. Cada um se desdobra na sua **Conexão** (as suas URLs e a configuração de um cliente), **Tools**, **Resources** e **Prompts**. São listas, como
grade ou como cartões (**Visualização**), que a caixa de busca filtra.

![As ferramentas de um MCP](images/ide-mcp-tools.png)

- **Tools:** cada uma diz se lê, altera ou pode destruir. Aberta, tem sua **Definição** (seus schemas de entrada e de
  saída), seu **Request** (os argumentos, em YAML ou JSON, com seus **exemplos** para começar) e seu **Response**.
  **Executar** a executa, com a sua credencial, assim que a requisição é o que a ferramenta espera.
- **Resources:** o que um agente pode ler: o domínio, cada entidade, os guias e as páginas da documentação. Aberto, seu
  conteúdo; um com parâmetros os pede antes.
- **Prompts:** os do MCP de um esquema (`start`, `ask`, `from-sql`…). Com seus argumentos preenchidos, **Obter** mostra as
  mensagens como o agente as recebe.

![Uma ferramenta, executada](images/ide-mcp-tool.png)

### Os endpoints {#tools}

**Interfaces › Endpoints**: onde um cliente alcança o gateway, uma página para cada transporte (**HTTP**, **HTTP SSE**,
**WebSocket**, **MCP HTTP**, **MCP HTTP SSE**). A IDE os descobre pelo gateway (`GET /transports` do seu `management`), ou por **Outras
URLs dos seus transportes**; um que não está exposto o diz.

![O endpoint de HTTP](images/ide-endpoint-http.png)

![O WebSocket, aberto em uma aba](images/ide-endpoint-websocket.png)

![O MCP de um esquema, aberto em uma aba](images/ide-endpoint-mcp.png)

- **Conexão:** sua URL, como se autentica, os esquemas que esta credencial pode usar, e um exemplo para copiar. Para
  MCP, a configuração de um cliente.
- **Definição:** o documento OpenAPI de **HTTP** e de **HTTP SSE**, cada método com **Try it out**; o documento AsyncAPI de
  **WebSocket**: seus servidores, suas operações e as mensagens delas.
- **Abrir no IDE** o abre em uma aba para testá-lo, com a credencial da conexão: o Swagger de **HTTP** e de **HTTP SSE**, os métodos do
  **WebSocket**, e as tools, resources e prompts de **MCP HTTP** e de **MCP HTTP SSE**, cada um pelo seu próprio transporte. O filtro, **Visualização**, **Executar** e
  **Limpar** são os da barra.
- **Abrir no navegador** abre a mesma página [que o gateway serve](../data-gateway/Transports.md#pages) em uma aba do navegador. Precisa de um gateway ≥ 9.52.0, e do
  seu [`publicUrl`](../data-gateway/Transports.md#pages) quando o navegador não o alcança no host da conexão.

### Observabilidade {#observability}

!!! note "Ainda não disponível"
    O gateway ainda não deixa ler nem mudar a observabilidade pela administração, por isso as suas páginas não estão na
    árvore (IDE ≥ 1.38.1; uma anterior as mostra e elas dizem `not implemented`). As métricas, os logs e os traces em si
    funcionam: são configurados no gateway, com as variáveis `OTEL_*` ou a sua seção `observability`
    ([Operações](../data-gateway/Operations.md#opentelemetry)).

Com `observability`, três páginas são pensadas para mostrar e mudar o que o gateway envia e para onde: **Métricas**,
**Logs** e **Traces**.

### Escritas que aguardam {#approvals}

!!! note "Ainda não disponível"
    O gateway ainda não tem aprovações, por isso esta página não está na árvore (IDE ≥ 1.38.1).

Com `approve`, esta página é pensada para listar as [escritas de agentes que aguardam uma
pessoa](../data-gateway/Security.md#approvals), para **Aprovar** ou **Recusar** cada uma.

### Sessões {#sessions}

Conectar faz login no `management` do gateway ([sessões](../data-gateway/Transports.md#sessions)): a IDE guarda o
token naquela aba do navegador, e cada requisição o leva, nunca a chave.

- Quando a sessão **expira** (30 minutos sem atividade, ou 12 horas) e a chave está à mão, a IDE abre outra sozinha;
  sem ela, pede a chave.
- Quando ela é **revogada**, a IDE diz quem a revogou e não volta sozinha, mesmo com a chave lembrada: salvar a
  conexão de novo a conecta.
- A IDE mantém aberto o WebSocket de eventos do gateway: a sessão aparece como *conectado* (um ● verde), e um esquema
  que muda, ou algo salvo por outra pessoa, aparece na hora. Uma mudança feita por outra sessão (outra pessoa, outra
  IDE, a CLI através do gateway) é anunciada sob a conexão, `modeler alterou Orders em /`, com **Atualizar**.

**Segurança › Sessões** mostra quem está conectado, em duas abas. Um seletor deixa só as **Conectadas** ou **Todas**, e a
caixa de busca filtra por usuário, cliente, endereço ou atividade.

- **Minhas sessões (n):** as da sua credencial, esta marcada (**esta**).
- **Por usuário (n)** (`session.admin`): as de todos, cada usuário com seus papéis.

Para cada usuário, duas listas:

- **Sessões:** as da IDE, cada uma com seu cliente, o que está olhando (seu esquema e sua aba ativa), seu endereço, sua
  última atividade e quando expira. **×** fecha uma; o ícone da barra fecha todas as outras, e pergunta antes. Fechar uma
  de outro usuário a revoga.
- **Conexões de clientes:** cada cliente que se conecta com sua credencial (REST, WebSocket, MCP: também os
  [agentes de IA](../ai/Sessions.md)), com seu transporte, sua chave e o último que chamou. Não podem ser fechadas: trazem
  sua chave em cada requisição; remova a chave para cortar uma.

![Sessões](images/ide-connection-sessions.png)
