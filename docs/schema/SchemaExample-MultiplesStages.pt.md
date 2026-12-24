# Múltiplos stages {#multiple-stages}

Esta página mostra um esquema com dois stages: o mesmo modelo armazenado em dois bancos de dados diferentes.

Um stage é um cenário de uso. Vários stages podem ser definidos por diferentes motivos, por exemplo:

- Para executar o mesmo modelo de negócio no Oracle e no SQL Server e comparar seu desempenho.
- Para usar um stage como origem e outro como destino de uma migração de dados.
- Para usar um stage para leituras e outro para gravações.
- Para usar um stage para o ambiente de desenvolvimento e outro para o ambiente de QA.

## Da entidade à sua tabela {#entity-to-table}

A mesma consulta em dois stages. O stage escolhe a fonte de cada entidade; a fonte tem seu dialeto, sua conexão e seu
mapeamento, que dá a tabela e as colunas:

![A mesma consulta em dois stages: em production cada entidade vai para o seu próprio banco de dados, com seu mapeamento; em development todas vão para um SQLite, com os nomes do domínio](images/stages-sources-mappings.svg)

- Em `production`, `Customers` vai para o PostgreSQL, `Orders` para o SQL Server e o resto para o Oracle, cada uma com os
  nomes do seu banco de dados.
- Em `development`, uma fonte sem condição recebe todas as entidades: um SQLite com os nomes do domínio.

A infraestrutura da imagem:

```yaml
infrastructure:
  mappings:
    - name: domain                                             # vazio: os nomes do domínio
    - name: crm
      entities:
        - name: Customers
          mapping: tbl_customers
          properties:
            - { name: id, mapping: customer_id }
            - { name: name, mapping: full_name }
    - name: erp
      entities:
        - name: Orders
          mapping: ORDER_HEAD
          properties:
            - { name: id, mapping: ORDER_ID }
            - { name: customerId, mapping: CUSTOMER_ID }
            - { name: total, mapping: AMOUNT }
    - name: catalog
      entities:
        - name: Products
          mapping: PRODUCT
          properties:
            - { name: id, mapping: PRODUCT_ID }
            - { name: name, mapping: TITLE }
  sources:
    - { name: local, dialect: SQLite, mapping: domain, connection: $CNN_LOCAL }
    - { name: crm, dialect: PostgreSQL, mapping: crm, connection: $CNN_CRM }
    - { name: erp, dialect: SqlServer, mapping: erp, connection: $CNN_ERP }
    - { name: catalog, dialect: Oracle, mapping: catalog, connection: $CNN_CATALOG }
  stages:
    - name: production
      sources:
        - { name: crm, condition: 'entity == "Customers"' }
        - { name: erp, condition: 'entity == "Orders"' }
        - { name: catalog }                                    # o resto
    - name: development
      sources:
        - { name: local }                                      # todas as entidades
```

Mudar de stage não muda a consulta nem o domínio. Como as condições escolhem a fonte:
[Stage com várias fontes](SchemaExample-StageMultiplesSources.md).

## Exemplo de esquema {#schema-example}

Neste esquema, `stage1` usa um banco de dados MySQL com os nomes padrão (`mapping1` está vazio), e `stage2` usa um banco de dados PostgreSQL cujas tabelas e colunas têm outros nomes (`mapping2`).
A mesma consulta produz o mesmo resultado nos dois stages.

![esquema](images/schema3.svg)

```yaml
domain:
  entities:
    - name: Countries
      primaryKey: ["iso3"]
      uniqueKey: ["name"]
      properties:
        - name: name
          required: true
        - name: iso3
          length: 3
          required: true
      relations:
        - name: states
          type: manyToOne
          composite: true
          from: iso3
          entity: States
          to: countryCode
    - name: States
      primaryKey: ["id"]
      uniqueKey: ["countryCode", "name"]
      properties:
        - name: id
          type: integer
          required: true
        - name: name
          required: true
        - name: countryCode
          required: true
          length: 3
      relations:
        - name: country
          from: countryCode
          entity: Countries
          to: iso3
infrastructure:
  mappings:
    - name: mapping1
    - name: mapping2
      entities:
        - name: Countries
          mapping: TBL_COUNTRIES
          properties:
            - name: iso3
              mapping: ISO3
            - name: name
              mapping: NAME
        - name: States
          mapping: TBL_STATES
          properties:
            - name: id
              mapping: ID
            - name: name
              mapping: NAME
            - name: countryCode
              mapping: COUNTRY_CODE
  sources:
    - name: source1
      dialect: MySQL
      mapping: mapping1
      connection: $CNN_MYSQL
    - name: source2
      dialect: PostgreSQL
      mapping: mapping2
      connection: $CNN_POSTGRES
  stages:
    - name: stage1
      sources:
        - name: source1
    - name: stage2
      sources:
        - name: source2
```

**Variáveis de ambiente:**

```sh
CNN_MYSQL={"host":"localhost","port":3306,"user":"test","password":"test","database":"test"}
CNN_POSTGRES={"host":"0.0.0.0","port":5433,"user":"test","password":"test","database":"test"}
```

## Laboratórios {#labs}

- [CLI - dois stages](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/03-two-stages)
