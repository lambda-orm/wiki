# Incorporate {#incorporate}

Esta página explica o incorporate, que atualiza o esquema a partir de um arquivo de dados JSON, envia as alterações para as fontes (bancos de dados) e importa os dados, e como rodá-lo com `dgw incorporate` ou a partir de uma aplicação.
Use-o para carregar um arquivo de dados em um banco de dados em um único passo, com o modelo deduzido dos dados.

O incorporate:

1. Deduz as entidades, propriedades e relações a partir dos dados e as adiciona ao arquivo do esquema, como faz o [introspect](SchemaSynchronization-Introspect.md).
2. Executa um [push](SchemaSynchronization-Push.md) das entidades que cria ou altera, para que os bancos de dados do stage recebam as novas tabelas e colunas.
3. Importa os dados para os bancos de dados.

## dgw {#dgw}

O gateway roda o incorporate no workspace do esquema, como um job da sua porta de
[management](../data-gateway/Admin.md#the-commands): mostra a prévia (como o `lambdaORM.yaml` muda, as linhas dos
dados e as sentenças do push) e pergunta antes de rodá-lo.

```sh
dgw incorporate -d @countries.json -n Countries
```

| Opção | Descrição |
|--------|-------------|
| `-d`, `--data` | Os dados: um JSON, `@arquivo` ou `-` (stdin). Obrigatório. |
| `-n`, `--name` | Nome da entidade raiz. Obrigatório. |
| `--stage` | Nome do stage (padrão: o stage padrão do papel). |
| `--source` | A fonte das novas entidades. |
| `--dry-run` | Mostra a prévia e não muda nada. |
| `--yes`, `-y` | Roda sem perguntar (um pipeline). |

Arquivos gerados na pasta `orm_state`:

```sh
├── orm_state
│   ├── default-data.json
│   ├── default-model.json
│   └── <source>
│       └── V<yyMMddHHmmss>__push.sql
```

- `<stage>-model.json`: o modelo do stage.
- `<stage>-data.json`: o estado da importação.
- `<source>/V<yyMMddHHmmss>__push.sql`: o DDL aplicado à fonte.

DDL aplicado (MySQL):

```sql
CREATE TABLE IF NOT EXISTS CountriesLanguages (id INTEGER  AUTO_INCREMENT,languageCode VARCHAR(4) NOT NULL ,countryName VARCHAR(32) NOT NULL ,CONSTRAINT CountriesLanguages_PK PRIMARY KEY (id));
ALTER TABLE CountriesLanguages ADD CONSTRAINT CountriesLanguages_UK UNIQUE (countryName,languageCode);
CREATE TABLE IF NOT EXISTS Languages (code VARCHAR(4) NOT NULL ,name VARCHAR(16) NOT NULL ,CONSTRAINT Languages_PK PRIMARY KEY (code));
CREATE TABLE IF NOT EXISTS Regions (code VARCHAR(2) NOT NULL ,name VARCHAR(32) NOT NULL ,CONSTRAINT Regions_PK PRIMARY KEY (code));
CREATE TABLE IF NOT EXISTS Timezones (GmtOffset INTEGER  ,name VARCHAR(32) NOT NULL ,position JSON NOT NULL ,countryName VARCHAR(32) NOT NULL ,CONSTRAINT Timezones_PK PRIMARY KEY (name));
CREATE TABLE IF NOT EXISTS Countries (name VARCHAR(32) NOT NULL ,phoneCode INTEGER NOT NULL ,priority INTEGER NOT NULL ,regionCode VARCHAR(2) NOT NULL ,CONSTRAINT Countries_PK PRIMARY KEY (name));
ALTER TABLE CountriesLanguages ADD CONSTRAINT CountriesLanguages_countries_FK FOREIGN KEY (countryName) REFERENCES Countries (name);
ALTER TABLE CountriesLanguages ADD CONSTRAINT CountriesLanguages_languages_FK FOREIGN KEY (languageCode) REFERENCES Languages (code);
ALTER TABLE Timezones ADD CONSTRAINT Timezones_countries_FK FOREIGN KEY (countryName) REFERENCES Countries (name);
ALTER TABLE Countries ADD CONSTRAINT Countries_region_FK FOREIGN KEY (regionCode) REFERENCES Regions (code);
```

Veja o [laboratório da CLI](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/13-incorporate).

## A partir de uma aplicação {#from-an-application}

O `createAdmin` do [cliente de Node](../clients/node/index.md) roda o incorporate no management do gateway, com os dados e o nome da entidade raiz:

```typescript
import { apiKey, createAdmin } from '@lambdaorm/data-gateway-client-node'
import fs from 'fs'

(async () => {
	const admin = createAdmin('http://localhost:9292')
	await admin.login(apiKey(process.env.LAB_API_KEY!))
	try {
		const data = JSON.parse(fs.readFileSync('countries.json', 'utf-8'))
		// the preview: the diff of the lambdaORM.yaml, the rows and the sentences of its push
		const preview = await admin.preview('lab', 'incorporate', { stage: 'default', data, name: 'Countries' })
		console.log(preview.diff, preview.sentences)
		const job = await admin.command('lab', 'incorporate', { stage: 'default', data, name: 'Countries' })
		console.log(job.status)
	} catch (e) {
		console.log(e)
	} finally {
		await admin.logout()
	}
})()
```

Como resultado:

- O arquivo `lambdaORM.yaml` é atualizado com a estrutura deduzida dos dados.
- Os bancos de dados do stage são atualizados com o novo esquema.
- Os dados são importados para os bancos de dados.

Veja o [laboratório de Node](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/13-incorporate).
