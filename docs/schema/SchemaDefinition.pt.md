# Definição {#definition}

Esta página é a referência do arquivo do esquema (`lambdaORM.yaml`): sua estrutura e todas as chaves de suas seções `domain`, `application` e `infrastructure`, com um exemplo para cada uma.
Use-a quando escrever ou revisar um esquema; para um primeiro contato, comece com [Uso do esquema](Schema-Use.md) e o [exemplo básico](SchemaExample-Basic.md).

O esquema contém toda a configuração de que o ORM precisa. Ele separa o modelo de negócio (**domain**) da persistência dos dados (**infrastructure**):

- No domínio, as entidades e os enums que representam o modelo de negócio são completamente limpos, sem nenhum atributo que os acople à persistência.
- Todas as consultas são escritas sobre o modelo de negócio, de modo que ficam desacopladas do modelo físico dos dados.
- Na infraestrutura, define-se tudo o que é necessário para armazenar e ler os dados nas diferentes fontes.

O esquema pode ser escrito em um arquivo YAML ou JSON; o gateway o carrega do seu workspace (veja [Uso do esquema](Schema-Use.md)).

Todas as expressões usadas para definir condições e ações são avaliadas pelo mecanismo de expressões [3xpr](https://www.npmjs.com/package/3xpr) (veja [Expressões no esquema](SchemaDefinition-Expressions.md)), e qualquer valor pode vir de uma variável de ambiente (veja [Variáveis de ambiente](SchemaDefinition-EnvironmentVariables.md)).

## Estrutura {#structure}

```yaml
name: string
description: string
version: string
domain:
  enums:
    - name: string
      extends: string
      abstract: boolean
      description: string
      values:
        - name: string
          value: any
          description: string
  entities:
    - name: string
      abstract: boolean
      extends: string | string[]
      singular: string
      view: boolean
      primaryKey: string[]
      uniqueKey: string[]
      required: string[]
      description: string
      properties:
        - name: string
          type: string | integer | decimal | boolean | dateTime | date | time | json | point | vector
          length: number
          required: boolean
          autoIncrement: boolean
          view: boolean
          enum: string
          key: string
          pii: email | phone | card | id | name | string
          default: expression
          readExp: expression
          readValue: expression
          writeValue: expression
          description: string
      indexes:
        - name: string
          fields: string[]
          unique: boolean
          type: string
          distance: cosine | l2 | ip
      relations:
        - name: string
          type: oneToMany | manyToOne | oneToOne
          from: string | string[]
          entity: string
          to: string | string[]
          composite: boolean
          weak: boolean
          target: string
          description: string
      constraints:
        - message: string
          condition: expression
      observability:
        trace: expression
  abstracts:              # the same keys as entities
    - name: string
application:
  projects:
    - name: string            # the prefix of its listeners and tasks: <project>.<name>
      file: string            # the file of the project (or content: [...] here)
infrastructure:
  mappings:
    - name: string
      extends: string
      entities:
        - name: string
          mapping: string
          abstract: boolean
          extends: string
          sequence: string
          filter: expression
          http: object
          grpc: object
          mcp: object
          properties:
            - name: string
              mapping: string
              readMappingExp: expression
              dbType: string
              previousMapping: string
  sources:
    - name: string
      dialect: MySQL | PostgreSQL | SQLjs | MongoDB | Http | Grpc | Mcp | …   # every dialect: Engines
      mapping: string
      connection: object | string | environment variable
  stages:
    - name: string
      sources:
        - name: string
          condition: expression
      seed: string[]
  views:
    - name: string
      pii: mask | hash | exclude
      description: string
      entities:
        - name: string
          childs: boolean
          filter: expression
          description: string
          properties:
            - name: string
              exclude: boolean
              readExp: expression
              default: expression
              type: string
              length: number
              description: string
          relations:
            - name: string
              description: string
      roles:
        - name: string
          extends: string
          description: string
          entities:
            - name: string
              read: boolean
              write: boolean
              readExp: expression
              writeExp: expression
              properties:
                - name: string
                  read: boolean
                  write: boolean
                  readExp: expression
                  writeExp: expression
  paths:
    src: string
    state: string
    domain: string
    logs: string
  outbox:
    entities: string[]
    actions: string[]
    condition: expression
    maxAttempts: number
  migrations: {}
  crossSource:
    maxRows: number
  observability: object
  queue:
    config: object
    consumers:
      - name: string
        config: object
        subscribe: object
        execute: expression
```

## Seções principais {#main-sections}

| Chave          | Descrição                                                                                    |
|:---------------|:---------------------------------------------------------------------------------------------|
| name           | Um nome para pessoas (o λORM não o usa).                                                     |
| description    | Para que serve o esquema (o λORM não o usa).                                                 |
| version        | A versão do esquema.                                                                         |
| domain         | O modelo de negócio: enums e entidades.                                                      |
| application    | Os projetos da aplicação: consultas, scripts, listeners, tarefas e funções (veja [Aplicação](SchemaDefinition-Application.md)). |
| infrastructure | Como e onde os dados são armazenados: mapeamentos, fontes, stages, views, e os serviços opcionais (outbox, migrações, observabilidade). |

## Domínio {#domain}

As entidades e os enums do modelo de negócio têm a sua própria página: [Domínio](SchemaDefinition-Domain.md).

- [Enum](SchemaDefinition-Domain.md#enum){#enum .moved}
    - [Exemplo de enum](SchemaDefinition-Domain.md#enum-example){#enum-example .moved}
- [Entidade](SchemaDefinition-Domain.md#entity){#entity .moved}
    - [Abstract e extends na entidade](SchemaDefinition-Domain.md#abstract-and-extends-in-entity){#abstract-and-extends-in-entity .moved}
    - [Definir a entidade como view](SchemaDefinition-Domain.md#set-entity-as-view){#set-entity-as-view .moved}
- [Propriedade](SchemaDefinition-Domain.md#property){#property .moved}
    - [Tipos de propriedade](SchemaDefinition-Domain.md#property-types){#property-types .moved}
    - [Definir a propriedade como view e readExp](SchemaDefinition-Domain.md#set-property-as-view-and-readexp){#set-property-as-view-and-readexp .moved}
    - [Valor padrão na propriedade](SchemaDefinition-Domain.md#default-value-in-property){#default-value-in-property .moved}
    - [Valor de leitura e gravação na propriedade](SchemaDefinition-Domain.md#read-and-write-value-in-property){#read-and-write-value-in-property .moved}
    - [Valor de chave na propriedade](SchemaDefinition-Domain.md#key-value-in-property){#key-value-in-property .moved}
- [Índice](SchemaDefinition-Domain.md#index){#index .moved}
- [Relação](SchemaDefinition-Domain.md#relation){#relation .moved}
    - [Relação de vários campos](SchemaDefinition-Domain.md#relation-of-several-fields){#relation-of-several-fields .moved}
    - [Relação target](SchemaDefinition-Domain.md#target-relation){#target-relation .moved}
- [Restrição](SchemaDefinition-Domain.md#constraint){#constraint .moved}

## Aplicação {#application}

A aplicação é uma lista de projetos, cada um em seu próprio arquivo:

```yaml
application:
  projects:
    - name: Crm
      file: projects/crm.yaml
```

| Chave    | Descrição                                                                                              |
|:---------|:-------------------------------------------------------------------------------------------------------|
| projects | Os projetos: `name` (um identificador, o prefixo dos seus listeners e tarefas) e `file` (relativo ao esquema), ou o seu `content` escrito aqui. |

Um projeto tem pastas e elementos: [consultas](SchemaDefinition-Application.md#queries),
[scripts](SchemaDefinition-Application.md#scripts), [listeners](SchemaDefinition-Application.md#listeners), [tarefas](SchemaDefinition-Application.md#tasks) e as funções
de [expressão](SchemaDefinition-Application.md#expression-functions), de [dialeto](SchemaDefinition-Application.md#dialect-functions)
e de [transformação](SchemaDefinition-Application.md#transformation-functions). Veja
[Aplicação](SchemaDefinition-Application.md).

## Infraestrutura {#infrastructure}

Como e onde os dados são guardados tem a sua própria página: [Infraestrutura](SchemaDefinition-Infrastructure.md).

- [Mapeamento](SchemaDefinition-Infrastructure.md#mapping){#mapping .moved}
    - [Mapeamento de entidade](SchemaDefinition-Infrastructure.md#entity-mapping){#entity-mapping .moved}
        - [Abstract e extends no mapeamento de entidade](SchemaDefinition-Infrastructure.md#abstract-and-extends-in-entity-mapping){#abstract-and-extends-in-entity-mapping .moved}
        - [Filtro no mapeamento de entidade](SchemaDefinition-Infrastructure.md#filter-in-entity-mapping){#filter-in-entity-mapping .moved}
    - [Mapeamento de propriedade](SchemaDefinition-Infrastructure.md#property-mapping){#property-mapping .moved}
        - [Tipo de coluna no mapeamento de propriedade](SchemaDefinition-Infrastructure.md#column-type-in-property-mapping){#column-type-in-property-mapping .moved}
        - [Renomear uma coluna com previousMapping](SchemaDefinition-Infrastructure.md#rename-a-column-with-previousmapping){#rename-a-column-with-previousmapping .moved}
        - [Expressão de leitura no mapeamento de propriedade](SchemaDefinition-Infrastructure.md#read-expression-in-property-mapping){#read-expression-in-property-mapping .moved}
- [Fonte](SchemaDefinition-Infrastructure.md#source){#source .moved}
    - [Definir a conexão na fonte](SchemaDefinition-Infrastructure.md#set-connection-in-source){#set-connection-in-source .moved}
- [Stage](SchemaDefinition-Infrastructure.md#stage){#stage .moved}
    - [Regra de fonte](SchemaDefinition-Infrastructure.md#source-rule){#source-rule .moved}
    - [Condição na regra de fonte](SchemaDefinition-Infrastructure.md#condition-on-source-rule){#condition-on-source-rule .moved}
    - [Fonte coringa](SchemaDefinition-Infrastructure.md#catch-all-source){#catch-all-source .moved}
- [View](SchemaDefinition-Infrastructure.md#view){#view .moved}
    - [View de entidade](SchemaDefinition-Infrastructure.md#entity-view){#entity-view .moved}
    - [View de propriedade](SchemaDefinition-Infrastructure.md#property-view){#property-view .moved}
        - [Exclude na view de propriedade](SchemaDefinition-Infrastructure.md#exclude-in-property-view){#exclude-in-property-view .moved}
        - [Expressão de leitura na view de propriedade](SchemaDefinition-Infrastructure.md#read-expression-in-property-view){#read-expression-in-property-view .moved}
    - [Papel](SchemaDefinition-Infrastructure.md#role){#role .moved}
- [Paths](SchemaDefinition-Infrastructure.md#paths){#paths .moved}
- [Outbox](SchemaDefinition-Infrastructure.md#outbox){#outbox .moved}
- [Migrações](SchemaDefinition-Infrastructure.md#migrations){#migrations .moved}
- [Entre fontes](SchemaDefinition-Infrastructure.md#cross-source){#cross-source .moved}
- [Observabilidade](SchemaDefinition-Infrastructure.md#observability){#observability .moved}
- [Queue](SchemaDefinition-Infrastructure.md#queue){#queue .moved}
