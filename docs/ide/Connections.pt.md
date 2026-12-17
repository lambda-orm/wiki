# Conexões {#connections}

Uma conexão é um gateway com o qual a IDE trabalha: o endereço da sua porta `management` e uma credencial. A IDE não
tem login nem página inicial: ela guarda as suas conexões e, na primeira vez, abre em uma **Nova conexão**. Várias
conexões podem estar abertas ao mesmo tempo, cada uma uma árvore do [explorador](Explorer.md): sua **Administração** (o que sua credencial pode administrar do
gateway) e seus **Esquemas**, com suas abas lado a lado.

Adicione uma conexão por gateway e credencial que você usa: uma local, a de um ambiente de testes, o mesmo gateway com
uma credencial que só lê e outra que administra.

## Uma nova conexão {#a-new-connection}

O **+** ao lado de **Conexões**, no topo do explorador:

| Campo | O que é |
| --- | --- |
| **Nome** | como a conexão é mostrada (`local`, `production`…) |
| **Protocolo** | `REST · http` ou `REST · https` |
| **Endereço do management** | `host:porta/caminho base` do `management` do gateway, **como o servidor da IDE o alcança**: `data-gateway:9090` para uma IDE web no mesmo compose, `localhost:9090` para o aplicativo de desktop na máquina do gateway |
| **Autenticação** | **API key** (seu **Header**, por padrão `X-Api-Key`, e sua **Chave**), **Token Bearer (JWT)** (seu **Token**: uma chave do gateway ou o [token de um provedor de identidade](../data-gateway/Security.md#jwt); quando expira, a conexão avisa e pede um novo), **Basic (usuário e senha)**, **OpenID Connect (entrar)** (IDE 1.3.0: seu **Emissor**, **Client ID** e **Scopes**; veja abaixo) ou **Nenhuma** |
| **Lembrar a chave neste navegador** | guardada com a conexão; caso contrário, só naquela aba do navegador, e pedida de novo depois de fechá-la |
| **Outras URLs dos seus transportes** (recolhido) | a **URL do REST**, a **URL do WebSocket** e a **URL do MCP**, só quando a IDE não os alcança nas portas que o gateway informa (um proxy na frente, outra rede) |

**OpenID Connect (entrar)**: a página da connection tem **Entrar**, que abre o login do provedor de identidade (no
navegador, uma janela própria; no app desktop, o navegador do sistema, que volta ao app); o token fica nessa aba e é
renovado antes de vencer; **Sair** encerra também a sessão do provedor. O provedor precisa de um cliente público com
PKCE cujas redirect URIs aceitem a IDE (`…/oidc-callback.html` da IDE, e `http://127.0.0.1:*` para o app desktop); o
servidor da IDE o alcança, então sua origem vai em `DATA_GATEWAY_IDE_TARGETS` ([Implantação](Deploying.md)).

**Mostrar** mostra a chave digitada. **Testar** abre uma sessão e a fecha em seguida: `Conectado como admin ·
data-gateway 4.0.0`, ou por que não conseguiu. **Conectar** adiciona a conexão e abre a sua página.

![Nova conexão](images/ide-new-connection.png)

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

Um clique no seu nome abre **Conexão: nome** (desde a IDE 1.5.0, só a conexão; suas ferramentas, papéis, sessões e
escritas que aguardam estão na sua [Administração](#administration)):

- **O formulário** acima, com **Salvar** (salvá-la sem mudanças a conecta de novo, depois de uma revogação) e
  **Remover**, que pergunta antes e a remove só da IDE: nada é removido do gateway, e suas abas se fecham.
- **Quem sou aqui** (data-gateway 5.0, `GET /admin/me`): o usuário da credencial (e como entrou), seu contexto e seus
  **Papéis de administração**; depois, por esquema, a **Vista.papel** com que trabalha (`crm.company`, *vista crm,
  papel company*, e seus outros papéis ali), o **Stage em uso**, seus **Stages** e suas **Ações**. Com data-gateway 6.0
  a view.role e o stage são os escolhidos na [aba do esquema](Administration.md#the-schema-tab) (se não, seu primeiro
  papel, por nome, e o primeiro stage desse papel). Um papel que o gateway não tem diz *desconhecido: não dá nada*. Com
  um gateway anterior à 5.0, seu nome e suas permissões.

## Sua administração {#administration}

**Desde a IDE 1.5.0, com data-gateway 5.0** (a árvore como abaixo desde a IDE 1.6.0, com data-gateway 6.0). No
explorador, cada conexão tem o nó **Administração** sobre seus **Esquemas**, com o que sua credencial pode
administrar; o que precisa de uma permissão que ela não tem não aparece:

```text
northwind  http://data-gateway:9090
├─ Administração
│  ├─ Usuários  +              (roles)        cada usuário um nó
│  ├─ Segurança                (roles)
│  │  ├─ Autenticação          como se entra
│  │  └─ Autorização
│  │     ├─ Papéis  +          os papéis de administração, cada um um nó
│  │     ├─ Papéis por schema  cada esquema: seus papéis do λORM, com o que o gateway lhes acrescenta  +
│  │     └─ Permissões         as ações que existem e quem as tem
│  ├─ Atividade
│  │  ├─ Sessões
│  │  └─ Escritas que aguardam
│  ├─ Observabilidade          (observability)   Métricas · Logs · Traces
│  ├─ Persistência             (roles ou persist)
│  │  ├─ Config                seu lambdaORM.yaml, no Monaco
│  │  └─ Conexão               (persist)
│  ├─ AI
│  │  └─ MCP
│  │     ├─ Tools             as tools do MCP da administração ou de um esquema; cada uma aberta, para executá-la
│  │     ├─ Resources         o que um MCP dá para ler (o domínio, uma entidade, a documentação); cada um aberto, com seu conteúdo
│  │     └─ Prompts           os prompts do MCP de um esquema (start); cada um aberto, com suas mensagens
│  ├─ Endpoints                onde os clientes a alcançam: REST, SSE, WebSocket, MCP
│  └─ Ferramentas              API REST · WebSocket · MCP
└─ Esquemas
   └─ /
```

Um clique no nome de um nó com página a abre; sua seta o expande. Um esquema já não tem um nó **Segurança** próprio:
seus papéis estão em **Papéis por schema**, e seus papéis do λORM nas suas views
([Administração](Administration.md#views-and-roles)). Tudo sob **Usuários** e **Segurança** precisa de `roles` (e data-gateway ≥ 9.14); uma
mudança vale na hora, e ninguém dá um papel ou uma ação que não tem. O que vem da configuração do gateway e é mudado
aqui fica no seu estado e prevalece sobre a configuração; **Voltar à configuração** o desfaz. Cada página tem **Suas
alterações**: quem mudou o quê e quando. Ver [Segurança](../data-gateway/Security.md).

### Usuários {#users}

**Usuários** lista os usuários do gateway: **Usuário**, **Papéis**, **Senha** e quantas **API keys**, e se cada um é
*da configuração* ou *da administração*. **+ Adicionar um usuário** abre um novo; cada usuário é um nó próprio, com
**Editar**, **Remover** e **Voltar à configuração**:

- **Seus papéis em cada schema**: por esquema, seus papéis do λORM (`view.role`), ou *sem papel: nada neste schema*.
  Ao editar, cada esquema tem uma marca para cada um dos seus papéis do λORM, e para os curingas: `*` (todas as views
  e todos os papéis do esquema, `default.owner` também) e `<view>.*` (todos os papéis dessa view). Com vários, trabalha
  com o primeiro por nome, salvo se escolher outro na aba do esquema.
- **Papéis de administração**: uma marca para cada um.
- **Contexto**: um por linha, `variável: valor` (o que leem os `readExp` e `writeExp` de seus papéis).
- **Nova senha** (ou **Sem senha**), as **API keys** que mantém, e **Por quê (opcional)**.
- **Criar uma key**: um nome, e seu valor, mostrado só uma vez: copie-o.

Um token de um provedor de identidade traz seu usuário e seus papéis nos seus claims: seu usuário não precisa estar
aqui. Ver [usuários](../data-gateway/Security.md#users).

### Papéis {#roles}

**Segurança › Autorização** tem três nós:

- **Papéis**: os **Papéis de administração**, um papel por linha e uma ação do gateway por coluna (`roles`,
  `observability`, `persist`, `schema.admin`, `session.admin`). **+ Adicionar um papel** abre um novo; cada papel é um
  nó, com uma caixa por ação, **Editar**, **Remover** e **Voltar à configuração**. Não dão nada nos dados de um esquema.
- **Papéis por schema**: um nó por esquema, com **+ Adicionar um papel** e seus papéis. Sua página lista, por papel do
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
  que a têm**, e **De um schema (papéis de um schema)**.

### Autenticação {#access}

**Segurança › Autenticação**: como se entra, como a configuração o diz (`GET /admin/access`): por **Onde** (*em tudo*,
um transporte, um esquema) cada **Método** e sua **Credencial** (os usuários, ou para `jwt` seu emissor e as claims do
seu usuário e dos seus papéis) com seu **Contexto**. Nunca um segredo: as keys e as senhas são dos usuários.

### Persistência {#persist}

Onde o gateway guarda sua administração (as sessões, os papéis, sua observabilidade, as escritas que aguardam e as
mudanças de cada um): seu banco ou arquivo, quem o lê e grava, quem o diz (*state.source da configuração*, *por padrão:
o SQLite do volume*, *a administração*), a cada quanto as réplicas o releem, se é obrigatório e se pode ser lido agora.

- **Config:** o `lambdaORM.yaml` da administração, no Monaco: as entidades, o mapping e a fonte do estado como o λORM os
  usa. Com `persist` seu mapping pode ser editado (a tabela de cada entidade e suas colunas): **Salvar o mapping** copia
  o estado para as tabelas novas e o gateway reinicia.
- **Conexão** (com `persist`): **Agora**, o banco do momento, e **Outro banco**: **Copiar o estado e mover** o copia ali
  com o λORM e o gateway reinicia com ele (as conexões abertas se reconectam); **Voltar à configuração** desfaz. Ver
  [onde o estado é guardado](../data-gateway/Admin.md#persist).

### Ferramentas {#tools}

**API REST (Swagger)**, **WebSocket** e **MCP**: os transportes do gateway, cada um aberto em uma aba própria
(`REST API · northwind`…), com a credencial da conexão. Um transporte que o gateway não expõe fica desativado
(`esta data-gateway não o expõe`). A IDE descobre onde eles estão pelo gateway (`GET /transports` do seu
`management`), ou por **Outras URLs dos seus transportes**.

| Ferramenta | O que tem |
| --- | --- |
| **API REST (Swagger)** | o OpenAPI do gateway, cada método com **Try it out**; a credencial vai com cada requisição |
| **WebSocket** | um **Esquema**, **Conectar** / **Desconectar**, seus **Métodos** (do seu AsyncAPI: um clique preenche a requisição), a **Requisição** (JSON-RPC) com **Enviar** (Ctrl+Enter) e as **Mensagens** enviadas e recebidas (as últimas 200) |
| **MCP** | um **Esquema** e **Conectar**, depois as **Tools do esquema**: escolhida uma, seus **Argumentos** (preenchidos com os obrigatórios), **Chamar** (Ctrl+Enter) e seu **Resultado** |

![Ferramentas](images/ide-connection-tools.png)

### Observabilidade {#observability}

Com `observability`: o que o gateway envia e para onde, em três nós, **Métricas** (*Enviar por OTLP*, *A cada (ms)*,
*lambdaorm.entity nas métricas*; `/metrics` para o Prometheus é servido sempre), **Logs** (*Para o console*, seu
**Nível**, por OTLP) e **Traces** (*Amostragem (0–1)*, *Seguir a decisão de quem chama*, *Texto das consultas nos
spans*); **Para onde vai: o exportador OTLP** (seu **Endpoint**; seus headers só em `OTEL_EXPORTER_OTLP_HEADERS`) e
**Onde se vê** (**URL do Grafana**, os datasources do **Tempo**, **Prometheus** e **Loki**, a **Organização do
Grafana**), com **Abrir no Grafana**. **Salvar e aplicar** o guarda sobre a configuração e o aplica na hora (o edge
reinicia e os esquemas cuja telemetria muda recarregam); **Voltar à configuração** desfaz. O link de uma entidade para
seus traces ([Entidades](Entities.md)) vem daqui, não de cada IDE.

### Escritas que aguardam {#approvals}

Desde a IDE 1.3.0, com uma credencial que tem `approve`: as
[escritas de agentes que aguardam uma pessoa](../data-gateway/Security.md#approvals) em todos os schemas do gateway,
cada uma com quem pediu e quando, sua consulta (ou script), **O que rodaria** (suas sentenças) e **Seus dados**.
**Aprovar** a roda como quem pediu; **Recusar** pede um motivo (opcional). Quem pediu uma escrita não pode aprová-la. A
lista é relida a cada 15 segundos.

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

**Minhas sessões** lista as sessões da mesma credencial: esta (**esta**) e as outras (outra aba, navegador ou
computador), cada uma com seu cliente, seu endereço, o que está olhando (seu esquema e sua aba ativa), sua última
atividade e quando expira. **Fechar** fecha uma; **Fechar as outras**, todas menos esta.

Com `session.admin`, **Sessões ativas** lista todas as sessões do gateway por credencial: **Revogar** uma, ou **Revogar
todas** de uma credencial (com confirmação; na sua, esta sessão permanece).

Desde a IDE 1.27.0, com data-gateway 9.23.0, as duas listas têm também **cada cliente que se conecta com sua
credencial** (REST, WebSocket, MCP: também os [agentes de IA](../ai/Sessions.md)), com seu usuário, seus **papéis**, seu
cliente e sua chave (`claude-code 2.1.0 · MCP (HTTP) · key agent-analyst`) e o último que chamou. Não têm **Fechar**:
trazem sua chave em cada requisição; para cortar um, desabilita-se a chave.

![Sessões](images/ide-connection-sessions.png)
