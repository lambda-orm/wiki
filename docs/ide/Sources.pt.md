# Sources {#sources}

**Desde a IDE 1.8.0, com o data-gateway 6.1.0.** Cada source do esquema tem uma vista, como uma conexão em uma IDE de
bancos de dados: seu formulário, os stages que lhe enviam entidades e o diagrama do seu banco, comparado com o modelo,
de onde suas tabelas são criadas, trazidas ao esquema ou apagadas. Um clique em um source do
[explorador](Explorer.md) o abre em uma aba própria.

Seu cabeçalho tem o nome do source e seu esquema, e duas abas: **Informação** e **Diagrama**. A aba, o stage e
**Físico**/**Lógico** são guardados com a aba.

## Informação

Seu [formulário](Administration.md#forms), com **Ajuda**, **Renomear**, **Remover** e **Editar**
(`infrastructure.write`), e **Onde está**: cada stage que tem o source, a condição da sua regra ali (vazia: toma o
resto) e quantas entidades recebe. Um source em nenhum stage o diz: nenhuma regra lhe envia entidades.

### A conexão {#the-connection}

Desde a IDE 1.14.0, criar ou editar um source (**Editar**, ou o **+** de **sources**) edita a sua conexão como uma IDE
de bancos de dados faz, de uma de três formas:

| Modo | O que tem |
| --- | --- |
| **Formulário** | os campos do seu dialeto: host, porta (a padrão do dialeto: 5432, 3306, 1433, 1521, 27017), banco de dados, usuário, senha e as suas opções; no MongoDB as suas partes montam a url (também `mongodb+srv`); no SQLjs o arquivo; no Http e no Grpc a url, o proto e o serviço. O que o formulário não conhece fica em **Parâmetros extras (JSON)** |
| **Variável** | uma variável do `.env` do workspace (`${ORM_TPCH_CNX}`): o seu nome, se está definida, e **Definir seu valor** com o formulário do dialeto (**Salvar no .env**) |
| **JSON** | a conexão como está: um objeto, ou `${VARIAVEL}` |

![A conexão de um source](images/ide-source-connection.png)

- **Uma senha escrita no formulário** é avisada: iria como está para o `lambdaORM.yaml`. **Guardar em uma variável**
  escreve a conexão no `.env` (um nome como `ORM_MAIN_CNX` é sugerido) e deixa `${NOME}` no source.
- **Testar** pede ao gateway que abra a conexão e diz em quantos ms (`Conectou em 12 ms`), ou por que não
  (`Falhou após 30 ms: …`). Num source salvo abre o que o esquema serve; numa conexão sendo editada, a abre uma vez sem
  salvá-la. Precisa de data-gateway ≥ 9.7 e `infrastructure.write`; com um gateway anterior fica desabilitado e o diz.
- **Uma variável que não está no `.env`** é um aviso (`não definida no .env`), a menos que Testar conecte: então o
  gateway a tem do seu ambiente, como num contêiner, e a IDE o diz (`ORM_TPCH_CNX não está no .env: o gateway a tem do
  seu ambiente`) (IDE 1.15.0).

## Diagrama

As entidades que o stage escolhido envia ao source (**Stage**, quando está em vários), desenhadas como nos
[diagramas](Diagrams.md), e exportadas como `<source>-diagram`:

- **Físico**: cada caixa é uma tabela, com suas colunas e seu tipo nativo (`varchar(80)`, `numeric(10,2)`,
  `timestamptz(3)`) quando o mapping o tem; a busca encontra uma tabela pelo seu nome ou pelo da sua entidade.
- **Lógico**: as entidades, com suas propriedades e os tipos do λORM.

Um duplo clique em uma caixa abre sua entidade. Um source de dialeto `Http` ou `Grpc` é uma API, sem tabelas: seu
diagrama mostra suas entidades, e **Comparar**, **push**, **pull**, **drop** e **incorporate** não estão.

### Comparar {#compare}

**Comparar** (`read`) pede ao gateway o `fetch` do λORM só sobre este source (os outros sources do stage não são
lidos) e marca o que difere do modelo:

| Marca | Onde | Significa |
| --- | --- | --- |
| **⊖** (caixa tracejada) | uma entidade | sua tabela não está no banco |
| **△** | uma entidade | sua tabela difere: colunas, chaves, chaves estrangeiras ou índices; o que difere, ao passar o mouse |
| **⊖** | uma propriedade | sua coluna não está no banco |
| **△** | uma propriedade | sua coluna difere; ao passar o mouse, os dois valores (`string(80) in the database, string(60) in the model`) |

O resumo junto ao botão as conta, **⊖ falta no banco · ⊕ só no banco · △ diferem**, com a hora da comparação (**✓ em
sincronia** quando nada difere). As tabelas do banco que o modelo não tem são listadas sob o diagrama (**Só no
banco**); as colunas que uma tabela tem e o modelo não, ao passar o mouse pela sua caixa. Quando o esquema muda, a
comparação diz que ficou velha: **Comparar de novo**.

### push {#push}

**push…** (`ddl`) cria ou altera no banco deste source o que o modelo tem. Sua prévia tem as sentenças por entidade:
cada entidade pode ficar de fora, e a prévia é pedida de novo para as escolhidas, então o que roda é o que ela mostra.
Uma sentença que pode perder dados é marcada ⚠ e precisa ser permitida (`destructive`). push não apaga o que está só
no banco.

### pull {#pull}

**pull…** (`config.write`) traz o banco para o esquema, em três passos (antes compara, se não tinha comparado); desde a
IDE 1.9.0 mostra o esquema do banco que lê (`Esquema do banco de dados: public`, λORM 6.1.0):

1. **Entidades**: as tabelas do banco e as entidades do source, pelo seu estado: **nova** (só no banco), **difere**,
   **só no esquema** e, com **Mostrar também o que coincide**, **igual**; um filtro por nome. As novas e as que
   diferem vêm escolhidas; uma só no esquema, escolhida, sai do modelo.
2. **Propriedades**: de cada entidade escolhida, suas colunas: **nova**, **difere** ou **já não está no banco** (sua
   propriedade). Cada uma pode ficar de fora; uma entidade nova e uma coluna nova podem ter outro nome que o do λORM
   (`legacy_notes` → `Notes`, `tax_id` → `vat`), e **Prefixo das tabelas** sai do nome de uma entidade nova
   (`cmn_regions` → `Regions`). Uma coluna que já não está no banco, escolhida, tira sua propriedade do modelo; deixada
   de fora, a propriedade fica. Sem colunas para escolher, este passo é pulado.
3. **Revisão**: o diff do `lambdaORM.yaml` que vai escrever (mantendo seus comentários). Quando a regra do source no
   stage é `entity.in([...])`, **Adicionar as entidades novas à regra** as coloca nela; outra condição é mudada à mão
   ([Administração](Administration.md#the-diagram-of-a-stage)).

### drop e incorporate {#drop}

**drop…** (`ddl`) apaga as tabelas deste source, com as chaves estrangeiras que o banco tem: sua prévia, e o nome do
source digitado para confirmar. **incorporate…** (`config.write`, `ddl`, `stage.import`) lê um arquivo JSON de dados:
suas entidades no esquema deste source, suas tabelas criadas e suas linhas importadas, com sua prévia.

Cada comando mostra seu trabalho sob a barra (rodando, feito, falhou) e, ao terminar, compara de novo se havia uma
comparação.
