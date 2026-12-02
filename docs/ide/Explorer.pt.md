# Explorador {#explorer}

À esquerda, as conexões e os esquemas de cada uma: seus metadados, seu estado, seu código-fonte e o que está salvo
neles. É onde tudo começa: um clique abre uma entidade, uma consulta, um diagrama ou um formulário em uma aba à
direita.

## Sua árvore {#its-tree}

```text
λORM Data Gateway ▾   Conexões 1            ⟳ · + Nova conexão
northwind  http://data-gateway:9090         ⟳ Atualizar
├─ Administração                            Usuários · Segurança · Atividade · Observabilidade · Persistência · Ferramentas
└─ Esquemas                                 Novo esquema · Exportar · Importar
└─ /  crm.company · default                 sua aba: view, stage, comandos, informações, histórico   ⟳
   ├─ Metadados
   │  ├─ config                             o lambdaORM.yaml                    (config.read)
   │  ├─ domain                             o domínio como YAML, somente leitura
   │  │  ├─ Abstratas  +                    as entidades abstratas que as outras estendem
   │  │  ├─ Entidades  +                    filtro · cada entidade: Propriedades (n), Relações (n)
   │  │  └─ Enums  +
   │  ├─ application                        suas tarefas de início e listeners  (application.read)
   │  └─ infrastructure                                                         (infrastructure.read)
   │     ├─ Mappings  +
   │     ├─ Sources  +
   │     ├─ Stages  +                       cada stage: ◇ o seu diagrama
   │     ├─ Views  +                        cada view: Entidades, Roles  +
   │     └─ Variáveis (.env)
   ├─ Estado                                                                    (state.read)
   │  └─ data                               os arquivos de data/
   ├─ Código-fonte  </>                     o código gerado, por linguagem      (sourceCode.read)
   │  └─ TypeScript · node                  ⤓ .zip · ↻ gerar de novo · 🗑 excluir
   └─ Workbench  +                          projetos, pastas, consultas e diagramas
```

![O explorador](images/ide-explorer.png)

Cada conexão é uma árvore: sua **Administração** ([Conexões](Connections.md#administration)) e seus **Esquemas**. Ao
lado de cada esquema, o papel do λORM e o stage com que a sessão trabalha ali (`crm.company · default`, data-gateway
6.0), escolhidos na sua [aba](Administration.md#the-schema-tab); escolher outro lê de novo a árvore do esquema, como
esse papel a vê. As **Abstratas** de um domínio vêm primeiro, por nome: desde a IDE 1.6.0 são lidas do domínio que o
gateway dá (`domain.abstracts`, data-gateway 6.0), só com `read`; com um gateway mais antigo, do `lambdaORM.yaml`, com
`domain.read`. Seu **+** abre uma entidade nova que começa abstrata. O que precisa de uma permissão não aparece sem
ela: só com `read`, um esquema tem os seus **Metadados → domain** e o seu **Workbench**. O **+** de **Abstratas**,
**Entidades** e **Enums** (com `domain.write`), e de **Mappings**, **Sources**, **Stages**, **Views** e dos **Roles**
de uma view (com `infrastructure.write`) abre o formulário de um novo ([Administração](Administration.md#forms)).

**Um nó com formulário que se expande** (um esquema, seu domain, uma entidade, uma view, um nó da administração com
página): um clique no seu nome abre o seu formulário, e só a sua seta o expande ou recolhe. Um duplo clique também o
abre.

| Linha | Um clique | Seus botões |
| --- | --- | --- |
| uma conexão | o seu nome abre a sua página ([Conexões](Connections.md)) | ⟳ atualizar |
| **Administração** | expande o que sua credencial pode administrar do gateway ([Conexões](Connections.md#administration)) | |
| um esquema | abre a sua aba ([Administração](Administration.md#the-schema-tab)); sua seta o expande | ⟳ atualizá-lo |
| **config** | abre o `lambdaORM.yaml` ([Administração](Administration.md#the-yaml)) | |
| **domain** | abre o domínio como YAML (só o domínio: nunca as sources, as conexões ou o resto da configuração); sua seta o expande | |
| uma entidade | abre a sua [vista](Entities.md); sua seta a expande | |
| uma entidade abstrata (**Abstratas**) | abre sua vista, como a de uma entidade ([Entidades](Entities.md#abstract)); sua seta a expande (suas propriedades e relações) | |
| uma propriedade de uma entidade | nada: o seu nome, em negrito para a chave primária, e o seu tipo | |
| uma relação de uma entidade | abre a entidade que ela alcança (`customer → Customers · N — 1`) | ↗ abri-la |
| um source | abre a sua [vista](Sources.md) (antes da IDE 1.8.0, o seu formulário) | |
| um enum, um mapping, um stage | abre o seu formulário ([Administração](Administration.md#forms)) | um stage: ◇ o seu [diagrama](Administration.md#the-diagram-of-a-stage) |
| uma view | abre o seu formulário ([Administração](Administration.md#views-and-roles)); sua seta expande suas **Entidades** e **Roles** | |
| uma entidade de uma view | abre a entidade (um nome do domínio); um padrão (`Case*`) só diz o que inclui | |
| um role de uma view | abre o seu formulário ([Administração](Administration.md#views-and-roles)) | |
| **application**, **Variáveis (.env)** | o abre ([Administração](Administration.md)) | |
| um arquivo de **data** ou de um código | o abre, somente leitura | |
| um código de **Código-fonte** | expande os seus arquivos | ⤓, ↻, 🗑 ([Administração](Administration.md#source-code)) |
| uma pasta, uma consulta, um diagrama | o abre ([Workbench](Projects.md)) | **+** em uma pasta, ✎ editar, 🗑 excluir |

Um esquema que não iniciou aparece esmaecido, com o seu estado e o seu motivo (ou `A gateway não informa o motivo: veja
o log.`), o seu **config** para corrigi-lo e, com `schema.admin`, 🗑 para removê-lo; um cuja versão nova não iniciou
mostra ⚠ enquanto a anterior atende.

**Atualizar.** Os esquemas são lidos de novo sozinhos, e na hora quando o gateway anuncia uma mudança. ⟳ lê de novo o
que mudou em outro lugar (por outra IDE, pela CLI, por alguém editando os arquivos): na raiz, todas as conexões; em uma
conexão, seus esquemas, seus domínios e o que está salvo; em um esquema, só ele.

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
teclado, na borda: ← e → a mudam em 20 px (com Shift, 60), Enter a ajusta. O botão ◫ à esquerda das abas o oculta e o
mostra. A largura é lembrada.

## As abas {#the-tabs}

| Aba | Aberta a partir de | Título |
| --- | --- | --- |
| uma consulta | **+** das abas, **Consultar** de uma entidade, uma consulta salva, o assistente | `Consulta 1`, a entidade, o nome da consulta salva |
| uma entidade | uma linha de uma entidade | o seu nome |
| um diagrama | um diagrama salvo | o seu nome |
| o domínio | duplo clique em **domain** | `Domínio (YAML) /` |
| um esquema | uma linha de um esquema | `Esquema /` |
| o seu YAML, um elemento, um diagrama de stage | as linhas da [administração](Administration.md) | `lambdaORM.yaml /`, `Orders`, `Novo em Entidades`, `Stage default`… |
| um arquivo | um arquivo de data ou de um código | o seu nome |
| uma conexão, as preferências, as ferramentas | a conexão, o menu | `Conexão: northwind`, `Preferências`, `REST API · northwind`… |

- **+** abre uma aba de consulta na conexão da aba ativa, no seu primeiro esquema que está pronto; **×** fecha uma aba;
  até 20 abas.
- Um clique direito em uma aba, ou **⋯** no fim da barra: **Fechar**, **Fechar os outros**, **Fechar todos**.
- Um **•** depois do título marca alterações não salvas.
- Com várias conexões, o título diz qual: `Orders · production`.
- Sem nenhuma aba aberta: `Abra uma consulta, uma entidade ou um diagrama no explorador, ou comece uma consulta com +.`

**Onde estava.** As abas abertas (com o texto de cada consulta como foi digitado, e os diagramas ainda não salvos), a
ativa e o que estava expandido no explorador são guardados no navegador: um recarregamento, ou o dia seguinte, começa
onde estava.
