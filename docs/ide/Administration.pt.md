# Administração {#administration}

Pela porta `management`, uma credencial com as permissões de administração edita os esquemas a partir da IDE: o seu
`lambdaORM.yaml` como YAML ou como formulários, os sources, as variáveis das suas conexões, os comandos sobre os seus
stages (push, pull, import…), o código do seu domínio, e novos esquemas. É a forma de modelar um esquema e aplicá-lo
aos bancos de dados sem um terminal nem um deploy. O que o gateway faz com cada alteração está explicado em
[Administração](../data-gateway/Admin.md).

As permissões de administração vão por seção do esquema, cada uma para ler e para escrever; um `.write` dá também o
seu `.read`. Uma credencial com algum `.read` vê o esquema na administração. São ações dos papéis de um esquema;
`schema.admin` é dos papéis de administração ([Conexões](Connections.md#roles),
[Segurança](../data-gateway/Security.md#roles)):

| Permissão | Permite, na IDE |
| --- | --- |
| `config.read` | a linha **config** de **infrastructure → out** (o `lambdaORM.yaml` inteiro, sem segredos, e o arquivo de cada projeto e view); a **Informação** e o **Histórico** de um esquema |
| `config.write` | editar o YAML (o `lambdaORM.yaml`, o arquivo de um projeto) e a **Informação** de um esquema; **pull**, **introspect**, **incorporate** e o comando **test**; com `infrastructure.write`, o [assistente de um source novo](SourceWizard.md) |
| `domain.read` / `domain.write` | os formulários das entidades, abstratas e enums; com write, criá-los, editá-los, renomeá-los e excluí-los |
| `infrastructure.read` / `infrastructure.write` | em **infrastructure**, as **views** e os seus roles (em **in**), os **mappings**, **sources**, **stages** e **variáveis (.env)** (em **out**); com write, criá-los, editá-los, renomeá-los e excluí-los, **Testar** de uma conexão, e os valores das variáveis |
| `application.read` / `application.write` | a linha **application**, os seus projetos e os seus elementos ([Aplicação](Application.md)); com write, criá-los, editá-los, renomeá-los e excluí-los |
| `state.read` | a linha **state** de **infrastructure → in** (os arquivos de `data/`) |
| `sourceCode.read` / `sourceCode.write` | a linha **source code** de **infrastructure → in**; com write, **build**, e gerar de novo ou excluir um código |
| `ddl` | **push**, **drop**, **migrate** (e **incorporate**, com `config.write` e `stage.import`) |
| `stage.import` | **import**, **seed**, **incorporate** |
| `workbench.write` | **export → data/**; salvar no [workbench](Projects.md) do gateway |
| `schema.admin` | **Novo esquema**, **Remover** um esquema |
| `settings` | os [Settings](#settings) do gateway, os seus [Storages](#storages) e as suas [Variáveis](#gateway-variables); com `roles`, também a sua configuração |

Os esquemas são lidos de novo a cada 5 segundos (a cada 60 enquanto chegam os eventos do gateway): um adicionado,
removido ou recarregado aparece sem recarregar a página, e uma versão nova que não iniciou mostra ⚠ com o seu motivo
enquanto a anterior atende. Uma alteração feita por outra pessoa é anunciada com quem a fez e **Atualizar**
([Sessões](Connections.md#sessions)).

## Os esquemas {#the-schemas}

Um clique em **Esquemas** no explorador abre a lista dos esquemas da conexão, em duas abas:

- **Informação:** cada um com o seu nome, a sua descrição, a sua versão, quantas entidades e sources tem e o seu estado,
  como grade ou como cartões (**Visualização** da barra). Um clique abre o esquema.
- **Ações:** **Importar** e **Exportar** o que está salvo no [workbench](Projects.md) de todos eles, como um JSON. Não tem
  nem a definição dos esquemas nem os seus dados. Importar pergunta se é para adicionar ao que existe ou substituí-lo.

![Os esquemas](images/ide-schemas.png)

## A aba do esquema {#the-schema-tab}

Um clique em um esquema abre **Esquema nome**, em duas abas: **Informação** e **Ações**.

![A informação de um esquema](images/ide-schema-information.png)

**Informação** tem:

- o seu **Nome**, a sua **Descrição** e a sua **Versão** (as chaves no topo do seu `lambdaORM.yaml`), alterados com
  **Editar** na barra; **Excluir**, com `schema.admin`, remove o esquema ([abaixo](#new-schema-remove-a-schema));
- a **View**, o **Papel** dessa view e o **Stage** com que esta sessão trabalha, entre os que a credencial tem (o primeiro
  papel por nome, e o seu primeiro stage, quando nenhum é escolhido). A escolha fica na sessão da IDE e vale para tudo o
  que ela pede ao esquema: as consultas, o domínio, os comandos. Escolher um lê de novo a árvore do esquema, como esse
  papel a vê, e o explorador o mostra ao lado do esquema (`crm.company · default`). Veja
  [escolher a view e o role](../schema/Roles.md) e [papéis](../data-gateway/Security.md#roles);
- o que ele tem: as suas entidades, enums, mappings, sources, stages, views e projetos;
- o seu [**Histórico**](#history), recolhido.

**Ações** tem o que se executa sobre o esquema como um todo. Cada ação é um botão com o que faz; a sua resposta aparece
abaixo dela, e **Últimos comandos**, no final, lista o que foi executado, com o stage, a credencial e quando (um clique
mostra um de novo).

![As ações de um esquema](images/ide-schema-actions.png)

| Ação | O que faz |
| --- | --- |
| **test** | executa os testes das funções e dos scripts dos projetos, cada função em cada dialeto, e verifica que cada consulta dos projetos possa ser planejada no stage, sem executá-la. O que falha é mostrado primeiro, com o motivo ([Aplicação](Application.md#tests)) |
| **build…** | gera o código do domínio ([abaixo](#source-code)): pede a linguagem e o que gera |
| **version** | as versões do λORM no gateway |

As ações sobre os bancos de dados estão no [stage](#stages), para todos os seus sources, e no
[source](Sources.md#actions), só para o seu banco. Uma ação que a credencial não pode executar fica desativada.

## Histórico {#history}

O **Histórico** na **Informação** do esquema (recolhido) lista as suas alterações, as mais novas primeiro: **Quando**,
**Quem** (a credencial e o seu cliente: a IDE, a CLI, o gateway) e **O quê** (`schema set`, `ddl push`…). Um clique em
uma alteração mostra as suas **Alterações** (`+` adicionado, `-` removido, `~` substituído), o elemento **Antes** e
**Depois**, e os arquivos de DDL que um push gravou. **Alterações anteriores** lê mais. Cada entidade tem o seu na sua
aba **Histórico** ([Entidades](Entities.md#history)).

![O histórico de um esquema](images/ide-schema-history.png)

## O YAML {#the-yaml}

**infrastructure → out → config** tem o `lambdaORM.yaml` do esquema, o arquivo de cada projeto da sua application
(`projects/crm.yaml`) e o de cada view que tem o seu (`views/crm.yaml`). Cada um abre na sua **Informação**; o seu texto
está em **Config**. O `lambdaORM.yaml` abre em um editor que o verifica enquanto você digita (`3 erros`, `2 avisos`,
`Válido`), com as sugestões do seu esquema e, sobre um nome, a sua ajuda
([A ajuda do editor](Application.md#the-help-of-the-editor)); os outros arquivos são editados do mesmo jeito. **Editar**,
depois **Salvar** (Ctrl+S): `Salvo: a gateway
recarrega o esquema`; **Cancelar** descarta as alterações. Um esquema com erros não é salvo. Os segredos nunca são
mostrados: as conexões estão nas variáveis ([abaixo](#variables)).

Se outra pessoa salvou uma versão nova enquanto você editava, as duas são mostradas lado a lado, **Na gateway** e
**O seu**, com quem a alterou e quando: **Salvar o meu por cima**, ou **Usar o da gateway**.

![O YAML do esquema](images/ide-schema-yaml.png)

Um editor de YAML preenche a aba até o fundo da janela (uma só rolagem, a do editor), e tem uma barra de ferramentas
acima (desfazer, refazer e a busca estão na [barra](index.md#the-bar)):

| Botão | Faz |
| --- | --- |
| **Expandir tudo**, **Recolher tudo** | expande ou recolhe todos os blocos |
| **1** a **5** | recolhe até esse nível |
| **Localizar / substituir** (Ctrl+F) | só localizar, quando é somente leitura |
| **Copiar tudo** | copia todo o texto |
| **Números de linha** | os mostra ou oculta |
| **Visão geral** | todo o texto em miniatura à direita, como o outline de um diagrama |
| **Quebrar as linhas longas** | as quebra, ou não |
| **Formatar** (Shift+Alt+F) | enquanto é editado: o escreve bem, mantendo os seus comentários |

## Formulários {#forms}

Cada elemento do esquema tem o seu próprio formulário, na sua própria aba: uma entidade, um enum, um source, um mapping,
um stage, uma view, um role. **Informação** é a sua primeira aba: o seu nome, a sua descrição e o que vale a pena saber
dele. Ele abre somente leitura; a [barra](index.md#the-bar) tem o que se faz com ele: **Editar** → **Salvar** ou
**Cancelar**, **Renomear**, **Excluir** (antes, diz o que o usa: `Customers é usado por: …`), desfazer e refazer,
**Exportar** (o seu YAML) e **Ajuda**, que abre as páginas desta wiki sobre esse elemento, no idioma da IDE.

Um novo é criado com o **+** da barra, ou o **+** do seu nó no explorador. Salvar altera só esse elemento, e mantém os
comentários do arquivo. Se outra pessoa alterou o elemento enquanto isso, o formulário diz quem e mostra o que ele tem
agora.

| Formulário | Suas abas |
| --- | --- |
| **Entidade** | **Informação** (description, extends, abstract, view, primaryKey, uniqueKey), **Propriedades** (name, type, length, required, autoIncrement, default, enum, expressions), **Relações** (name, type, from, entity, to, target, weak), **Chaves e índices** e **Restrições** (message, condition), cada uma com quantos tem |
| **Enum** | **Informação**, **Config** (o seu YAML) e **Lista (n)**, os seus valores (name, value, description) |
| **Source** | **Informação**, **Conexão**, **Lista (n)**, **Diagrama** e **Ações** ([Sources](Sources.md)) |
| **Mapping** | **Informação**, **Config**, **Lista (n)** e **Diagrama** ([abaixo](#mappings)) |
| **Stage** | **Informação**, **Regras**, **Config** e **Ações** ([abaixo](#stages)) |
| **View**, **Role** | **Informação**, **Config**, **Lista (n)** e **Diagrama** ([abaixo](#views-and-roles)) |

![O formulário de uma entidade](images/ide-schema-entity.png)

As **expressões** de uma propriedade (`readExp`, `writeExp`, `readValue`, `writeValue`) e a **condição** de uma
restrição são editadas sob a sua tabela, cada uma em um editor com as propriedades da entidade e as funções como
sugestões ([Entidades](Entities.md#properties)).

Uma entidade renomeada é renomeada em tudo o que a nomeia: as relações, os mappings, os stages, as views e os seus
roles.

**application** abre com a sua **Informação** e o seu **Config**, o YAML; os seus projetos e os seus elementos, cada um
com um formulário, estão na árvore ([Aplicação](Application.md)).

## Stages {#stages}

Um clique em um stage abre **Stage nome**. Ele é editado como um todo: o que se altera em uma aba está nas outras, e um só
**Salvar** o grava; outro nome o renomeia.

- **Informação:** o seu nome, a sua descrição e os seus sources.
- **Regras:** os seus sources em ordem, cada um com uma condição: o primeiro cuja condição é verdadeira fica com a
  sentença; um último sem condição fica com o resto. ✎ edita a condição no seu próprio diálogo: uma expressão
  (`entity.in(["Products","Orders"]) && read`) com sugestões (Ctrl+Espaço), verificada pelo gateway enquanto você digita,
  e as **Variáveis da sentença** para inserir com um clique; **Aplicar** a mantém. ↑ e ↓ mudam a ordem dos sources, ×
  tira um, **Adicionar source** adiciona um.
- **Config:** o stage como o `lambdaORM.yaml` o tem, em YAML.
- **Ações:** os comandos sobre todos os bancos de dados do stage.
- **Backups:** (gateway 9.45.0) os backups de todos os seus sources de uma vez, com o andamento de cada um: **Destino…**
  (para onde vão os de cada source), **Fazer backup**, **Parar**, **Retomar**, **Cancelar…** e **Excluir…**. Cada source é
  restaurado na [sua própria aba](Sources.md). Precisa da ação `backup`; excluir um, também de `destructive`.

![As regras de um stage](images/ide-schema-stage.png)

| Ação | O que faz | Antes de executar |
| --- | --- | --- |
| **fetch** | compara o modelo com os bancos de dados do stage | executa na hora: `Sem diferenças: os bancos estão de acordo com o modelo` |
| **push…** | aplica o modelo aos bancos de dados (cria e altera tabelas) | mostra as sentenças, por source, e as que podem perder dados |
| **pull…** | traz os bancos de dados para o modelo | mostra como o `lambdaORM.yaml` vai mudar |
| **drop…** | remove as tabelas do stage | mostra as sentenças; você digita o nome do stage para confirmar |
| **export** | os dados do stage, para baixar (`northwind-default.json`) | executa na hora |
| **export → data/** | os dados do stage, para `data/` do workspace | executa na hora |
| **import…** | um arquivo exportado no stage | pede o arquivo, depois mostra as linhas que vai gravar |
| **seed…** | insere as linhas dos arquivos de seed do stage que ainda não estão lá | mostra os seus arquivos |
| **backup** | um [backup](Sources.md) de todos os seus sources | mostra o andamento de cada um |
| **restore…** | restaura um dos seus backups | os lista; depois, quais dos seus sources |
| **migrations** | o histórico das migrations do stage: versão, source, aplicada ou desfeita, quando e quem; **voltar aqui** em uma versão aplicada executa **migrate**, que desfaz as posteriores | executa na hora; **migrate** mostra as sentenças do desfazer |

Para executar uma que mostra antes o que vai fazer:

1. Clique nela (e, para import, escolha o arquivo e **Ver o que vai fazer**).
2. Leia a prévia, abaixo dela: as sentenças por source, a alteração do `lambdaORM.yaml` (`+3 −0 linhas`) ou as linhas de
   cada entidade. Push e drop têm **continuar se uma sentença falhar (tryAllCan)**; drop pede o nome do stage. Quando push
   ou migrate alteraria algo que pode perder dados, a prévia o lista e só executa depois de marcar **aplicar também as
   alterações que podem perder dados**.
3. **Executar push** (vermelho) executa exatamente isso; **Cancelar** não.

![A prévia do push](images/ide-schema-push.png)

Cada comando roda como um job: o seu estado (**em andamento**, **concluído**, **falhou**) e o seu resultado aparecem
abaixo dele, e em **Últimos comandos**. **introspect** e **incorporate**, que criam uma entidade a partir de um arquivo de
dados, estão no [source](Sources.md#drop) para onde ela vai.

## Mappings {#mappings}

Um clique em um mapping em **infrastructure → out → mappings** abre a sua vista, onde ele é lido e editado:

- **Informação:** o seu nome, a sua descrição, os mappings que estende e quantas tabelas e colunas tem.
- **Config:** o mapping como o `lambdaORM.yaml` o tem, em YAML.
- **Lista (n):** as suas entidades, cada uma com a sua tabela e, expandida, a grade das suas colunas: **Propriedade**,
  **Tipo**, **Coluna**, **Tipo no banco**, **Comprimento**, **Precisão**, **Escala** e **Expressão de leitura**, editadas
  nas suas células. ↑ ↓, ou a alça à esquerda, movem uma coluna (em alguns bancos a sua ordem importa para o desempenho);
  uma coluna usada duas vezes é marcada. A caixa de busca filtra por entidade, tabela, propriedade ou coluna.
- **Diagrama:** as suas tabelas; cada caixa diz a entidade e a sua tabela, cada linha a propriedade e a sua coluna. A
  tabela escolhida é editada à sua direita.

![A lista de um mapping](images/ide-mapping-list.png)

## Views e roles {#views-and-roles}

**infrastructure → in → views** lista as [views](../schema/Views.md) do esquema, cada uma com as suas **Entidades** (como a
view as lista: um nome, um padrão com `*`, `+ childs`, `· filter`) e os seus **Roles** ([roles](../schema/Roles.md)).
Um clique no nome de uma view ou de um role abre o seu formulário; a sua seta o expande.

O formulário de uma view e o de um role têm quatro abas: **Informação**, **Config**, **Lista (n)** e **Diagrama**.
**Editar** edita na aba em que está: o formulário, o YAML, a lista ou o diagrama.

- **Informação**: o seu nome, a sua descrição e, de uma view, o que ela faz com os dados pessoais (**pii**: mask, hash,
  exclude) e o seu **Arquivo próprio** (`views/crm.yaml`): com ele, a view e os seus roles são guardados nesse arquivo;
  vazio, voltam ao `lambdaORM.yaml` ([Views](../schema/Views.md#file)). De um role, os que ele estende (**extends**).
- **Config**: a view ou o role em YAML, como está sendo editado; o seu nome continua o mesmo (é renomeado pela árvore).
- **Lista (n)**: as suas entidades: **name**, depois em uma view **childs** e **filter**, em um role **read**,
  **write**, **readExp** e **writeExp**, e **Campos** (`todos os seus campos`, ou os que tem). **Adicionar uma
  entidade** aceita um nome do domínio ou um padrão (`Customer*`).
- **Diagrama**: as entidades da view ou do role como caixas, com uma marca em cada propriedade (as que tem); o **+**
  de uma caixa adiciona as suas entidades relacionadas (em uma view, os seus childs de uma vez), o seu **×** a tira;
  **Adicionar uma entidade** adiciona uma do domínio. Preenche a aba até embaixo. As entidades que um padrão (`Case*`)
  ou os `childs` de outra trazem também são desenhadas, com uma borda tracejada e o que as traz no seu cabeçalho; só
  um padrão que não encontra nenhuma entidade é listado à parte. As linhas não mostram tipos: uma propriedade tem
  `readExp` ao lado quando tem um, e o cabeçalho de cada entidade diz o que a view ou o role diz dela: um role
  `write`, `readExp`, `writeExp`; uma view `filter`.

Um clique em uma entidade (o seu cabeçalho, a sua linha) ou em uma propriedade a mostra à direita, em uma grade de
propriedades (**O escolhido**): **»** a recolhe, **«** a abre de novo, e a sua borda esquerda é arrastada para mudar a
largura (ou as setas, na borda). O que tem:

| | Uma entidade | Uma propriedade |
| --- | --- | --- |
| **View** | **childs**, **filter** (uma expressão sobre `p`); os seus **Campos**; **+ childs (n)**; **Tirá-la da vista** | **incluída**; quando incluída, **readExp** (uma máscara); quando não, **default** (o que um insert grava); uma propriedade que não é do domínio é **nova**: o seu **type**, **length**, **description** e **readExp** (calculado a partir das outras), com **Remover** |
| **Role** | **read**, **write**, **readExp**, **writeExp** (as linhas que lê e escreve); os seus **Campos**; **+ childs (n)**; **Tirá-la do papel** | **o vê**, **read**, **write**, **readExp** (a máscara deste role, implica read), **writeExp** (as linhas em que a escreve, implica write) |

Os **Campos** de uma entidade têm uma marca cada um, e **todos os seus campos**; um clique em um campo o mostra. Em uma
view, **Propriedade nova** abaixo deles adiciona uma que não é do domínio. Tudo é somente leitura até **Editar**;
**Salvar** altera só essa view ou esse role.

![O diagrama de um role](images/ide-role-diagram.png)

## O diagrama de um stage {#the-diagram-of-a-stage}

O ◇ de um stage no explorador (**infrastructure → out → stages**) abre **Stage nome**: o **Data Gateway** e, abaixo dele, cada source do stage na sua
ordem, com o seu dialeto, o seu mapping e as tabelas que vivem nele (nomeadas pelo seu mapping), e as tabelas cujas
leituras ou escritas ele recebe enquanto vivem em outro source (uma réplica para leitura). Um clique na seta de um
source mostra a sua condição abaixo, com as cores do editor; uma entidade que nenhum source recebe é indicada acima do
desenho.

As suas ferramentas estão na [barra](index.md#the-bar): **selecionar** e **mover**, o zoom e **ajustar**, o **outline**,
**Procurar uma entidade** (`*` e `+` filtram, como em [Diagramas](Diagrams.md#in-a-diagram)), e em **Visualização**, as
tabelas de cada source ou só o seu nome, e o gateway em cima ou à esquerda; e **reorganizar**. As caixas são arrastadas
para onde você quiser (várias selecionadas de uma vez). **Salvar** o guarda, como foi deixado, no
[workbench](Projects.md) (na primeira vez pede um nome, uma descrição e uma pasta; **Salvar como…** faz uma cópia); o ◇ do
seu stage então abre o salvo. **Exportar** o salva como uma imagem.

![O diagrama de um stage](images/ide-stage-diagram.png)

## Variáveis (.env) {#variables}

**infrastructure → out → variáveis (.env)**: a sua **Informação** e a sua **Lista (n)**, as variáveis do `.env` do
workspace, cada uma **definida** ou **não está no .env**, e onde é usada. Os seus valores nunca são mostrados. Com
`infrastructure.write`, **Valor novo** e **Definir**, **Remover**, e **Adicionar** uma nova; alterá-las recarrega o
esquema, sem reiniciar o gateway. Uma variável também pode vir da configuração ou do ambiente do gateway, que prevalece
sobre o `.env`, ou de [um arquivo da implantação](../data-gateway/Configuration.md#secrets), que prevalece sobre tudo e
não é alterado aqui.

![Variáveis](images/ide-schema-variables.png)

## Estado {#state}

**infrastructure → in → state → data** lista os arquivos de `data/` do workspace (os exports salvos ali, os dados dos stages): cada um abre
somente leitura, com as cores do seu tipo.

## Settings do gateway {#settings}

**Administração → Settings**, com a ação `settings` (o gateway 9.47.0), em seis abas:

- **Informação:** a sua versão, onde está a sua configuração, os seus esquemas, e o que espera o próximo início.
- **Config:** o `data-gateway.config.yaml`, com a pasta de cada esquema. É verificado antes de ser gravado. Precisa também
  de `roles`.
- **Repositório de configuração:** onde a [configuração é guardada](../data-gateway/Configuration.md#repository): o seu tipo, como se chega a ele, e se cada arquivo é guardado
  comprimido e criptografado. **Testar** diz se ele responde, e se a configuração está lá.
- **Vault:** onde os [valores das variáveis](../data-gateway/Configuration.md#vault) são procurados primeiro: o seu tipo, o seu endereço e como o gateway entra. **Testar** diz os nomes das
  suas variáveis, nunca os seus valores.
- **Persistência:** [onde a administração é guardada](Connections.md#persist); precisa de `roles` ou `persist`, não de
  `settings`.
- **Ações**, sobre todos os arquivos, os da administração e os de cada esquema. Precisam também de `roles`:

| Ação | O que faz |
| --- | --- |
| **Pull** | traz a configuração do repositório |
| **Push** | a envia ao repositório, em um commit |
| **Download** | um `.zip` com todos os arquivos |
| **Upload** | substitui a configuração por um `.zip` como esse, ou por um `data-gateway.config.yaml` |

Pull, push e upload mostram antes quais arquivos mudam; nada é gravado até ser confirmado. O que está e o que não está
nesses arquivos: [os settings do gateway](../data-gateway/Admin.md#settings).

As credenciais do repositório e do vault são escritas como variável (`$GIT_TOKEN`), nunca o seu valor. O que a implantação dá (`DATA_GATEWAY_REPOSITORY_*`,
`DATA_GATEWAY_VAULT_*`) aqui apenas se vê: cada aba diz qual dos dois é o caso. **Primeiro início de um gateway**, no final de ambas, tem essas variáveis escritas
com o que foi preenchido, para copiá-las à implantação de um [gateway sem arquivos](../data-gateway/Configuration.md#start-from-the-repository).

!!! note "Ainda não disponível"
    A aba **Vault**, os tipos de repositório diferentes de git, a sua compressão e criptografia, e o início a partir do repositório precisam de um gateway posterior ao
    9.52.2, que ainda não foi publicado.

![O repositório da configuração](images/ide-settings-repository.png)

![O vault](images/ide-settings-vault.png)

## Storages {#storages}

**Administração → Storages** tem onde o gateway guarda arquivos: uma pasta do seu host, um FTP ou um S3. Cada um tem as
suas abas:

| Aba | O que tem |
| --- | --- |
| **Informação** | o seu nome, onde fica, se criptografa, e os sources que o usam |
| **Conexão** | como é alcançado. **Testar** escreve um arquivo pequeno, o lê e o exclui, com o que está na tela: também antes de salvá-lo |
| **Paths** | os seus paths, cada um com onde fica, a sua compressão e a sua criptografia: como o storage, a própria ou nenhuma |
| **Compressão / Criptografia** | (gateway 9.48.0) o algoritmo que comprime, com o seu nível; as chaves públicas, a variável da chave de assinatura e se só se guarda o que é criptografado; `lambdaorm backup-keys` cria as chaves |

Em **Backups** de um source, **Destino…** só oferece estes storages, com os seus paths e uma pasta dentro, sem perguntar
como são alcançados, e se os backups desse source são criptografados e como são comprimidos.

## Variáveis do gateway {#gateway-variables}

**Administração → Segurança → Variáveis**, com a ação `settings`, lista as variáveis da configuração e as de cada esquema:
onde cada uma tem o seu valor (um arquivo da implantação, o ambiente, o `.env` do esquema, ou em lugar nenhum) e quando
mudou pela última vez. O valor nunca é mostrado.

Uma dada por um arquivo da implantação é alterada ali: os esquemas que a usam são carregados de novo sozinhos. Quando o
que a usa só é lido quando o gateway inicia, a página diz que ela espera. Veja [os segredos da
implantação](../data-gateway/Configuration.md#secrets).

## Código-fonte {#source-code}

**infrastructure → in → source code** lista o código gerado a partir do domínio, um nó para cada código em `src/`,
nomeado pela sua linguagem e, para um build do gateway, a sua pasta (`TypeScript · node`); os seus arquivos
abrem somente leitura. Cada nó tem ⤓ **Baixar como .zip**, ↻ **Gerar de novo** e 🗑 **Excluir** (com confirmação: os
seus arquivos se vão, também os repositórios escritos à mão).

**build** (o </> de **source code**, ou **build…** nas **Ações** do esquema; com `sourceCode.write`) pede:

- a linguagem: `node`, o código para o [cliente de Node.js](../clients/node/index.md) (as outras linguagens: `dgw
  build -l`);
- **O que gera**: o **modelo** (`-m`, reescrito) e os **repositórios** (`-r`; um que já existe fica), pelo menos um;
- depois **Baixar .zip**, ou **Gravar em src/ do workspace**, que lista os arquivos criados e atualizados.

## Novo esquema, remover um esquema {#new-schema-remove-a-schema}

Com `schema.admin`, o **+** da barra → **Novo esquema** abre uma aba com os seus passos:

| Passo | O que pede |
| --- | --- |
| **Esquema** | a sua **Rota** (`sales/v1`), o seu **Nome** e a sua **Descrição** |
| **Partir de** | **Um banco de dados ou um produto conhecido**, **Uma cópia de outro esquema** ou **Vazio** |
| **Source** | só para o primeiro: os passos do [assistente de um source novo](SourceWizard.md), até a sua revisão |
| **Resumo** | o que foi criado: o seu estado, as suas entidades, sources, stages, vistas e variáveis. **Abrir o esquema** abre a sua aba |

O esquema é criado com **Criar e continuar**, antes do seu source: **Mais tarde** deixa o source para outro momento, e o resumo oferece adicioná-lo.
Um gateway cujo esquema está na raiz (`/`) serve só esse.

![Um esquema novo: de onde parte](images/ide-schema-wizard.png)

![O resumo do esquema novo](images/ide-schema-wizard-summary.png)

**Excluir**, na barra, de um esquema (ou o 🗑 de um esquema que não iniciou) o remove, depois de digitar a sua
rota: o seu workspace vai para `.trash` do volume, nada é apagado, e as suas abas se fecham.
