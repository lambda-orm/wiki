# Domínio {#domain}

Esta página é a referência da seção `domain` do esquema: os enums, as entidades e as suas propriedades, índices, relações
e restrições. O arquivo inteiro e as suas outras seções estão em [Definição](SchemaDefinition.md).

| Chave      | Descrição                      |
|----------|--------------------------------|
| enums    | Os enums do modelo.            |
| entities | As entidades do modelo.        |
| abstracts | As entidades abstratas: usadas apenas como base para outras entidades (veja [Abstract e extends](#abstract-and-extends-in-entity)). |
| procedures | Os procedimentos e funções do banco que podem ser chamados (veja [Procedimentos e funções](#procedure)). |

- Um **enum** pode ser usado como tipo de uma propriedade.
- Uma **entidade** é definida com suas propriedades, relações, chaves, índices e restrições.

Os enums e os seus valores, as entidades, as propriedades e as relações podem ter uma `description`. O λORM não a usa
para executar consultas: ela é dada com o domínio de uma view, nos typings do gateway (como JSDoc, que o editor de
consultas mostra ao passar o mouse) e no código que o `dgw build` gera (como os comentários de documentação de cada
linguagem).

## Enum {#enum}

Um enum define um conjunto de valores que pode então ser usado como tipo de uma propriedade.

| Chave      | Descrição                                                   | Obrigatória |
|----------|-------------------------------------------------------------|:--------:|
| name     | Nome do enum.                                               | sim      |
| description | O que é o enum. Cada um dos seus `values` também pode ter a sua própria `description`. |  |
| values   | Valores do enum (`name` e `value`).                         | sim      |
| extends  | Nome de outro enum cujos valores este enum herda.           |          |
| abstract | O enum é usado apenas como base para outros enums.          |          |

Quando um valor não tem `value`, seu `name` é usado.

### Exemplo de enum {#enum-example}

Neste exemplo, o enum **DeviceType** é definido e usado como tipo da propriedade **type** da entidade **Devices**.

```yaml
domain:
  enums:
    - name: DeviceType
      values:
        - name: phone
          value: phone
        - name: computer
          value: computer
        - name: robot
          value: robot
  entities:
    ...
    - name: Devices
      extends: Products
      primaryKey: ["id"]
      uniqueKey: ["name"]
      properties:
        - name: id
          length: 32
          required: true
          default: 'concat(type,"-",switch(type){case"phone":imei;default:mac;})'
        - name: type
          length: 16
          required: true
          enum: DeviceType
        - name: name
          length: 32
          required: true
    ...
```

## Entidade {#entity}

Uma entidade é definida com suas propriedades, relações e restrições.

| Chave         | Descrição                                                                                         | Obrigatória |
|-------------|---------------------------------------------------------------------------------------------------|:--------:|
| name        | Nome da entidade. Um nome com ponto (`Orders.details`) define uma [entidade composta](SchemaDefinition-Composite.md). | sim |
| description   | O que é a entidade. Uma entidade que a estende não a herda.                                        |          |
| properties  | Propriedades da entidade.                                                                         | sim      |
| abstract    | A entidade é usada apenas como base para outras entidades (nenhuma tabela é criada para ela). Uma entidade de `domain.abstracts` é abstrata sem dizê-lo. |          |
| extends     | Nome da entidade (abstrata ou não) da qual herda, ou uma lista delas (`[Audited, Located]`).     |          |
| singular    | Nome no singular, usado nas classes geradas por `dgw build` (por padrão, é deduzido do nome). |  |
| view        | A entidade é uma view: o push não cria tabela para ela (veja abaixo).                             |          |
| primaryKey  | Propriedades da chave primária.                                                                   |          |
| uniqueKey   | Propriedades da chave única.                                                                      |          |
| required    | Propriedades obrigatórias (o mesmo que `required: true` em cada uma delas).                       |          |
| indexes     | Índices (veja [Índice](#index)).                                                                  |          |
| relations   | Relações com outras entidades.                                                                    |          |
| constraints | Restrições validadas quando um registro é gravado.                                                |          |
| observability | `trace`: uma condição que decide quais das suas sentenças são rastreadas, em vez das regras de traces (veja [Observabilidade](Observability.md)). |  |

As propriedades da chave primária e da chave única são obrigatórias, a menos que indiquem o contrário; uma propriedade `autoIncrement` nunca é obrigatória (o banco de dados fornece o seu valor).

### Abstract e extends na entidade {#abstract-and-extends-in-entity}

Neste exemplo, a entidade abstrata **Positions** é definida, e a entidade **Countries** a estende: Countries recebe as propriedades `latitude` e `longitude`.

```yaml
domain:
  entities:
    - name: Positions
      abstract: true
      properties:
        - name: latitude
          length: 16
        - name: longitude
          length: 16
    - name: Countries
      extends: Positions
      primaryKey: ["iso3"]
      uniqueKey: ["name"]
      properties:
        - name: name
          required: true
        - name: iso3
          length: 3
          required: true
```

Uma entidade não precisa ser abstrata para ser estendida. Veja [Extend](SchemaExample-Extend.md).

O que uma entidade herda das entidades que estende:

| Da base | Na entidade |
|---------|-------------|
| `properties`, `relations` | As da base vêm primeiro (também nas colunas de uma tabela que `push` cria), depois as próprias da entidade. Uma propriedade ou relação que a entidade diz de novo muda apenas o que diz: `{ name: location, target: areas }` mantém o `from`, `entity`, `to` e `weak` da relação da base. |
| `primaryKey`, `uniqueKey` | Os da base, quando a entidade não tem. |
| `constraints`, `indexes`, `required` | Os da base, mais os da entidade. O nome de um índice leva a tabela como prefixo, assim um índice herdado não colide. |
| `observability.trace` | O da base, quando a entidade não tem. |

- **`extends` pode ser uma lista** (`extends: [Audited, Located]`): as bases são herdadas em ordem, cada uma com sua
  própria cadeia resolvida antes; uma propriedade ou relação que duas bases têm vem da primeira. Uma base que não
  existe, ou um ciclo, é um `SchemaError`.
- `extends` é resolvido **antes** de completar os valores padrão: o que a entidade não diz vem de sua base, não de um
  valor padrão.
- **`domain.abstracts`** contém as entidades abstratas, à parte de `domain.entities`: uma entidade ali é abstrata sem
  `abstract: true`, e `extends` nomeia uma entidade de qualquer das duas listas. `abstract: true` em `entities`
  continua funcionando.
- O schema **completado** mantém as entidades abstratas em `domain.abstracts`, fora de `domain.entities`. Cada
  entidade mantém seu `extends`, e cada propriedade e relação herdada diz de onde vem (`inheritedFrom: Audited`).
- Uma lista escrita sem itens (`properties:` sozinho, que o YAML lê como `null`) é vazia.

Veja [Várias bases e domain.abstracts](SchemaExample-Extend.md#several-bases-and-domainabstracts).

### Definir a entidade como view {#set-entity-as-view}

Este exemplo define a entidade **Users** como view, porque sua tabela é gerenciada por um sistema externo.
O push não cria tabela para uma entidade view, e os comandos de stage não a alteram.
(Isto é uma tabela ou view do banco de dados; as [views do esquema](Views.md), `infrastructure.views`, são outra coisa.)

```yaml
domain:
  entities:
    ...
    - name: Users
      view: true
      extends: Basics
      primaryKey: ["username"]
      uniqueKey: ["email"]
      properties:
        - name: username
          length: 32
          required: true
        - name: firstname
          required: true
        - name: lastname
    ...
```

## Propriedade {#property}

| Chave           | Descrição                                                                           | Obrigatória | Padrão     |
|---------------|-------------------------------------------------------------------------------------|:--------:|:----------:|
| name          | Nome da propriedade.                                                                | sim      |            |
| description   | O que é a propriedade. Uma propriedade herdada mantém a sua.                        |          |            |
| type          | Tipo da propriedade (veja [Tipos de propriedade](#property-types)).                 |          | string     |
| length        | Comprimento de uma propriedade string, ou as dimensões de um `vector`.              |          | veja abaixo |
| required      | A propriedade não pode ser nula.                                                    |          | false      |
| autoIncrement | O valor é gerado pelo banco de dados (ou pela API, em uma fonte Http).              |          | false      |
| enum          | Nome do enum ao qual o valor deve pertencer.                                        |          |            |
| view          | A propriedade não é armazenada: seu valor vem de `readExp`.                         |          | false      |
| default       | Expressão avaliada pelo λORM para definir o valor quando um registro é inserido.    |          |            |
| readExp       | Expressão de leitura, resolvida na fonte (banco de dados).                          |          |            |
| readValue     | Expressão avaliada pelo λORM sobre o valor lido da fonte.                           |          |            |
| writeValue    | Expressão avaliada pelo λORM sobre o valor antes de ser gravado.                    |          |            |
| key           | Valor fixo usado para filtrar leituras e atualizações, e atribuído na inserção.     |          |            |
| pii           | O tipo de dado pessoal que ela contém (`email`, `phone`, `card`, `id`, `name` ou outra palavra), para que uma view possa mascará-lo, aplicar hash ou excluí-lo (veja [Dados pessoais](Views.md#personal-data-pii)). |  |  |

### Tipos de propriedade {#property-types}

| Tipo      | Valor em JSON            | Coluna criada pelo push (por padrão)                                                       |
|-----------|--------------------------|--------------------------------------------------------------------------------------------|
| string    | string                   | `VARCHAR(length)`; sem `length`: `TEXT` no PostgreSQL, `VARCHAR(80)` nos demais mecanismos (Oracle `VARCHAR2`, SqlServer `NVARCHAR`) |
| integer   | number                   | `INTEGER` (Oracle `NUMBER(10)`)                                                            |
| decimal   | number                   | `DECIMAL(10,4)` (Oracle `NUMBER(19,4)`)                                                    |
| boolean   | boolean                  | `BOOLEAN` (SqlServer `BIT`, Oracle `CHAR(1)`)                                              |
| dateTime  | ISO 8601 text            | `TIMESTAMP` (PostgreSQL), `DATETIME` (MySQL, MariaDB, SqlServer, SQLite), `DATE` (Oracle)  |
| date      | ISO 8601 text            | `DATE`                                                                                     |
| time      | text (`HH:mm:ss`)        | `TIME` (Oracle `DATE`)                                                                     |
| json      | objeto ou lista          | `JSONB` (PostgreSQL), `JSON` (MySQL, MariaDB, SQLite), `NVARCHAR(MAX)` (SqlServer), `CLOB` (Oracle) |
| text      | string                   | `TEXT` (Oracle `CLOB`)                                                                     |
| point     | GeoJSON `Point`          | `geography(Point, 4326)` (PostgreSQL com PostGIS), `POINT SRID 4326` (MySQL), `POINT` (MariaDB), `geography` (SqlServer), `SDO_GEOMETRY` (Oracle com Spatial), `TEXT` (SQLite, sem as funções geo) |
| vector    | number[]                 | `vector(length)` (PostgreSQL com pgvector), `VECTOR(length)` (MariaDB 11.7, SQL Server 2025), `VECTOR(length, FLOAT32)` (Oracle 23ai); não no MySQL, SQLite nem MongoDB |

No MongoDB, cada valor é armazenado como um campo do documento (um `point` como GeoJSON).

- **json**: objetos e listas são gravados e lidos como tais (não é necessário chamar `JSON.stringify` nem `JSON.parse`). Uma consulta pode ler e gravar um caminho dentro dele (`p.meta.address.city`); veja [JSON, vetores e pontos](../queries/JsonVectorsPoints.md).
- **text**: um texto longo, sem `length`. É uma string nas expressões: um valor que parece uma data é gravado e lido tal como é.
- **point**: um ponto GeoJSON, `{ "type": "Point", "coordinates": [longitude, latitude] }`, gravado e lido como tal; é usado com `distance`, `within` e `inside`.
- **vector**: uma lista de números cujas dimensões são o seu `length` (por exemplo, as 1536 de um embedding); é usado com `cosineDistance`, `l2Distance` e `innerProduct`.
- **dateTime**: no PostgreSQL, o valor é gravado com milissegundos e seu deslocamento, de modo que uma coluna `timestamptz` (veja `dbType` em [Mapeamento de propriedade](SchemaDefinition-Infrastructure.md#property-mapping)) preserva o instante exato.
- **string sem comprimento**: no PostgreSQL é ilimitada (`TEXT`); nos demais mecanismos é `VARCHAR(80)`, então defina `length` quando um valor puder ser mais longo.
- `''`, `0` e `false` são valores, nunca NULL (o Oracle é a exceção: ele armazena `''` como NULL).

Veja também [Mecanismos de banco de dados](Engines.md) para as diferenças entre os mecanismos.

Neste exemplo, `name` não tem comprimento, `settings` é um objeto JSON, `createdAt` uma data e hora, `location` um ponto e `embedding` um vetor de 1536 dimensões:

```yaml
domain:
  entities:
    - name: Products
      primaryKey: ["id"]
      properties:
        - name: id
          length: 36
          required: true
        - name: name                # TEXT on PostgreSQL, VARCHAR(80) elsewhere
          required: true
        - name: settings
          type: json                # { "color": "red", "tags": ["a", "b"] } in and out as an object
        - name: createdAt
          type: dateTime
        - name: location
          type: point               # { "type": "Point", "coordinates": [-58.38, -34.6] }
        - name: embedding
          type: vector
          length: 1536
```

### Definir a propriedade como view e readExp {#set-property-as-view-and-readexp}

Uma propriedade view não é armazenada no banco de dados (o push não cria coluna para ela): seu valor é calculado na leitura, com a expressão em **readExp**.
Neste exemplo, `fullName` é construída a partir de `lastname` e `firstname`.

```yaml
domain:
  entities:
    ...
    - name: Users
      extends: Basics
      primaryKey: ["username"]
      uniqueKey: ["email"]
      properties:
        - name: username
          length: 32
          required: true
        - name: firstname
          required: true
        - name: lastname
          required: true
        - name: fullName
          view: true
          readExp: concat(lastname,", ",firstname)
    ...
```

**readExp** também pode ser definida em uma propriedade armazenada: a expressão é aplicada na leitura, e nada muda na gravação.
Como é traduzida para a linguagem da fonte, ela só pode usar funções que o λORM traduz (`concat`, `substring`, `upper`, `iif`…).

### Valor padrão na propriedade {#default-value-in-property}

Quando um registro é inserido sem valor para a propriedade, a expressão em **default** é avaliada pelo λORM (não pelo banco de dados) e seu resultado é gravado.
Neste exemplo, o `id` de um grupo é construído a partir de seu nome.

```yaml
domain:
  entities:
    - name: Groups
      extends: Basics
      primaryKey: ["id"]
      uniqueKey: ["name"]
      properties:
        - name: id
          length: 32
          default: lower(substring(replace(name," ","-"),0,32))
          required: true
        - name: name
          length: 32
          required: true
```

Um `default` também pode ler o [contexto](Context.md) de quem executa a consulta, por exemplo `default: context.tenant`.

### Valor de leitura e gravação na propriedade {#read-and-write-value-in-property}

**readValue** e **writeValue** são avaliadas pelo λORM: **writeValue** transforma o valor antes de ser gravado, e **readValue** transforma o valor lido do banco de dados.
Neste exemplo, o e-mail é armazenado criptografado e retornado descriptografado; a chave vem de uma variável de ambiente.

```yaml
domain:
  entities:
    ...
    - name: Users
      extends: Basics
      primaryKey: ["username"]
      uniqueKey: ["email"]
      properties:
        - name: username
          length: 32
          required: true
        - name: email
          required: true
          length: 255
          writeValue: encrypt(lower(email),"${USERS_SECRET_KEY}")
          readValue: decrypt(email,"${USERS_SECRET_KEY}")
    ...
```

O banco de dados guarda o que `writeValue` dá, então uma propriedade com `readValue` não pode ser comparada em um
`filter`, um `having` ou um `sort`: isso é um erro que diz o porquê, em vez de uma
consulta que não encontra nada. Se ela é nula (`isNull(p.email)`) e `count` funcionam como sempre.

### Valor de chave na propriedade {#key-value-in-property}

O valor definido em **key** é usado como filtro nas consultas de leitura, atualização e exclusão, e é atribuído à propriedade quando um registro é inserido.

Isso é útil para definir várias entidades sobre a mesma tabela ou coleção.
Neste exemplo, uma tabela **Locations** armazena países, estados e cidades, e cada um é tratado como uma entidade separada:

```yaml
domain:
  entities:
    - name: Locations
      abstract: true
      primaryKey: ["type","code"]
      uniqueKey: ["type","name"]
      properties:
        - name: code
          required: true
          length: 16
        - name: type
          required: true
          length: 16
        - name: name
          required: true
    - name: Countries
      extends: Locations
      properties:
        - name: type
          key: 'country'
    - name: States
      extends: Locations
      properties:
        - name: type
          key: 'state'
    - name: Cities
      extends: Locations
      properties:
        - name: type
          key: 'city'
infrastructure:
  mappings:
    - name: default
      entities:
        - name: Locations
          abstract: true
          mapping: TBL_LOCATIONS
          properties:
            - name: code
              mapping: CODE
            - name: type
              mapping: TYPE
            - name: name
              mapping: NAME
        - name: Countries
          extends: Locations
        - name: States
          extends: Locations
        - name: Cities
          extends: Locations
```

## Índice {#index}

| Chave    | Descrição                                                                                         | Obrigatória |
|----------|---------------------------------------------------------------------------------------------------|:--------:|
| name     | Nome do índice.                                                                                   | sim      |
| fields   | Propriedades do índice.                                                                           | sim      |
| type     | Um tipo de índice do mecanismo: `hnsw` ou `ivfflat` para um vetor, `spatial` para um ponto.       |          |
| distance | A distância de um índice vetorial: `cosine`, `l2` ou `ip`.                                        |          |
| unique   | Um índice único (`CREATE UNIQUE INDEX`; no MongoDB, um índice único). `uniqueKey` continua sendo a chave natural da entidade. |          |

O push cria cada índice com o template do dialeto para o seu `type` (e `distance`); um dialeto sem esse template não o suporta. Hoje `hnsw` existe no PostgreSQL, MariaDB e Oracle, `ivfflat` apenas no PostgreSQL, e `spatial` no PostgreSQL (GIST), MySQL, MariaDB e SQL Server. No MongoDB (Atlas), um índice vetorial é um índice de busca vetorial, e os seus outros campos são aqueles pelos quais a busca filtra (veja [Vetores](../queries/JsonVectorsPoints.md#vectors)).

```yaml
domain:
  entities:
    - name: Documents
      primaryKey: ["id"]
      indexes:
        - { name: ix_title, fields: [title] }
        - { name: ix_embedding, fields: [embedding], type: hnsw, distance: cosine }
      properties:
        - { name: id, type: integer, autoIncrement: true }
        - { name: title, length: 200 }
        - { name: embedding, type: vector, length: 1536 }
    - name: Stores
      primaryKey: ["id"]
      indexes:
        - { name: ix_location, fields: [location], type: spatial }
      properties:
        - { name: id, type: integer, autoIncrement: true }
        - { name: location, type: point, required: true }
```

## Relação {#relation}

| Chave       | Descrição                                                                                           | Obrigatória | Padrão    |
|-----------|-----------------------------------------------------------------------------------------------------|:--------:|:---------:|
| name      | Nome da relação.                                                                                    | sim      |           |
| description | O que é a relação. Uma relação herdada mantém a sua.                                                |          |           |
| from      | Propriedade desta entidade, ou uma lista de propriedades para uma relação de vários campos.         | sim      |           |
| entity    | Entidade relacionada.                                                                               | sim      |           |
| to        | Propriedade da entidade relacionada, ou uma lista com tantas propriedades quanto `from`.            | sim      |           |
| type      | Tipo da relação (veja abaixo).                                                                      |          | oneToMany |
| composite | Os registros relacionados fazem parte desta entidade (veja [Entidade composta](SchemaDefinition-Composite.md)). |  | false |
| weak      | O push não cria chave estrangeira para a relação (por exemplo, entre entidades em fontes diferentes). |        | false     |
| target    | Nome da relação inversa criada na entidade relacionada.                                             |          |           |

O tipo da relação determina o que ela retorna:

| Tipo      | Significado                                                          | Retorna         |
|-----------|----------------------------------------------------------------------|-----------------|
| oneToMany | Muitos registros desta entidade referenciam um registro de `entity`. | um objeto       |
| manyToOne | Muitos registros de `entity` referenciam este registro.              | uma lista       |
| oneToOne  | Um registro desta entidade se relaciona com um registro de `entity`. | um objeto       |

Observe que os nomes dizem quantos registros **desta** entidade existem para cada registro de `entity`: um pedido tem uma relação `oneToMany` com o seu cliente (muitos pedidos, um cliente), e o cliente uma relação `manyToOne` com os seus pedidos.
Relações `manyToOne` são sempre fracas (weak).

### Relação de vários campos {#relation-of-several-fields}

Quando a chave da entidade relacionada tem mais de um campo, `from` e `to` são listas do mesmo comprimento, emparelhadas em ordem:

```yaml
relations:
  - name: area
    from: [locationId, areaId]
    entity: Areas
    to: [locationId, code]
```

### Relação target {#target-relation}

Com **target**, a relação inversa é criada na entidade relacionada.
Por exemplo, se a entidade **DeviceStatuses** tem uma relação com **Devices** com `target: statuses`, uma relação chamada **statuses** é criada em **Devices**.
O tipo da relação target depende do tipo da relação de origem:

| Origem    | Target    |
|-----------|-----------|
| oneToMany | manyToOne |
| oneToOne  | oneToOne  |

```yaml
domain:
  entities:
    - name: DeviceStatuses
      extends: Basics
      primaryKey: ["id"]
      indexes:
        - name: time
          fields: ["time"]
      properties:
        - name: id
          type: integer
          required: true
          autoIncrement: true
        - name: deviceId
          length: 32
          required: true
        - name: time
          type: dateTime
      relations:
        - name: device
          from: deviceId
          entity: Devices
          to: id
          target: statuses
```

## Restrição {#constraint}

| Chave       | Descrição                           | Obrigatória |
|-----------|-------------------------------------|:--------:|
| message   | Mensagem retornada quando falha.    | sim      |
| condition | Expressão booleana a avaliar.       | sim      |

As restrições são expressões avaliadas pelo λORM quando um registro é inserido ou atualizado.
O ORM também cria restrições a partir de outras definições, por exemplo:

- Uma propriedade obrigatória recebe uma restrição que verifica que ela não é nula.
- Uma propriedade cujo tipo é um **enum** recebe uma restrição que verifica que o valor pertence ao enum.

Você pode adicionar suas próprias restrições com uma **message** e uma **condition**: quando a condição não é atendida, a gravação falha com a mensagem.
Neste exemplo, são validados o formato do e-mail e a ordem de duas datas:

```yaml
domain:
  entities:
    - name: Users
      properties:
        ...
        - name: email
          required: true
          length: 255
          writeValue: encrypt(lower(email),"${USERS_SECRET_KEY}")
          readValue: decrypt(email,"${USERS_SECRET_KEY}")
      constraints:
        - message: invalid email
          condition: test(email,"^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$")
    - name: Files
      properties:
        - name: id
          length: 255
          required: true
        - name: type
          length: 16
          required: true
          enum: FileType
        - name: deviceId
          length: 32
          required: true
        - name: startDate
          type: dateTime
          required: true
        - name: endDate
          type: dateTime
          required: true
      constraints:
        - message: endDate cannot be less than startDate
          condition: startDate<=endDate
```

## Procedimentos e funções {#procedure}

Os procedimentos e funções do banco que podem ser chamados. Só os declarados aqui podem ser chamados: não há SQL do cliente.

| Chave | Descrição | Obrigatória |
|---|---|:---:|
| name | Seu nome no domínio. | sim |
| kind | `procedure` (o padrão) ou `function`. | |
| parameters | Cada um com seu `name`, `type` (`string` por padrão) e `mode`: `in` (o padrão), `out` ou `inout`. Os de uma função são `in`. | |
| result | A entidade das linhas que responde, quando responde linhas. | |
| returns | O tipo do valor de uma função. | |

Seus nomes no banco, e os dos seus parâmetros, vão no [mapeamento](SchemaDefinition-Infrastructure.md#mapping):

```yaml
domain:
  procedures:
    - name: countCustomers
      parameters:
        - name: country
        - name: total
          type: integer
          mode: out
    - name: customersOf
      kind: function
      parameters:
        - name: country
      result: Customers
    - name: withTax
      kind: function
      parameters:
        - name: price
          type: decimal
      returns: decimal
infrastructure:
  mappings:
    - name: shop
      procedures:
        - name: countCustomers
          mapping: sp_count_customers
          parameters:
            - name: country
              mapping: p_country
            - name: total
              mapping: p_total
        - name: customersOf
          mapping: customers_of
        - name: withTax
          mapping: with_tax
```

São chamados com [`POST /call/{name}`](../data-gateway/Rest.md#call), e o papel precisa da ação `call`. Uma função também pode ser
usada pelo seu nome dentro de uma consulta, e é executada no banco:

```ts
Customers.filter(p => p.id == 1).map(p => ({ name: p.name, total: withTax(p.id) }))
```

Funcionam em PostgreSQL, MySQL, MariaDB, SQL Server e Oracle. As linhas de um procedimento saem do seu último parâmetro no
PostgreSQL (`OUT refcursor`) e no Oracle (`SYS_REFCURSOR`), que não é declarado. No SQL Server, uma função usada em uma consulta
é mapeada com seu schema (`dbo.with_tax`). Os demais motores respondem um erro.
