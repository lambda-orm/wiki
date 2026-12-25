# Explorador {#explorer}

À esquerda, as conexões e os esquemas de cada uma: sua application, seu domain, sua infrastructure e o que está salvo
no seu workbench. É onde tudo começa: um clique abre uma entidade, uma consulta, um diagrama ou um formulário em uma
aba à direita.

## Sua árvore {#its-tree}

```text
northwind  http://data-gateway:9090         ⟳
├─ Administração                            Usuários · Segurança · Atividade · Observabilidade · Persistência · AI · Endpoints
└─ Esquemas                                 a lista deles; importação e exportação do seu workbench
   └─ northwind  default · default          sua aba: view, papel, stage, histórico, ações   ⟳
      ├─ application                        seu YAML; seus projetos             (application.read)
      │  └─ storefront                      um projeto: suas pastas e elementos
      │     ├─ catalog                      uma pasta
      │     │  └─ ƒ catalog.discount        uma função, pelo nome com que é chamada
      │     ├─ customersOf                  uma consulta
      │     └─ onOrder                      um listener
      ├─ domain                             Informação · Config (seu YAML) · Diagrama
      │  ├─ Abstratas                       as entidades abstratas que as outras estendem
      │  ├─ Entidades                       filtro · cada entidade: Propriedades (n), Relações (n)
      │  └─ Enums
      ├─ infrastructure
      │  ├─ in
      │  │  ├─ views                        cada view: Entidades, Roles         (infrastructure.read)
      │  │  ├─ source code                  o código gerado, por linguagem      (sourceCode.read)
      │  │  │  └─ TypeScript · node         ⤓ .zip · ↻ gerar de novo · 🗑 excluir
      │  │  └─ state                                                            (state.read)
      │  │     └─ data                      os arquivos de data/
      │  └─ out
      │     ├─ config                       lambdaORM.yaml, projects/…, views/… (config.read)
      │     ├─ mappings                                                         (infrastructure.read)
      │     ├─ sources
      │     ├─ stages                       cada stage: ◇ o seu diagrama
      │     └─ variáveis (.env)
      └─ workbench                          projetos, pastas, consultas, scripts, diagramas e painéis
```

![O explorador](images/ide-explorer.png)

Cada conexão é uma árvore: sua **Administração** ([Conexões](Connections.md#administration)) e seus **Esquemas**. Um
esquema tem quatro nós, em minúsculas como o λORM os nomeia: **application**, **domain**, **infrastructure** e
**workbench**. **infrastructure** tem dois: **in** (views, source code, state) e **out** (config, mappings, sources,
stages, variáveis).

Ao lado de cada esquema, o papel do λORM e o stage com que a sessão trabalha ali (`crm.company · default`), escolhidos
na sua [aba](Administration.md#the-schema-tab); escolher outro lê de novo a árvore do esquema, como esse papel a vê. O
que precisa de uma permissão não aparece sem ela: só com `read`, um esquema tem o seu **domain** e o seu **workbench**.

**Criar.** O **+** da [barra](index.md#the-bar) cria qualquer coisa, no esquema da aba ativa. Os nós que contêm elementos
(**application**, um projeto, **Entidades**, **mappings**, **sources**, **workbench**…) também têm um **+**, quando o
ponteiro está sobre eles, para criar um ali. O **+** de **sources** abre o [assistente de um source
novo](SourceWizard.md).

**Um nó com formulário que se expande** (um esquema, seu domain, uma entidade, uma view, um projeto, um nó da
administração com página): um clique no seu nome abre o seu formulário, e só a sua seta o expande ou recolhe.

| Linha | Um clique | Seus botões |
| --- | --- | --- |
| uma conexão | o seu nome abre a sua página ([Conexões](Connections.md)) | ⟳ a lê de novo |
| **Administração** | expande o que sua credencial pode administrar do gateway ([Conexões](Connections.md#administration)) | |
| **Esquemas** | abre a [lista dos esquemas](Administration.md#the-schemas); sua seta o expande | |
| um esquema | abre a sua [aba](Administration.md#the-schema-tab); sua seta o expande | ⟳ o lê de novo |
| **application** | abre a application: **Informação** e **Config** ([Aplicação](Application.md)); sua seta expande os seus projetos | **+** um projeto novo |
| um projeto | abre o seu arquivo (ou a application, quando o projeto está escrito no `lambdaORM.yaml`); sua seta o expande | **+** uma pasta ou um elemento |
| uma pasta de um projeto | a expande | **+** uma pasta ou um elemento |
| uma consulta, um script, um listener, uma tarefa, uma função | abre o seu [formulário](Application.md#forms); uma consulta, um script e uma função aparecem pelo nome com que são chamados (`catalog.discount`) | |
| **domain** | abre o domínio: **Informação**, **Config** (seu YAML, somente leitura) e **Diagrama** ([Diagramas](Diagrams.md#the-diagram-of-the-domain)); sua seta o expande | |
| uma entidade | abre a sua [vista](Entities.md); sua seta a expande | |
| uma entidade abstrata (**Abstratas**) | abre sua vista, como a de uma entidade ([Entidades](Entities.md#abstract)) | |
| uma propriedade de uma entidade | nada: **PK** ou **FK** quando é uma chave, o ícone do seu tipo (o tipo inteiro na sua dica) e o seu nome, em negrito para a chave primária | |
| uma relação de uma entidade | abre a entidade que ela alcança (`customer → Customers · N — 1`) | ↗ abri-la |
| uma view, um papel de uma view | abre o seu formulário ([Administração](Administration.md#views-and-roles)) | |
| uma entidade de uma view | abre a entidade; um padrão (`Case*`) só diz o que inclui | |
| um código de **source code** | expande os seus arquivos | ⤓, ↻, 🗑 ([Administração](Administration.md#source-code)) |
| um arquivo de **data** ou de um código | o abre, somente leitura | |
| **config** | expande o `lambdaORM.yaml` e o arquivo de cada projeto e view que tem um; cada um abre no seu editor ([Administração](Administration.md#the-yaml)) | |
| um mapping | abre a sua vista ([Administração](Administration.md#mappings)) | |
| um source | abre a sua [vista](Sources.md); um ícone marca o que ainda não tem conexão | |
| um stage | abre a sua vista ([Administração](Administration.md#stages)) | ◇ o seu [diagrama](Administration.md#the-diagram-of-a-stage) |
| um enum | abre o seu formulário ([Administração](Administration.md#forms)) | |
| **variáveis (.env)** | as abre ([Administração](Administration.md#variables)) | |
| uma pasta, uma consulta, um script, um diagrama, um painel de **workbench** | o abre ([Workbench](Projects.md)); arrastado, muda para outra pasta | **+** em uma pasta, ✎ editar, 🗑 excluir |

Um esquema que não iniciou aparece esmaecido, com o seu estado e o seu motivo (ou `A gateway não informa o motivo: veja o
log.`), o seu **lambdaORM.yaml** para corrigi-lo e, com `schema.admin`, 🗑 para removê-lo; um cuja versão nova não iniciou
mostra ⚠ enquanto a anterior atende. Um esquema cuja configuração tem um erro abre assim mesmo: o elemento com o erro é
marcado com ⚠, e também os nós acima dele; o seu formulário diz o que está errado na parte onde está, para corrigi-lo
dali.

**Atualizar.** Os esquemas são lidos de novo sozinhos, e na hora quando o gateway anuncia uma mudança. ⟳ lê de novo o
que mudou em outro lugar (por outra IDE, pela CLI, por alguém editando os arquivos): em uma conexão, seus esquemas, seus
domínios e o que está salvo; em um esquema, só ele.

## O filtro das entidades {#the-filter-of-the-entities}

A caixa sobre as entidades (`Filtrar: entidade, propriedade, Entidade.campo`) mantém aquelas cujo nome, ou o nome de
uma das suas propriedades ou relações, contém o texto: `21 de 192`, ou `Nada corresponde`. As propriedades e relações
que corresponderam aparecem sob a sua entidade, mesmo recolhida. `Orders.customer` procura a relação `customer` de
`Orders`. Escape o limpa.

## Teclado {#keyboard}

| Tecla | Faz |
| --- | --- |
| Tab | move entre as linhas |
| → / ← | expande / recolhe |
| Enter | abre a linha (ou a expande) |

## Sua largura {#its-width}

Arraste a sua borda para mudar a largura (entre 180 e 720 px); um duplo clique na borda a ajusta aos nomes. Pelo
teclado, na borda: ← e → a mudam em 20 px (com Shift, 60), Enter a ajusta. O botão ◫ da barra o oculta e o
mostra. A largura é lembrada.

## As abas {#the-tabs}

| Aba | Aberta a partir de | Título |
| --- | --- | --- |
| uma consulta, um script | o **+** da barra, **Consultar** de uma entidade, um salvo, o assistente | o nome que lhe foi dado, ou a entidade |
| uma entidade | uma linha de uma entidade | o seu nome |
| um diagrama, um painel | um salvo, o **+** | o seu nome |
| o domínio | um clique em **domain** | `Domínio (YAML)` e o seu esquema |
| um elemento de um projeto, o arquivo de um projeto | a sua linha | `storefront.customersOf`, `storefront.yaml` |
| os esquemas, um esquema | **Esquemas**, uma linha de um esquema | `Esquemas`, `Esquema northwind` |
| o seu YAML, um elemento, um diagrama de stage | as linhas da [administração](Administration.md) | `lambdaORM.yaml`, `Orders`, `Stage default`… |
| um source novo | o **+** → **source** | `Novo source · northwind` |
| um arquivo | um arquivo de data ou de um código | o seu nome |
| uma conexão, uma página da administração, as preferências | a conexão, sua administração, o menu | `Conexão: northwind`, `Sessões · northwind`, `Preferências`… |

- **×** fecha uma aba; até 20 abas. Um clique direito em uma aba: **Fechar**, **Fechar os outros**, **Fechar todos**.
- O que se abre abre na **última aba escolhida** (**Query**, **Config**, **Diagrama**…), quando a tem.
- Um **•** depois do título marca alterações não salvas; **Salvar tudo**, na barra, as salva.
- Com várias conexões, o título diz qual: `Orders · production`.

**Onde estava.** As abas abertas (com o texto de cada consulta como foi digitado, e os diagramas ainda não salvos), a
ativa e o que estava expandido no explorador são guardados: um recarregamento, ou o dia seguinte, começa onde estava. O
assistente de um source novo é a exceção: não é guardado.
