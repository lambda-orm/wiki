# Read {#read}

Mostra os mapeamentos dos bancos de dados de um stage como eles são, sem compará-los com o modelo: por mapeamento, as
tabelas com as suas colunas, chaves primária e única, índices e relações. Cada coluna tem o seu tipo nativo em `dbType`
(`varchar`, `int4`, `timestamptz`, `nvarchar`), o seu `length` real e, quando o tipo os tem, `precision` e `scale`.
Para ver só o que difere do modelo, use [fetch](Fetch.md). Veja [Read](../../schema/SchemaSynchronization-Fetch.md#read).

## Opções {#options}

| Opção | Abreviação | Descrição |
| :-- | :-- | :-- |
| workspace | `-w` | Caminho do projeto (padrão: o diretório atual). |
| stage | `-s` | Nome do stage (padrão: o primeiro stage do esquema). |
| envfile | `-e` | Lê um arquivo de variáveis de ambiente. |
| output | `-o` | Formato de saída: `json`, `beautiful`, `light` ou `yaml`. |
| sources | | Somente estas fontes do stage, separadas por vírgulas. |
| entities | | Somente estas entidades, separadas por vírgulas (uma tabela que o modelo não tem, pelo seu nome). |

## Exemplo {#example}

```sh
lambdaorm read -w lab/countries -e lab/countries/.env -o yaml --entities Orders,Customers > mapping.yaml
```

Resultado:

```yaml
- name: default
  entities:
    - name: Customers
      mapping: customers
      properties:
        - { name: id, mapping: id, type: integer, dbType: int, required: true, autoIncrement: true, primaryKey: true }
        - { name: code, mapping: code, type: string, dbType: varchar, required: true, length: 20 }
        - { name: balance, mapping: balance, type: decimal, dbType: decimal, precision: 10, scale: 4 }
      primaryKey: [id]
      uniqueKey: [code]
    - name: Orders
      ...
```
