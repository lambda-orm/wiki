# Introspect {#introspect}

Esta página explica introspect, que actualiza el esquema a partir de la estructura de un archivo de datos JSON y luego aplica los cambios a las fuentes (bases de datos), y cómo correrlo con `dgw introspect` o desde una aplicación.
Úsalo para empezar un modelo a partir de datos que ya tienes (una exportación, la respuesta de una API) en lugar de escribir las entidades a mano.

Introspect:

1. Deduce las entidades, propiedades y relaciones a partir de los datos y las añade al archivo del esquema.
2. Ejecuta un [push](SchemaSynchronization-Push.md) de las entidades que crea o cambia (no de todo el stage), de modo que las bases de datos del stage reciben las nuevas tablas y columnas.

Los datos no se importan; para importarlos también, se usa [incorporate](SchemaSynchronization-Incorporate.md).

Una clave se deduce solo de un nombre que lo dice (`id`, `<entity>Id`, `code`, `<entity>Code`, `key`, `uuid`, `name`)
o de una propiedad única en 100 valores o más: una latitud o un código telefónico que en pocas filas resulta único no
es una clave. Las filas sin clave reciben un `id`, y un objeto sin ella (una posición, una dirección) es una propiedad
`json`. Con `--source S`, las entidades nuevas van a la fuente `S`; una que las condiciones del
stage llevan a otra fuente es un error.

## dgw {#dgw}

El gateway corre introspect en el workspace del esquema, como un job de su puerto de
[management](../data-gateway/Admin.md#the-commands): muestra la vista previa (cómo cambia `lambdaORM.yaml`, las filas
de los datos y las sentencias del push) y pregunta antes de correrlo.

```sh
dgw introspect -d @countries.json -n Countries
```

| Opción | Descripción |
|--------|-------------|
| `-d`, `--data` | Los datos: un JSON, `@archivo` o `-` (stdin). Obligatorio. |
| `-n`, `--name` | Nombre de la entidad raíz. Obligatorio. |
| `--stage` | Nombre del stage (por defecto: el stage por defecto del rol). |
| `--source` | La fuente de las entidades nuevas. |
| `--dry-run` | Muestra la vista previa y no cambia nada. |
| `--yes`, `-y` | Lo corre sin preguntar (un pipeline). |

`dgw introspect` actualiza `lambdaORM.yaml` con la estructura de los datos de `countries.json`, con `Countries` como entidad raíz, y aplica los cambios.
Igual que push, escribe en la carpeta `orm_state` el modelo del stage y el DDL aplicado a cada fuente:

```sh
├── countries.json
├── lambdaORM.yaml
└── orm_state
    ├── default-model.json
    └── <source>
        └── V<yyMMddHHmmss>__push.sql
```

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

Ver el [laboratorio de la CLI](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/12-introspect).

## Desde una aplicación {#from-an-application}

`createAdmin` del [cliente de Node](../clients/node/index.md) corre introspect en el management del gateway, con los datos y el nombre de la entidad raíz:

```typescript
import { apiKey, createAdmin } from '@lambdaorm/data-gateway-client-node'
import fs from 'fs'

(async () => {
	const admin = createAdmin('http://localhost:9292')
	await admin.login(apiKey(process.env.LAB_API_KEY!))
	try {
		const data = JSON.parse(fs.readFileSync('countries.json', 'utf-8'))
		// the preview: the diff of the lambdaORM.yaml, the rows and the sentences of its push
		const preview = await admin.preview('lab', 'introspect', { stage: 'default', data, name: 'Countries' })
		console.log(preview.diff, preview.sentences)
		const job = await admin.command('lab', 'introspect', { stage: 'default', data, name: 'Countries' })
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
- El modelo del stage y el DDL aplicado se escriben en la carpeta `orm_state`.

`dgw introspect --dry-run -o json` solo responde lo que haría, y no escribe, ni hace push, ni importa nada: el diff
de `lambdaORM.yaml`, las filas que `incorporate` importaría y las sentencias del push.

Ver el [laboratorio de Node](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/12-introspect).
