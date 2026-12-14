# Incorporate {#incorporate}

Esta página explica incorporate, que actualiza el esquema a partir de un archivo de datos JSON, aplica los cambios a las fuentes (bases de datos) e importa los datos, y cómo correrlo con `dgw incorporate` o desde una aplicación.
Úsalo para cargar un archivo de datos en una base de datos en un solo paso, con el modelo deducido de los datos.

Incorporate:

1. Deduce las entidades, propiedades y relaciones a partir de los datos y las añade al archivo del esquema, como hace [introspect](SchemaSynchronization-Introspect.md).
2. Ejecuta un [push](SchemaSynchronization-Push.md) de las entidades que crea o cambia, de modo que las bases de datos del stage reciben las nuevas tablas y columnas.
3. Importa los datos en las bases de datos.

## dgw {#dgw}

El gateway corre incorporate en el workspace del esquema, como un job de su puerto de
[management](../data-gateway/Admin.md#the-commands): muestra la vista previa (cómo cambia `lambdaORM.yaml`, las filas
de los datos y las sentencias del push) y pregunta antes de correrlo.

```sh
dgw incorporate -d @countries.json -n Countries
```

| Opción | Descripción |
|--------|-------------|
| `-d`, `--data` | Los datos: un JSON, `@archivo` o `-` (stdin). Obligatorio. |
| `-n`, `--name` | Nombre de la entidad raíz. Obligatorio. |
| `--stage` | Nombre del stage (por defecto: el stage por defecto del rol). |
| `--source` | La fuente de las entidades nuevas. |
| `--dry-run` | Muestra la vista previa y no cambia nada. |
| `--yes`, `-y` | Lo corre sin preguntar (un pipeline). |

Archivos generados en la carpeta `orm_state`:

```sh
├── orm_state
│   ├── default-data.json
│   ├── default-model.json
│   └── <source>
│       └── V<yyMMddHHmmss>__push.sql
```

- `<stage>-model.json`: el modelo del stage.
- `<stage>-data.json`: el estado de la importación.
- `<source>/V<yyMMddHHmmss>__push.sql`: el DDL aplicado a la fuente.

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

Ver el [laboratorio de la CLI](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/13-incorporate).

## Desde una aplicación {#from-an-application}

`createAdmin` del [cliente de Node](../clients/node/index.md) corre incorporate en el management del gateway, con los datos y el nombre de la entidad raíz:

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

- El archivo `lambdaORM.yaml` se actualiza con la estructura deducida de los datos.
- Las bases de datos del stage se actualizan con el nuevo esquema.
- Los datos se importan en las bases de datos.

Ver el [laboratorio de Node](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/13-incorporate).
