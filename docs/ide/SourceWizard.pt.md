# Novo source, passo a passo {#new-source}

Um source de um esquema é adicionado por um assistente: ele toma as entidades do banco de dados de um **produto que o
λORM conhece** (Keycloak, Grafana, Odoo…), de **qualquer outro banco de dados**, ou de uma **API REST** com o seu
documento OpenAPI. Você escolhe as entidades e as suas propriedades, e vê o que muda no `lambdaORM.yaml` antes que algo
seja gravado.

O assistente **só adiciona**: o que o esquema já tem fica como está. O banco de dados só é lido, e nada é salvo até
**Aplicar**, no último passo. Ele trabalha sobre um esquema que existe: para um novo, crie-o vazio
([Novo esquema](Administration.md#new-schema-remove-a-schema)) e adicione os seus sources a ele.

Precisa de data-gateway ≥ 9.38.0 e de uma credencial com `infrastructure.write` e `config.write`
([permissões](Administration.md)); o passo **Projeto**, também de `application.write` (sem ela, o passo não aparece).

## Abri-lo {#opening}

- Um source novo: o **+** da [barra](index.md#the-bar) → **source**, ou o **+** de **infrastructure → out → sources** no
  [explorador](Explorer.md).
- Mais entidades para um source que o esquema já tem: **Entidades a partir de um banco de dados**, na aba **Ações** do
  [source](Sources.md#actions). Começa nas entidades: a origem e a conexão são as do source.

Ele abre em uma aba, **Novo source**. Os seus passos são a linha em cima: os já feitos têm uma marca, e um clique em um
volta a ele, mantendo o que foi escolhido. **Cancelar**, **Voltar** e **Seguinte** (**Aplicar** no último) estão à
direita. A aba não é guardada com o workspace: fechá-la, ou recarregar a página, descarta o que foi escolhido.

![A origem de um source](images/ide-source-wizard-origin.png)

| Origem | Para | Seus passos |
| --- | --- | --- |
| **Conhecido** | o banco de dados, a API ou o servidor MCP de um produto que o λORM conhece: as suas entidades estão prontas, e nada precisa ser conectado | Origem → Versão e banco → Entidades e propriedades → Projeto → Conexão → Revisão |
| **Desconhecido** | qualquer outro banco de dados, ou uma API REST com o seu documento OpenAPI (Swagger): as suas entidades são lidas dali | Origem → Motor → Conexão → Entidades → Propriedades → Revisão |

O link **preencher o formulário**, abaixo deles, abre o [formulário de um source](Sources.md) para o resto: uma API sem
esse documento (`Http`, `Grpc`, `Mcp`), ou um source vazio.

## Um produto conhecido {#known}

### 1. O produto {#known-product}

O catálogo tem os 411 produtos de [Produtos conhecidos](../schema/KnownSchemas.md), como **Cartões** ou como **Lista**, em
páginas de 24, 48 ou 96 (as duas escolhas são lembradas). A busca procura no nome, na categoria e na descrição de todos
eles.

![O catálogo de produtos conhecidos](images/ide-source-wizard-catalog.png)

Cada um diz a sua categoria, o que é, os seus bancos de dados, a sua versão, a sua licença, o seu site e o seu
repositório. Um produto pode aparecer mais de uma vez: `Keycloak` é lido do seu banco de dados, `Keycloak API` pela sua
API REST, e um com `MCP` no nome pelas ferramentas do seu servidor MCP. As suas entidades são diferentes. **Mock** marca
os que têm dados de exemplo, e **Public** os [que qualquer um pode usar](#known-public).

### 2. Versão e banco {#known-version}

![A versão e o banco de dados](images/ide-source-wizard-version.png)

| Campo | O que é |
| --- | --- |
| **Versão** | a que você tem instalada: as tabelas de um produto podem mudar de uma versão para outra. A mais nova, no início |
| **Conectar a** | **Seu banco de dados** (ou sua API), ou [**Mock**](#known-mock), seus dados de exemplo |
| **Banco de dados** | o motor em que está instalado, com quantas entidades tem ali |
| **Nome do source** | o nome que terá no esquema |
| **Prefixo das suas entidades** | opcional: com o que começa o nome de cada entidade deste source (`Keycloak` → `KeycloakUsers`), para que nenhuma se chame como uma de outro source. **Usar Keycloak, o sugerido** o preenche. As tabelas mantêm os seus nomes |

#### Mock: seus dados de exemplo {#known-mock}

Com **Mock (dados de exemplo)**, o source não precisa nem do produto nem de uma conexão: é um SQLite com dados
fictícios, com as mesmas entidades e as consultas do seu projeto. Não há o passo Conexão; **Aplicar** cria o arquivo na
pasta de dados do esquema (`data/mock/keycloak-26.8.4.sqlite`) e o source fica pronto para ser consultado. É um arquivo
como o de qualquer outro SQLite: o que é gravado nele fica, e outro source do mesmo produto e versão usa o mesmo.

É oferecido a partir do gateway 9.39.0 e da IDE 1.39.0.

#### Public: com sua conexão {#known-public}

Alguns são bancos de dados, APIs ou servidores MCP públicos que qualquer um pode usar, com os seus próprios dados: genomas
(Ensembl, UCSC), proteínas (UniProt), terremotos (USGS), indicadores dos países (World Bank), taxas de câmbio
(Frankfurter)… **Fontes públicas** mostra só eles. O seu passo **Conexão** já vem preenchido com a que quem os mantém
publica, então o source pode ser consultado assim que é aplicado. São servidores compartilhados, só de leitura, alguns com
um limite de chamadas: limite cada consulta, e leia os seus termos no seu site.

### 3. Entidades e propriedades {#known-entities}

![Escolhendo as entidades](images/ide-source-wizard-entities.png)

- Marque as tabelas a tomar, ou **Todas**. O filtro as encontra pela tabela ou pela entidade (`*` e `+` como em um
  [diagrama](Diagrams.md#in-a-diagram)), e **Só as escolhidas** mostra o que está marcado.
- A entidade pode receber outro nome, na sua caixa. Expandida (**▸**), uma tabela mostra as suas colunas: cada uma pode
  ficar de fora ou receber outro nome. A chave primária sempre vai.
- **Relacionam-se com tabelas não escolhidas**: uma relação com uma tabela que não é tomada fica de fora.
  **Adicioná-las** marca também essas tabelas.
- Um nome que o esquema já tem não pode ser usado ([abaixo](#names)).

### 4. Projeto {#known-project}

Cada produto conhecido traz um projeto com consultas de exemplo, todas de leitura. O gateway planeja cada uma sobre o que
você escolheu: uma que usa uma entidade, uma propriedade ou uma relação que ficou de fora não pode ser marcada, e diz por
quê.

![As consultas do projeto](images/ide-source-wizard-project.png)

As marcadas são salvas como um projeto da [application](Application.md), em um arquivo próprio
(`projects/Keycloak.yaml`), e são chamadas pelo seu nome (`keycloak.realms()`). Nenhuma está marcada no início: sem
nenhuma, nenhum projeto é criado.

### 5. Conexão {#known-connection}

**Deixar a conexão para depois** está marcado no início: o source é salvo **desconectado**, e o esquema pode ser
modelado, planejado e revisado sem o seu banco de dados. Ele aparece assim no explorador e na sua vista; nenhum comando
roda sobre o seu banco, nem nenhuma consulta sobre as suas entidades, até que a sua aba **Conexão** seja completada
([Sources](Sources.md#the-connection)).

![Um source sem conexão](images/ide-source-disconnected.png)

Desmarcado, é o mesmo formulário que [o de um banco de dados desconhecido](#unknown-connection).

!!! warning "Sobre o banco de dados de um produto"
    Use um usuário do banco de dados que **só leia**, e não execute `push`, `drop` nem `migrate` sobre ele: as suas
    tabelas são do produto. Dê aos [papéis](../schema/Roles.md) do esquema só as entidades de que precisam: um produto
    também guarda senhas e tokens nas suas tabelas.

### 6. Revisão {#known-review}

![A revisão do que muda](images/ide-source-wizard-review.png)

O que será gravado: as entidades, com quantas propriedades cada uma tem; o que fica de fora; as consultas do projeto; e o
diff do `lambdaORM.yaml` (o resto do arquivo, e os seus comentários, ficam). **Aplicar** o grava e fecha a aba; o esquema
recarrega com o source novo. Se o projeto não puder ser gravado, o source já está, e **Aplicar** tenta de novo só o
projeto.

## Qualquer outro banco de dados {#unknown}

### Motor {#unknown-engine}

![Os motores](images/ide-source-wizard-engine.png)

Os motores com que o λORM foi testado, em cartões em páginas de 20, 40 ou 60. Cada um diz o que é (relacional,
documentos, chave-valor, busca, séries temporais, observabilidade…), a sua **licença** e o tipo dela (código aberto;
código visível, com limites; comercial; um padrão aberto), e o que se toma dele. A busca procura em tudo isso.

| Diz | O que o assistente faz |
| --- | --- |
| **Lê suas tabelas** | os passos abaixo: `PostgreSQL`, `MySQL`, `MariaDB`, `SqlServer`, `Oracle`, `SQLite`, `MongoDB`, `LibSQL`, `H2`, `CrateDB`, `Greenplum`, `TimescaleDB`, `GreptimeDB`, `FerretDB` |
| **Do seu documento** | [uma API REST](#rest-api) |
| **Só o seu source** | o motor não tem tabelas que possam ser lidas (`Redis`, `Cassandra`, `Elasticsearch`, `Prometheus`…): da sua conexão vai para a revisão, e adiciona o source com o seu mapping e o seu lugar no stage. As suas entidades são escritas depois, no [esquema](Administration.md#forms) |

Um clique em um cartão o escolhe e segue adiante; **Escolher outro**, no passo seguinte, volta. É oferecido a partir do
gateway 9.42.0.

### Conexão {#unknown-connection}

![A conexão de um source novo](images/ide-source-wizard-connection.png)

O nome do source, o **Prefixo das suas entidades** opcional e a sua conexão, com o
[formulário do seu motor](Sources.md#the-connection): cada um pede o que o seu precisa. **Testar** se conecta e diz em
quantos ms (de um motor sem tabelas, que o seu servidor é alcançado).

**A senha** (ou o token, ou a chave) nunca vai para o `lambdaORM.yaml`: fica em uma variável do `.env` do workspace,
cujo nome o assistente diz (`ORM_BILLING_PASSWORD`). Quando não pode ser separada do resto (está dentro de uma URL, ou
em um cabeçalho), a conexão inteira vai para uma variável (`ORM_BILLING_CNX`). Um campo também pode ser tomado de uma
variável que já existe, com o seu botão **${ }**.

### Entidades {#unknown-entities}

![As suas tabelas](images/ide-source-wizard-tables.png)

As tabelas do banco de dados, para marcar, com a entidade que cada uma será. **Prefixo das tabelas** é retirado do nome
das suas entidades (`cmn_regions` → `Regions`); **Prefixo das suas entidades** é colocado antes dele. Quando o esquema tem
vários stages, também é pedido o stage em que o source vai.

**Um nome que já está em uso.** <span id="names"></span>Quando o esquema já tem uma entidade com esse nome, o assistente
diz qual e não continua: dê um prefixo ao source, ou outro nome a essa entidade.

![Um nome que o esquema já tem](images/ide-source-wizard-collision.png)

### Propriedades {#unknown-properties}

![As suas colunas](images/ide-source-wizard-properties.png)

As tabelas escolhidas ficam à esquerda, e as colunas de uma, à direita: cada coluna pode ficar de fora ou receber outro nome, exceto a chave
primária, que sempre vai.

### Revisão {#unknown-review}

![O que muda no esquema](images/ide-source-wizard-changes.png)

Como [a de um produto conhecido](#known-review). Uma vez aplicado, as entidades podem ser consultadas: o banco de dados já
tem as suas tabelas, então não é preciso fazer push de nada.

## Uma API REST {#rest-api}

Com o motor **REST API (OpenAPI)** (`Http`), as entidades vêm do documento OpenAPI da API (OpenAPI 3.x, ou Swagger 2.0;
JSON ou YAML, até 10 MB): a sua URL, ou um arquivo com **Escolher um arquivo**. A API em si não é chamada.

![O documento OpenAPI de uma API](images/ide-source-wizard-openapi.png)

- **Entidades:** cada `GET` que responde uma lista (ou uma página com a lista dentro), com o `GET` de uma pela sua chave.
  Um `GET` de um objeto sem chave é uma entidade de uma linha.
- **Propriedades:** os campos da resposta e os parâmetros da lista. Os objetos e as listas de dentro são `json`.
- **Relações:** deduzidas dos nomes (`customerId` → `Customers`), porque o documento não as diz. Confira-as.
- **O que a API não tem** (escrever, ler por chave…) é anotado no mapping: uma consulta que precisa disso falha com um
  erro claro.
- O assistente avisa das listas que vêm em páginas: uma consulta lê uma página, então um `count` é dessa página.

A conexão tem a **URL** da API (pode ficar vazia quando o documento a diz) e os seus **headers**. Os cabeçalhos vão com a
URL do documento só quando ele está no mesmo servidor. Como as entidades de uma API são lidas e escritas está em
[Uma API REST como fonte](../schema/HttpSource.md).

## A regra do stage {#stage}

Os sources de um [stage](Administration.md#stages) decidem para onde vai cada entidade. Um source sozinho no seu stage fica
com tudo. Com outros, o assistente escreve a regra do novo, `entity.in([...])` com as suas entidades, antes do que fica
com o resto. Quando a regra de um source tem outra forma, ele o diz e a deixa para você.

## Depois {#afterwards}

- As entidades e o mapping são elementos do esquema como qualquer outro: [edite-os](Administration.md#forms).
- Para tirar, ou para trazer mais tarde o que mudou no banco de dados, use **pull** ([Sources](Sources.md#pull)).
- As consultas novas estão no projeto, na [application](Application.md).
