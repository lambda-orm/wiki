# Fetch {#fetch}

Esta página explica o fetch, que mostra as diferenças entre as fontes (bancos de dados) de um stage e o esquema sem aplicar nenhuma alteração: o que ele compara, e como rodá-lo com `dgw fetch` ou a partir de uma aplicação.
Use-o antes de um push, para ver o que ele alteraria, ou na CI, para detectar um banco de dados que se afastou do modelo.

## O que o fetch compara {#what-fetch-compares}

O fetch lê os bancos de dados do stage e os compara com o modelo (drift). O resultado tem uma entrada por mapeamento, com as entidades que diferem:

- tabelas ausentes no banco de dados ou ausentes no modelo,
- colunas ausentes em um dos lados,
- colunas com outro tipo, comprimento ou nulabilidade,
- uma chave primária diferente,
- as chaves estrangeiras, a chave única e os índices, comparados pelas suas colunas: um banco de dados feito fora do
  λORM, com outros nomes, está sincronizado quando tem as mesmas chaves.

Cada entidade tem suas `differences`, em texto legível, e `diff`, as mesmas diferenças como dados: uma por diferença,
com `kind` (`entity`, `column`, `primaryKey`, `uniqueKey`, `index`, `foreignKey`, `field`), `name`, `property`, `state`
(`missing in the model`, `missing in the database`, `differs`), `database` e `model` (os dois valores, como
`string(60)` e `string(80)`) e `text`. **Quando os bancos de dados estão sincronizados com o modelo, nenhum mapeamento
tem entidades.**

Algumas diferenças: `foreign key (customer_id) → customers missing in the database`, `unique key: (code) in the
database, (email) in the model`, `index byName (name) missing in the model`, `index byEmail: unique in the model, not
in the database`.
No MongoDB, que não tem esquema, o fetch também informa os campos dos documentos que o modelo não tem (`field
legacyRef missing in the model`).
No SQLite ele lê a estrutura de `sqlite_master`; no PostgreSQL ele lê as colunas `geography` e `vector` com seu tipo, de modo que não mostram nenhuma diferença falsa.

Exemplo de resultado, depois de adicionar a propriedade `phone` a `Customers` no modelo, em um banco de dados que tem um índice que o modelo não tem:
- Uma view do banco é uma entidade com `view: true`. Uma coluna de identidade (`AUTO_INCREMENT`, `SERIAL`,
  `IDENTITY`, `GENERATED … AS IDENTITY`) é `autoIncrement`. `length` é só o de um texto, em caracteres (um
  `nvarchar(80)` é 80).

```yaml
- name: default
  entities:
    - name: Customers
      mapping: customers
      differences:
        - column phone missing in the database
        - index byEmail (email) missing in the model
      diff:
        - { kind: column, name: phone, property: phone, state: missing in the database, text: column phone missing in the database }
        - { kind: index, name: byEmail, state: missing in the model, database: (email), text: index byEmail (email) missing in the model }
```

Resultado quando o banco de dados está sincronizado com o modelo:

```yaml
- name: default
  entities: []
```

## dgw {#dgw}

O gateway roda o fetch sobre os bancos de dados do stage, como um job da sua porta de
[management](../data-gateway/Admin.md#the-commands); ele não muda nada, então não tem prévia:

```sh
dgw fetch --stage default -o yaml
```

| Opção | Descrição |
|--------|-------------|
| `--stage` | Nome do stage (padrão: o stage padrão do papel). |
| `-o`, `--output` | Formato de saída: `json`, `yaml`, `table`, `ndjson` ou `raw` (sem ele, um resumo em palavras). |
| `--source` | Só esta fonte do stage. |
| `--entities` | Só estas entidades, separadas por vírgulas. |

**O comando termina com código 1 quando há diferenças** (e 0 quando os bancos de dados estão sincronizados), então pode ser usado em CI para detectar drift:

```sh
dgw fetch --stage default || echo "the database differs from the model"
```

Na [IDE](../ide/Sources.md), **Compare** o roda sobre uma fonte. Veja o [laboratório da CLI](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/10-fetch).

## Read {#read}

`dgw read` (`GET …/structure` de management) dá os mapeamentos dos bancos de dados como eles são, sem compará-los
com o modelo: tabelas, colunas, chaves, índices e relações. Cada propriedade tem o seu tipo nativo em `dbType` (em
minúsculas, como o banco de dados o chama: `varchar`, `int4`, `timestamptz`, `nvarchar`), o seu `length` real e, quando
o tipo os tem, `precision` e `scale` (`numeric(10,2)` dá 10 e 2; a precisão de um tempo são os dígitos da fração de
segundo: `timestamptz(3)` dá 3, o `timestamp` do PostgreSQL 6, o `datetime` do MySQL 0).

- A chave única é a `<table>_UK` do λORM, ou então a única restrição única; qualquer outra restrição única ou índice
  único é um índice com `unique: true`, com as suas colunas na sua ordem.
- Uma relação é nomeada pelas colunas da sua chave estrangeira sem o sufixo de id (`customer_id` → `customer`), ou pela
  entidade que referencia, no singular (`Customers` → `customer`); as chaves estrangeiras que o λORM criou mantêm o
  nome da sua relação.
- No MongoDB, dá os campos de cada coleção.

```yaml
- name: default
  entities:
    - name: Customers
      mapping: customers
      properties:
        - { name: id, mapping: id, type: integer, dbType: int, required: true, autoIncrement: true, primaryKey: true }
        - { name: code, mapping: code, type: string, dbType: varchar, required: true, length: 20 }
        - { name: email, mapping: email, type: string, dbType: varchar, length: 100 }
        - { name: balance, mapping: balance, type: decimal, dbType: decimal, precision: 10, scale: 4 }
        - { name: createdAt, mapping: createdAt, type: dateTime, dbType: datetime, precision: 0 }
      primaryKey: [id]
      uniqueKey: [code]
      indexes:
        - { name: byEmail, fields: [email], unique: true }
```

```sh
dgw read --stage default --source main -o yaml > mapping.yaml
```

`--source` lê uma fonte; sem ele, todas as fontes do stage.

## A partir de uma aplicação {#from-an-application}

O `createAdmin` do [cliente de Node](../clients/node/index.md) roda o fetch no management do gateway, e `structure` lê os
mapeamentos dos bancos de dados como eles são:

```typescript
import { apiKey, createAdmin } from '@lambdaorm/data-gateway-client-node'
import fs from 'fs'

(async () => {
	const admin = createAdmin('http://localhost:9292')
	await admin.login(apiKey(process.env.LAB_API_KEY!))
	try {
		const fetch = await admin.command('lab', 'fetch', { stage: 'default' })
		const differing: any[] = (fetch.result as any[]).flatMap(p => p.entities || [])
		for (const entity of differing) {
			console.log(entity.name, entity.differences)
			// each difference as data: kind, name, property, state, database, model, text
			for (const difference of entity.diff) console.log(difference.kind, difference.state)
		}
		// only some entities (or one source: source: 'sales')
		const orders = await admin.command('lab', 'fetch', { stage: 'default', entities: ['Orders'] })
		// the databases' own mappings
		const database = await admin.structure('lab')
		fs.writeFileSync('./mappings.json', JSON.stringify(database, null, 2))
	} finally {
		await admin.logout()
	}
})()
```

Veja o [laboratório de Node](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/10-fetch).
