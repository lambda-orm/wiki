# Introspect

This page explains introspect, which updates the schema from the structure of a JSON data file and then pushes the changes to the sources (databases): the CLI command `lambdaorm introspect` and the `orm.stage.introspect()` method.
Use it to start a model from data you already have (an export, the answer of an API) instead of writing the entities by hand.

Introspect:

1. Deduces the entities, properties and relations from the data and adds them to the schema file.
2. Runs a [push](SchemaSynchronization-Push.md) of the entities it creates or changes (not of the whole stage), so the databases of the stage get the new tables and columns.

The data is not imported; to import it too, use [incorporate](SchemaSynchronization-Incorporate.md).

A key is inferred only from a name that says so (`id`, `<entity>Id`, `code`, `<entity>Code`, `key`, `uuid`, `name`) or
from a property that is unique in 100 values or more: a latitude or a phone code that happens to be unique in a few rows
is not a key. Rows without a key get an `id`, and an object without one (a position, an address) becomes a `json`
property. With `sources: ['S']` in the options, the new entities go to the source `S`; one that the conditions of the
stage route to another source is an error.

## CLI

```sh
lambdaorm introspect -d countries.json -n countries
```

| Option | Description |
|--------|-------------|
| `-d`, `--data` | JSON data file (or the data as inline JSON). Required. |
| `-n`, `--name` | Name of the root entity (default: the name of the file). |
| `-w`, `--workspace` | Folder of the project (default: the current folder). |
| `-s`, `--stage` | Name of the stage (default: the first stage). |
| `-e`, `--envfile` | File of environment variables to read. |

This command updates `lambdaORM.yaml` with the structure of the data in `countries.json`, with `Countries` as the root entity, and pushes the changes.
Like push, it writes the model of the stage and the DDL applied to each source in the `orm_state` folder:

```sh
├── countries.json
├── lambdaORM.yaml
└── orm_state
    ├── default-model.json
    └── <source>
        └── V<yyMMddHHmmss>__push.sql
```

DDL applied (MySQL):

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

See the [CLI lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/12-introspect).

## Node

`orm.stage.introspect(data, name, options)` receives the data, the name of the root entity and, optionally, the query options (for example the stage):

```typescript
import { Orm } from '@lambdaorm/lib'
(async () => {
	const workspace = process.cwd()
	const orm = new Orm()
	try {
		const data = JSON.parse(await orm.helper.fs.read(workspace + '/countries.json') || '{}')
		await orm.init(workspace + '/lambdaORM.yaml')
		await orm.stage.introspect(data, 'countries', { stage: 'default' })
	} catch (e) {
		console.log(e)
	} finally {
		await orm.end()
	}
})()
```

As a result:

- The `lambdaORM.yaml` file is updated with the structure deduced from the data.
- The databases of the stage are updated with the new schema.
- The model of the stage and the applied DDL are written in the `orm_state` folder.

With `dryRun: true`, introspect only answers what it would do, and writes, pushes and imports nothing: `{ schema, data,
queries, undo }`, the schema, the rows `incorporate` would import, the push plan and the sentences that undo it.

```typescript
const preview = await orm.stage.introspect(data, 'countries', { stage: 'default', dryRun: true })
console.log(preview.queries.map(p => p.sentence))
```

See the [Node lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/12-introspect).
