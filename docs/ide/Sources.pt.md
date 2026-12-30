# Sources {#sources}

Cada source do esquema tem uma vista, como uma conexão em uma IDE de bancos de dados: sua conexão, suas tabelas, o
diagrama do seu banco comparado com o modelo, e as ações que criam suas tabelas, as trazem ao esquema ou as apagam. Um
clique em um source do [explorador](Explorer.md) o abre em uma aba própria.

Um novo é adicionado com um [assistente](SourceWizard.md): de um produto que o λORM conhece, de qualquer outro banco de
dados ou de uma API REST.

| Aba | O que tem |
| --- | --- |
| [**Informação**](#information) | o que é, e onde está |
| [**Conexão**](#the-connection) | como se conecta, e **Testar** |
| [**Lista (n)**](#list) | suas entidades, com suas tabelas e colunas |
| [**Diagrama**](#diagram) | o mesmo, desenhado, e comparado com o banco |
| [**Ações**](#actions) | o que se executa sobre o seu banco |

**Editar** da barra edita a aba em que está. A aba, o stage e **Físico**/**Lógico** são guardados.

## Informação {#information}

<span id="informacao"></span>

Seu **Nome**, seu dialeto, seu **mapping** e sua **Descrição**, e **Onde está**: cada stage que tem o source, a condição
da sua regra ali (vazia: toma o resto) e quantas entidades recebe. Um source em nenhum stage o diz: nenhuma regra lhe
envia entidades.

![Um source](images/ide-source-information.png)

## Conexão {#the-connection}

É editada como em uma IDE de bancos de dados, de uma de três formas:

| Modo | O que tem |
| --- | --- |
| **Formulário** | os campos do seu dialeto: host, porta (a padrão do dialeto: 5432, 3306, 1433, 1521, 27017), banco de dados, usuário, senha e as suas opções; no MongoDB as suas partes montam a url (também `mongodb+srv`); no SQLjs o arquivo; no Http, no Grpc e no Mcp a url, e o que cada um precisa. O botão **${ }** de um campo o toma de uma variável. O que o formulário não conhece fica em **Parâmetros extras (JSON)** |
| **Variável** | uma variável do `.env` do workspace (`${ORM_TPCH_CNX}`): o seu nome, se está definida, e **Definir seu valor** com o formulário do dialeto (**Salvar no .env**) |
| **JSON** | a conexão como está: um objeto, ou `${VARIAVEL}` |

![A conexão de um source](images/ide-source-connection.png)

- **Uma senha escrita no formulário** é avisada: iria como está para o `lambdaORM.yaml`. **Guardar em uma variável**
  escreve a conexão no `.env` (um nome como `ORM_MAIN_CNX` é sugerido) e deixa `${NOME}` no source.
- **Testar** pede ao gateway que abra a conexão e diz em quantos ms (`Conectou em 12 ms`), ou por que não
  (`Falhou após 30 ms: …`). Num source salvo como o esquema o serve, abre essa; numa conexão sendo editada, a abre uma
  vez sem salvá-la. Precisa de `infrastructure.write`.
- **Uma variável que não está no `.env`** é um aviso (`não definida no .env`), a menos que Testar conecte: então o
  gateway a tem do seu ambiente, como num contêiner, e a IDE o diz (`ORM_TPCH_CNX não está no .env: o gateway a tem do
  seu ambiente`).

**Um source sem conexão** <span id="disconnected"></span>está *desconectado*: o assistente pode deixá-lo assim, para
completá-lo depois. Suas entidades podem ser modeladas, planejadas e desenhadas; nenhum comando roda sobre o seu banco,
nem nenhuma consulta sobre suas entidades. O explorador o marca, e sua vista o diz até que sua conexão seja completada
aqui.

![Um source desconectado](images/ide-source-disconnected.png)

## Lista {#list}

As entidades que o stage escolhido envia ao source (**Stage** é pedido quando está em vários), cada uma com sua tabela e,
expandida, suas colunas: a mesma grade de um [mapping](Administration.md#mappings). Ao editar, entidades e propriedades
também são tiradas do esquema, e propriedades são adicionadas. **Lista** e **Diagrama** editam o mesmo rascunho, e um só
**Salvar** o grava.

## Diagrama {#diagram}

<span id="diagrama"></span>

As mesmas entidades, desenhadas como nos [diagramas](Diagrams.md), com suas ferramentas na [barra](index.md#the-bar):

- **Físico**: cada caixa é uma tabela, com suas colunas e seu tipo nativo (`varchar(80)`, `numeric(10,2)`,
  `timestamptz(3)`) quando o mapping o tem; a busca encontra uma tabela pelo seu nome ou pelo da sua entidade.
- **Lógico**: as entidades, com suas propriedades e os tipos do λORM.

Ao editar, seu modelo é alterado sobre o desenho: entidades e propriedades são tiradas, e uma propriedade é adicionada a
partir de uma coluna que a tabela tem, ou à mão; o que está escolhido fica à direita.

![O diagrama de um source](images/ide-source-diagram.png)

Um duplo clique em uma caixa abre sua entidade. Um source de dialeto `Http`, `Grpc` ou `Mcp` é uma API, sem tabelas: seu
diagrama mostra suas entidades, e **Comparar**, **push**, **pull**, **drop** e **incorporate** (sua aba **Ações**) não estão.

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

## Ações {#actions}

O que se executa sobre o banco só deste source (sobre todos os de um stage, estão no
[stage](Administration.md#stages)). Cada ação é um botão com o que faz; o que pede e o que responde aparecem abaixo dele.

| Ação | O que faz |
| --- | --- |
| **Entidades a partir de um banco de dados** | o [assistente](SourceWizard.md) sobre este source: escolhe tabelas do seu banco e adiciona suas entidades ao esquema |
| [**Comparar**](#compare) | o que difere entre o modelo e o banco |
| [**push…**](#push) | cria e altera suas tabelas |
| [**pull…**](#pull) | traz suas tabelas ao esquema, e tira o que já não existe |
| [**drop…**](#drop) | apaga suas tabelas |
| [**introspect…**, **incorporate…**](#drop) | uma entidade a partir de um arquivo de dados |
| **backup** | inicia um backup e mostra o seu andamento; para onde vão é dito na aba Backups |
| **restore…** | lista seus backups completos: escolhe-se um, e o source em que é restaurado |

### push {#push}

**push…** (`ddl`) cria ou altera no banco deste source o que o modelo tem. Sua prévia tem as sentenças por entidade:
cada entidade pode ficar de fora, e a prévia é pedida de novo para as escolhidas, então o que roda é o que ela mostra.
Uma sentença que pode perder dados é marcada ⚠ e precisa ser permitida (`destructive`). push não apaga o que está só
no banco.

### pull {#pull}

**pull…** (`config.write`) traz o banco para o esquema, em três passos (antes compara, se não tinha comparado), e diz o
esquema do banco que lê (`Esquema do banco de dados: public`):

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
   ([Administração](Administration.md#stages)).

### drop, introspect e incorporate {#drop}

**drop…** (`ddl`) apaga as tabelas deste source, com as chaves estrangeiras que o banco tem: sua prévia, e o nome do
source digitado para confirmar.

**introspect…** (`config.write`) cria uma entidade a partir de um arquivo de dados (JSON): pede o arquivo e a entidade, e
depois mostra como o `lambdaORM.yaml` vai mudar. **incorporate…** (`config.write`, `ddl`, `stage.import`) lê um arquivo
JSON de dados: suas entidades no esquema deste source, suas tabelas criadas e suas linhas importadas, com sua prévia.

Cada comando mostra seu job abaixo do seu botão (em andamento, concluído, falhou) e, ao terminar, compara de novo se havia
uma comparação.

## Backups {#backups}

As cópias deste source, dos motores que o λORM pode copiar, onde o source diz. **Destino…** o define
(gateway e IDE 9.47.0 e 1.47.0): um dos [storages do gateway](Administration.md#storages), um dos seus paths (ou o próprio
storage) e, opcionalmente, uma pasta dentro. Como o storage é alcançado só é dito na administração. É escrito no source, ao
lado da sua conexão, e precisa de `infrastructure.write`. Um source que já tinha um destino próprio o mantém até que um
storage seja escolhido. **Fazer backup** inicia um backup, e sua linha mostra o andamento: suas tabelas, linhas e tamanho.

(gateway 9.48.0) **Destino…** também diz se os backups deste source são criptografados: como fazem o storage e o seu path, ou
sempre ou nunca para este source. **Criptografar** começa como foi dito ali e pode ser mudado em cada backup, a menos que o
storage só guarde os criptografados. **Compressão** funciona do mesmo jeito. A lista diz de cada backup quem o pediu, quanto
demorou sem as pausas, sua compressão, sua criptografia e a referência das chaves que o abrem. Restaurar um criptografado
pede sua chave privada, que é usada só para isso. Um que alguém alterou o diz e não é restaurado.

| Botão | O que faz |
| --- | --- |
| **Parar** | o para e mantém as tabelas que terminou; **Retomar** continua. O que ele copia então já não é do mesmo instante, e ele o diz |
| **Cancelar** | o para e exclui o que gravou |
| **Restaurar…** | neste source, ou em outro do mesmo dialeto. Se ele já tem alguma das tabelas, não inicia, salvo com **Substituir as tabelas que já tem** (`destructive`) |
| **Excluir…** | o exclui de onde está guardado (`destructive`) |

A aba **Backups** de um [stage](Administration.md#stages) o faz para todos os seus sources de uma vez: iniciam juntos com o
mesmo id, e são parados, retomados, cancelados e excluídos juntos. Cada source é restaurado na sua própria aba.

Precisa da ação `backup`, e de `restore` para restaurar. Rodam no gateway: a página pode ser fechada.

## Remover um source {#remove-a-source}

**Excluir** pergunta o que vai com ele, com uma marca para cada parte e o que ela tem: suas **views e papéis**, seus
**projetos** (seus arquivos também), suas **entidades** e seu **mapping**. Só é oferecido o que nada mais usa: um mapping de
dois sources, ou um projeto que também trabalha com outras entidades, fica, e isso é dito. As entidades levam consigo suas
views: uma view não pode nomear uma entidade que não existe. As regras do source nos stages sempre vão; o banco não é
tocado. É a partir do gateway 9.40.0 e da IDE 1.40.0.
