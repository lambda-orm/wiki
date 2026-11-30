# Administração {#administration}

Pela porta `management`, uma credencial com as permissões de administração edita os esquemas a partir da IDE: o seu
`lambdaORM.yaml` como YAML ou como formulários, as variáveis das suas conexões, os comandos da CLI sobre os seus
stages (push, pull, import…), o código do seu domínio, e novos esquemas. É a forma de modelar um esquema e aplicá-lo
aos bancos de dados sem um terminal nem um deploy. O que o gateway faz com cada alteração está explicado em
[Administração](../data-gateway/Admin.md).

Desde a IDE 1.6.0 (data-gateway 6.0) as permissões de administração vão por seção do esquema, cada uma para ler e para
escrever; um `.write` dá também o seu `.read`. Uma credencial com algum `.read` vê o esquema na administração. São
ações dos papéis de um esquema; `schema.admin` é dos papéis de administração
([Conexões](Connections.md#roles), [Segurança](../data-gateway/Security.md#roles)):

| Permissão | Permite, na IDE |
| --- | --- |
| `config.read` | a linha **config** do explorador (o `lambdaORM.yaml` inteiro, sem segredos); as **Informações** e o **Histórico** de um esquema |
| `config.write` | **Editar** no YAML e nas **Informações**; **pull**, **introspect** e **incorporate** |
| `domain.read` / `domain.write` | os formulários das entidades, abstratas e enums; com write, o seu **+**, **Editar**, **Renomear** e **Remover** |
| `infrastructure.read` / `infrastructure.write` | a linha **infrastructure**: mappings, sources, stages, views e os seus roles, **Variáveis (.env)**; com write, o seu **+**, **Editar**, **Renomear** e **Remover**, e os valores das variáveis |
| `application.read` / `application.write` | a linha **application**; com write, o seu **Editar** |
| `state.read` | a linha **Estado** (os arquivos de `data/`) |
| `sourceCode.read` / `sourceCode.write` | a linha **Código-fonte**; com write, **build**, e gerar de novo ou excluir um código |
| `ddl` | **push**, **drop**, **migrate** (e **incorporate**, com `config.write` e `stage.import`) |
| `stage.import` | **import**, **seed**, **incorporate** |
| `workbench.write` | **export → data/**; salvar no [workbench](Projects.md) do gateway |
| `schema.admin` | **Novo esquema**, **Remover** um esquema |

Antes da IDE 1.6.0 eram `schemaRead`, `schemaWrite`, `schemaAdmin`, `build`, `stageImport`, `stageExport`,
`workbenchWrite` e `sessionAdmin` (agora `stage.export`, `session.admin`…); um gateway 6.0 não inicia com os nomes
antigos na sua configuração.

Os esquemas são lidos de novo a cada 5 segundos (a cada 60 enquanto chegam os eventos do gateway): um adicionado,
removido ou recarregado aparece sem recarregar a página, e uma versão nova que não iniciou mostra ⚠ com o seu motivo
enquanto a anterior atende. Uma alteração feita por outra pessoa é anunciada com quem a fez e **Atualizar**
([Sessões](Connections.md#sessions)).

## A aba do esquema {#the-schema-tab}

Um clique em um esquema abre **Esquema nome**: uma barra de ferramentas com a **View**, o **Stage** e os comandos,
depois as suas **Informações**, o seu **Histórico** e os **Últimos comandos**.

**View** e **Stage** (data-gateway 6.0) escolhem com o que esta sessão trabalha no esquema: um dos papéis do λORM da
credencial ali (`view.role`, por nome; o primeiro quando nenhum é escolhido) e um stage desse papel (o primeiro, por
padrão). A escolha fica na sessão da IDE e vale para tudo o que ela pede ao esquema: as consultas, o domínio, os
comandos. Escolher um lê de novo a árvore do esquema, como esse papel a vê, e o explorador o mostra ao lado do esquema
(`crm.company · default`). Veja [escolher a view e o role](../schema/Roles.md) e
[papéis](../data-gateway/Security.md#roles).

Os comandos são ícones; o ponteiro sobre um diz o que ele faz. Um comando que a credencial não pode executar fica
desativado.

| Comando | O que faz | Antes de executar |
| --- | --- | --- |
| **fetch** | compara o modelo com os bancos de dados do stage | executa na hora: `Sem diferenças: os bancos estão de acordo com o modelo` |
| **export** | os dados do stage, para baixar (`northwind-default.json`, **Baixar**) | executa na hora |
| **export → data/** | os dados do stage, para `data/` do workspace | executa na hora |
| **import…** | um arquivo exportado no stage | pede o arquivo, depois mostra as linhas que vai gravar |
| **push…** | aplica o modelo aos bancos de dados (cria e altera tabelas) | mostra as sentenças, por source, e as que podem perder dados (data-gateway 4.1.0) |
| **pull…** | traz os bancos de dados para o modelo | mostra como o `lambdaORM.yaml` vai mudar |
| **drop…** | remove as tabelas do stage | mostra as sentenças; você digita o nome do stage para confirmar |
| **introspect…** | cria uma entidade a partir de um arquivo de dados | pede o arquivo e a entidade, depois mostra como o `lambdaORM.yaml` vai mudar |
| **incorporate…** | cria uma entidade a partir de um arquivo de dados e importa as suas linhas | pede o arquivo e a entidade, depois mostra a alteração e as linhas |
| **build…** | gera o código do domínio ([abaixo](#source-code)) | a linguagem e o que gera |
| **migrations** | o histórico das migrations do stage (data-gateway 4.1.0): versão, source, aplicada ou desfeita, quando e quem; **voltar aqui** em uma versão aplicada executa **migrate** | executa na hora |
| **migrate…** | volta a uma versão: o desfazer de cada migration posterior | mostra as sentenças do desfazer, por migration |
| **seed…** | insere as linhas dos arquivos de seed do stage que ainda não estão lá (data-gateway 4.1.0) | mostra os seus arquivos |
| **version** | as versões do λORM no gateway | executa na hora |

Para executar um comando que mostra antes o que vai fazer:

1. Escolha o **Stage** (e a **View**, quando a credencial tem vários papéis ali).
2. Clique no comando (e, para import, introspect e incorporate, escolha o arquivo e **Ver o que vai fazer**).
3. Leia a prévia: as sentenças por source, a alteração do `lambdaORM.yaml` (`+3 −0 linhas`) ou as linhas de cada
   entidade. Push e drop têm **continuar se uma sentença falhar (tryAllCan)**; drop pede o nome do stage. Quando
   push ou migrate alteraria algo que pode perder dados, a prévia o lista e só executa depois de marcar **aplicar também
   as alterações que podem perder dados**.
4. **Executar push** (vermelho) executa exatamente isso; **Cancelar** não.

Cada comando roda como um job: o seu estado (**em andamento**, **concluído**, **falhou**) e o seu resultado aparecem
abaixo dele, e **Últimos comandos** os lista com o stage, a credencial e quando (um clique mostra um de novo).

![A prévia do push](images/ide-schema-push.png)

**Informações** tem o **Nome**, a **Descrição** e a **Versão** do esquema (as chaves no topo do seu
`lambdaORM.yaml`), com **Editar** e, com `schema.admin`, **Remover** ([abaixo](#new-schema-remove-a-schema)).

## Histórico {#history}

O **Histórico** da aba do esquema (recolhido) lista as suas alterações, as mais novas primeiro: **Quando**, **Quem** (a
credencial e o seu cliente: a IDE, a CLI, o gateway) e **O quê** (`schema set`, `ddl push`…). Um clique em uma
alteração mostra as suas **Alterações** (`+` adicionado, `-` removido, `~` substituído), o elemento **Antes** e
**Depois**, e os arquivos de DDL que um push gravou. **Alterações anteriores** lê mais. Cada entidade tem o seu na sua
aba **Histórico** ([Entidades](Entities.md#history)). O gateway o guarda desde o data-gateway 4.1.0.

![O histórico de um esquema](images/ide-schema-history.png)

## O YAML {#the-yaml}

**config** abre o `lambdaORM.yaml` do esquema em um editor que o verifica enquanto você digita (`3 erros`,
`2 avisos`, `Válido`), com as sugestões do seu esquema. **Editar**, depois **Salvar** (Ctrl+S): `Salvo: a gateway
recarrega o esquema`; **Cancelar** descarta as alterações. Um esquema com erros não é salvo. Os segredos nunca são
mostrados: as conexões estão nas variáveis ([abaixo](#variables)).

Se outra pessoa salvou uma versão nova enquanto você editava, as duas são mostradas lado a lado, **Na gateway** e
**O seu**, com quem a alterou e quando: **Salvar o meu por cima**, ou **Usar o da gateway**.

![O YAML do esquema](images/ide-schema-yaml.png)

## Formulários {#forms}

Cada elemento do esquema tem o seu próprio formulário, na sua própria aba: uma entidade, um enum, uma source, um
mapping, um stage, uma view, um role. Ele abre somente leitura, com **Editar** → **Salvar** ou **Cancelar**;
**Renomear**; **Remover** (antes, diz o que o usa: `Customers é usado por: …`); **Ajuda**, que abre a página desta wiki
sobre esse elemento, no idioma da IDE. O **+** de **Entidades**, **Enums**, **Sources**, **Mappings**, **Stages**,
**Views** e dos **Roles** de uma view no explorador abre um novo (`Novo em Entidades`). Salvar altera só esse elemento, e mantém os comentários
do arquivo. Se outra pessoa alterou o elemento enquanto isso, o formulário diz quem e mostra o que ele tem agora.

| Formulário | Campos |
| --- | --- |
| **Entidade** | extends, abstract, view, primaryKey, uniqueKey; depois as abas **Propriedades** (name, type, length, required, autoIncrement, default, enum, expressions), **Relações** (name, type, from, entity, to, target, weak), **Índices** (name, fields) e **Restrições** (message, condition), cada uma com quantos tem |
| **Enum** | os seus valores (name, value) |
| **Source** | dialect (PostgreSQL, MySQL, MariaDB, SqlServer, Oracle, MongoDB, SQLjs), mapping, connection (`${NORTHWIND_DB}`) |
| **Mapping** | extends; o nome de cada entidade no banco de dados |
| **Stage** | as suas sources em ordem, cada uma com uma condição: a primeira cuja condição é verdadeira fica com a sentença; uma última sem condição fica com o resto |
| **View** | pii (mask, hash, exclude); as suas entidades e propriedades ([abaixo](#views-and-roles)) |
| **Role** | extends (outro role da view); o que lê e escreve de cada entidade e propriedade ([abaixo](#views-and-roles)) |

![O formulário de uma entidade](images/ide-schema-entity.png)

As **expressões** de uma propriedade (`readExp`, `writeExp`, `readValue`, `writeValue`) e a **condição** de uma
restrição são editadas sob a sua tabela, cada uma em um editor com as propriedades da entidade e as funções como
sugestões ([Entidades](Entities.md#properties)).

Em um stage, ✎ edita a condição de uma source no seu próprio diálogo: uma expressão (`entity.in(["Products","Orders"])
&& read`) com sugestões (Ctrl+Espaço), verificada pelo gateway enquanto você digita, e as **Variáveis da sentença** para
inserir com um clique; **Aplicar** a mantém. ↑ e ↓ mudam a ordem das sources, × tira uma, **Adicionar source**
adiciona uma.

![Um stage](images/ide-schema-stage.png)

**application** é editado como YAML (as suas tarefas de início e listeners).

## Views e roles {#views-and-roles}

**infrastructure → Views** lista as [views](../schema/Views.md) do esquema, cada uma com as suas **Entidades** (como a
view as lista: um nome, um padrão com `*`, `+ childs`, `· filter`) e os seus **Roles** ([roles](../schema/Roles.md)).
Um clique no nome de uma view ou de um role abre o seu formulário; a sua seta o expande.

O formulário de uma view e o de um role têm duas abas: **Diagrama** (a primeira) e **Entidades (n)**.

- **Diagrama**: as entidades da view ou do role como caixas, com uma marca em cada propriedade (as que tem); o **+**
  de uma caixa adiciona as suas entidades relacionadas (em uma view, os seus childs de uma vez), o seu **×** a tira;
  **Adicionar uma entidade** adiciona uma do domínio. Ocupa o espaço da aba. As entidades que um padrão (`Case*`) ou os
  `childs` de outra trazem também são desenhadas, com uma borda tracejada e o que as traz no seu cabeçalho; só um
  padrão que não encontra nenhuma entidade é listado à parte. As linhas não mostram tipos: uma propriedade tem
  `readExp` ao lado quando tem um, e o cabeçalho de cada entidade diz o que a view ou o role diz dela: um role
  `write`, `readExp`, `writeExp`; uma view `filter`.
- **Entidades (n)**: o mesmo como lista: **name**, depois em uma view **childs** e **filter**, em um role **read**,
  **write**, **readExp** e **writeExp**, e **Campos** (`todos os seus campos`, ou os que tem). **Adicionar uma
  entidade** aceita um nome do domínio ou um padrão (`Customer*`).

Um clique em uma entidade (o seu cabeçalho, a sua linha) ou em uma propriedade a mostra à direita, em uma grade de
propriedades (**O escolhido**): **»** a recolhe, **«** a abre de novo, e a sua borda esquerda é arrastada para mudar a
largura (ou as setas, na borda). O que tem:

| | Uma entidade | Uma propriedade |
| --- | --- | --- |
| **View** | **childs**, **filter** (uma expressão sobre `p`); os seus **Campos**; **+ childs (n)**; **Tirá-la da vista** | **incluída**; quando incluída, **readExp** (uma máscara); quando não, **default** (o que um insert grava); uma propriedade que não é do domínio é **nova**: o seu **type**, **length**, **description** e **readExp** (calculado a partir das outras), com **Remover** |
| **Role** | **read**, **write**, **readExp**, **writeExp** (as linhas que lê e escreve); os seus **Campos**; **+ childs (n)**; **Tirá-la do papel** | **o vê**, **read**, **write**, **readExp** (a máscara deste role, implica read), **writeExp** (as linhas em que a escreve, implica write) |

Os **Campos** de uma entidade têm uma marca cada um, e **todos os seus campos**; um clique em um campo o mostra. Em uma
view, **Propriedade nova** abaixo deles adiciona uma que não é do domínio. Tudo é somente leitura até **Editar**;
**Salvar** altera só essa view ou esse role. O `readExp` e o `writeExp` de uma propriedade de um role precisam do
λORM 5 (data-gateway 6.0).

## O diagrama de um stage {#the-diagram-of-a-stage}

O ◇ de um stage no explorador abre **Stage nome**: o **Data Gateway** e, abaixo dele, cada source do stage na sua
ordem, com o seu dialeto, o seu mapping e as tabelas que vivem nela (nomeadas pelo seu mapping), e as tabelas cujas
leituras ou escritas ela recebe enquanto vivem em outra source (uma réplica para leitura). Um clique na seta de uma
source mostra a sua condição abaixo, com as cores do editor; uma entidade que nenhuma source recebe é indicada acima do
desenho.

Sua barra: as ferramentas **selecionar** e **mover**, o zoom e **ajustar**, o **outline**, **Procurar uma entidade** (com
autocompletar; `*` e `+` filtram, como em [Diagramas](Diagrams.md#in-a-diagram)), **mostrar** (as tabelas de cada
source, ou só o nome de cada source), o gateway em cima ou à esquerda, e **reorganizar**. As caixas são
arrastadas para onde você quiser (várias selecionadas de uma vez). **Salvar** o guarda, como foi deixado, no
[workbench](Projects.md) (na primeira vez pede um nome, uma descrição e uma pasta; **Salvar como…** faz uma cópia); o
◇ do seu stage então abre o salvo. Precisa do data-gateway 4.1.0 ou posterior.

![O diagrama de um stage](images/ide-stage-diagram.png)

## Variáveis (.env) {#variables}

**infrastructure → Variáveis (.env)**: as variáveis do `.env` do workspace, cada uma **definida** ou **não está no
.env**, e onde é usada. Os seus valores nunca são mostrados. Com `infrastructure.write`, **Valor novo** e **Definir**,
**Remover**, e **Adicionar** uma nova; alterá-las recarrega o esquema. Uma variável também pode vir da configuração ou
do ambiente do gateway.

![Variáveis](images/ide-schema-variables.png)

## Estado {#state}

**Estado → data** lista os arquivos de `data/` do workspace (os exports salvos ali, os dados dos stages): cada um abre
somente leitura, com as cores do seu tipo.

## Código-fonte {#source-code}

**Código-fonte** lista o código gerado a partir do domínio, um nó para cada código em `src/`, nomeado pela sua
linguagem e, para um build do gateway, a sua pasta (`TypeScript · node`, `TypeScript · client-node`); os seus arquivos
abrem somente leitura. Cada nó tem ⤓ **Baixar como .zip**, ↻ **Gerar de novo** e 🗑 **Excluir** (com confirmação: os
seus arquivos se vão, também os repositórios escritos à mão).

**build** (o </> de **Código-fonte**, ou **build…** na aba do esquema; com `sourceCode.write`) pede:

- a linguagem: `node` (`@lambdaorm/lib`) ou `client-node` (`@lambdaorm/client`);
- **O que gera**: o **modelo** (`-m`, reescrito) e os **repositórios** (`-r`; um que já existe fica), pelo menos um;
- depois **Baixar .zip**, ou **Gravar em src/ do workspace**, que lista os arquivos criados e atualizados.

## Novo esquema, remover um esquema {#new-schema-remove-a-schema}

Com `schema.admin`, **Novo esquema** (no cabeçalho de **Esquemas**): a sua **Rota** (`sales/v1`), **Nome** e
**Descrição**, partindo de **um esquema vazio** ou de **uma cópia de** outro: `Esquema sales/v1 criado: inicia em um
momento`. Um gateway cujo esquema está na raiz (`/`) serve só esse.

**Remover** nas **Informações** de um esquema (ou o 🗑 de um esquema que não iniciou) o remove, depois de digitar a sua
rota: o seu workspace vai para `.trash` do volume, nada é apagado, e as suas abas se fecham.
