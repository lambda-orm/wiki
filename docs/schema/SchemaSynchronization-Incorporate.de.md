# Incorporate {#incorporate}

Diese Seite erklärt incorporate, das das Schema anhand einer JSON-Datendatei aktualisiert, die Änderungen auf die Quellen (Datenbanken) überträgt und die Daten importiert, und wie man es mit `dgw incorporate` oder aus einer Anwendung ausführt.
Verwenden Sie es, um eine Datendatei in einem Schritt in eine Datenbank zu laden, wobei das Modell aus den Daten abgeleitet wird.

Incorporate:

1. Leitet die Entitäten, Eigenschaften und Beziehungen aus den Daten ab und fügt sie der Schema-Datei hinzu, wie es [introspect](SchemaSynchronization-Introspect.md) tut.
2. Führt einen [Push](SchemaSynchronization-Push.md) der Entitäten aus, die er anlegt oder ändert, sodass die Datenbanken des Stages die neuen Tabellen und Spalten erhalten.
3. Importiert die Daten in die Datenbanken.

## dgw {#dgw}

Das Gateway führt incorporate im Workspace des Schemas aus, als Job seines
[Management](../data-gateway/Admin.md#the-commands)-Ports: Es zeigt die Vorschau (wie sich `lambdaORM.yaml` ändert,
die Zeilen der Daten und die Anweisungen des Push) und fragt, bevor es ihn ausführt.

```sh
dgw incorporate -d @countries.json -n Countries
```

| Option | Beschreibung |
|--------|-------------|
| `-d`, `--data` | Die Daten: ein JSON, `@Datei` oder `-` (stdin). Pflicht. |
| `-n`, `--name` | Name der Wurzelentität. Pflicht. |
| `--stage` | Name des Stages (Standard: der Standard-Stage der Rolle). |
| `--source` | Die Quelle der neuen Entitäten. |
| `--dry-run` | Zeigt die Vorschau und ändert nichts. |
| `--yes`, `-y` | Führt es ohne Nachfrage aus (eine Pipeline). |

Im Ordner `orm_state` erzeugte Dateien:

```sh
├── orm_state
│   ├── default-data.json
│   ├── default-model.json
│   └── <source>
│       └── V<yyMMddHHmmss>__push.sql
```

- `<stage>-model.json`: das Modell des Stages.
- `<stage>-data.json`: der Zustand des Imports.
- `<source>/V<yyMMddHHmmss>__push.sql`: die auf die Quelle angewendete DDL.

Angewendete DDL (MySQL):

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

Siehe das [CLI-Lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/13-incorporate).

## Aus einer Anwendung {#from-an-application}

`createAdmin` des [Node-Clients](../clients/node/index.md) führt incorporate über das Management des Gateways aus, mit den Daten und dem Namen der Wurzelentität:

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

Als Ergebnis:

- Die Datei `lambdaORM.yaml` wird mit der aus den Daten abgeleiteten Struktur aktualisiert.
- Die Datenbanken des Stages werden mit dem neuen Schema aktualisiert.
- Die Daten werden in die Datenbanken importiert.

Siehe das [Node-Lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/13-incorporate).
