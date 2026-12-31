# Workbench {#workbench}

O que você guarda de um esquema, sob **workbench** no [explorador](Explorer.md): projetos, pastas, consultas,
scripts, diagramas, painéis e [testes de desempenho](PerformanceTests.md). Um projeto é uma pasta no topo, guardada em um arquivo próprio; as
pastas se aninham para organizar o que está salvo.
Guarde ali as consultas que você executa de novo, os diagramas que explicam o domínio e os [diagramas dos
stages](Administration.md#the-diagram-of-a-stage), cada um com um nome e uma descrição.

## Adicionar {#adding}

O **+** da [barra](index.md#the-bar), em **workbench**, ou o **+** do **workbench** ou de uma pasta no explorador:

| Item | O que pede |
| --- | --- |
| **Novo projeto** (no **workbench**) / **Nova pasta** (em uma pasta): os dois abrem o diálogo **Nova pasta** | um nome, uma descrição e a pasta em que vai |
| **Nova consulta**, **Novo script** | um nome, uma descrição e a pasta; **Criar** o abre ([Consultas](Queries.md#new)) |
| **Novo diagrama** | um nome, uma descrição, a pasta e as entidades ([Diagramas](Diagrams.md#a-new-diagram)) |
| **Novo painel** | nada: abre na hora um painel chamado **Novo painel**, para renomeá-lo |

Tudo o que é salvo tem **Informação** como primeira aba: o seu nome, a sua descrição, o seu esquema e as suas datas.

## Painéis {#panels}

Um **painel** é uma grade de cartões, cada um uma consulta e como seu resultado é mostrado: um
**número** (seu primeiro valor), uma **tabela**, **barras** ou **linhas** (uma coluna de rótulos e as dos valores:
nenhuma, todas as numéricas) ou uma **pizza**. **+ Cartão** adiciona um e abre seu formulário (**Título**,
**Consulta**, **Dados**, **Mostrado como**, suas colunas e **Larga**, duas colunas da grade); **✎** o abre de novo.
**Atualizar** roda todos, **Atualizar sozinho** a cada 30 s a 15 min; **Salvar** guarda o painel no workbench.
Os cartões rodam com a credencial da connection: sua view e suas permissões.

![Um painel](images/ide-panel.png)

## Salvar uma consulta {#saving-a-query}

**Salvar** (Ctrl+S) a salva no lugar; uma que ainda não tem nome (aberta a partir de uma entidade, ou pelo assistente)
pede um **Nome**, uma **Descrição** e uma **Pasta**. **Salvar como…** salva uma cópia com outro nome, e **Salvar tudo**
cada aba com alterações. O que é salvo: a consulta ou o script, os dados, as opções e, quando o
[assistente](QueryWizard.md) a escreveu, o assistente.

![Salvar a consulta](images/ide-save-query.png)

- Um **•** na aba marca alterações não salvas.
- Abrir uma consulta salva que já está aberta vai para a sua aba.

Um diagrama é salvo do mesmo jeito, e **Salvar como…** guarda uma cópia como outro diagrama
([Diagramas](Diagrams.md#in-a-diagram)); um diagrama de um stage pede na primeira vez o seu nome, descrição e pasta, e
também tem **Salvar como…**.

## Editar, mover, excluir {#editing-moving-deleting}

Cada linha tem ✎ **Editar** (o seu nome, descrição e pasta) e 🗑 **Excluir** (com confirmação; uma pasta leva o que
contém). Os itens são **movidos arrastando-os** para uma pasta ou um projeto do mesmo
esquema: consultas, diagramas, painéis e pastas. Um projeto não é arrastado, e nada sai dos projetos. Dois itens do
mesmo tipo não podem ter o mesmo nome em uma pasta (`Já existe um com esse nome aqui.`). A descrição aparece quando o
ponteiro está sobre o item.

## Onde é salvo {#where-it-is-saved}

| A credencial tem | O que é salvo vai para | Visto por |
| --- | --- | --- |
| `workbench.write` | a pasta `workbench/` do workspace do esquema, no gateway: `workbench.yaml`, com o que está fora de qualquer projeto e os nomes dos projetos, e um arquivo para cada um (`projects/Sales.yaml`) | todos que usam esse esquema, de qualquer navegador ou do aplicativo de desktop |
| sem `workbench.write` | **este navegador**, no seu armazenamento, separado para cada gateway e credencial | só este navegador neste dispositivo, com essa credencial |

**Os testes de desempenho e os seus relatórios** (os últimos 50 de cada um) também vão para lá, com o gateway 9.41.0 ou
posterior; os que você tinha neste navegador sobem sozinhos na primeira vez. Com um anterior, ficam no navegador.

Duas pessoas podem trabalhar no mesmo projeto ao mesmo tempo. Se as duas salvam o mesmo item, a segunda é avisada de que
outra pessoa o alterou enquanto isso, e o item é lido de novo. O que outra pessoa salva aparece na hora. Os arquivos de
`workbench/` que não podem ser lidos são listados sob a conexão, para corrigi-los à mão.

No navegador:

- o que uma credencial salva não é visto com outra (só o nome da credencial é usado para isso, nunca o seu
  segredo);
- some se os dados do site forem apagados; em um navegador que não permite guardar (algumas janelas privadas), o
  explorador o avisa, e dura até a página ser fechada;
- com `workbench.write` concedida depois, o explorador oferece uma vez **Copiá-los para o workspace**.

## Exportar e importar {#export-and-import}

**Exportar**, na aba **Ações** de [**Esquemas**](Administration.md#the-schemas) ou na sua barra, baixa tudo o que está
salvo nos esquemas dessa conexão para um arquivo JSON (`lambdaorm-workspace-2026-11-23.json`): um backup, ou uma forma de
levá-lo para outro navegador ou para outra pessoa. Não tem nem a definição dos esquemas nem os seus dados.
**Importar** lê um arquivo assim: **Adicionar ao que existe** (um item com o mesmo id é substituído) ou **Substituir
tudo** (só no navegador: no workspace uma importação sempre adiciona, já que ele é compartilhado).
