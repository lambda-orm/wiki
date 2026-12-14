# Introspect {#introspect}

Diese Seite erklärt introspect, das das Schema anhand der Struktur einer JSON-Datendatei aktualisiert und die Änderungen anschließend auf die Quellen (Datenbanken) überträgt, und wie man es mit `dgw introspect` oder aus einer Anwendung ausführt.
Verwenden Sie es, um ein Modell aus bereits vorhandenen Daten (einem Export, der Antwort einer API) zu beginnen, statt die Entitäten von Hand zu schreiben.

Introspect:

1. Leitet die Entitäten, Eigenschaften und Beziehungen aus den Daten ab und fügt sie der Schema-Datei hinzu.
2. Führt einen [Push](SchemaSynchronization-Push.md) der Entitäten aus, die er anlegt oder ändert (nicht des ganzen Stages), sodass die Datenbanken des Stages die neuen Tabellen und Spalten erhalten.

Die Daten werden nicht importiert; um sie ebenfalls zu importieren, verwenden Sie [incorporate](SchemaSynchronization-Incorporate.md).

Ein Schlüssel wird nur aus einem Namen abgeleitet, der es sagt (`id`, `<entity>Id`, `code`, `<entity>Code`, `key`,
`uuid`, `name`), oder aus einer Eigenschaft, die in 100 Werten oder mehr eindeutig ist: ein Breitengrad oder eine
Telefonvorwahl, die in wenigen Zeilen zufällig eindeutig ist, ist kein Schlüssel. Zeilen ohne Schlüssel erhalten eine
`id`, und ein Objekt ohne Schlüssel (eine Position, eine Adresse) wird eine `json`-Eigenschaft. Mit `--source S` kommen die neuen Entitäten in die Quelle `S`; eine, die die Bedingungen des Stages in eine andere Quelle
leiten, ist ein Fehler.

## dgw {#dgw}

Das Gateway führt introspect im Workspace des Schemas aus, als Job seines
[Management](../data-gateway/Admin.md#the-commands)-Ports: Es zeigt die Vorschau (wie sich `lambdaORM.yaml` ändert,
die Zeilen der Daten und die Anweisungen des Push) und fragt, bevor es ihn ausführt.

```sh
dgw introspect -d @countries.json -n Countries
```

| Option | Beschreibung |
|--------|-------------|
| `-d`, `--data` | Die Daten: ein JSON, `@Datei` oder `-` (stdin). Pflicht. |
| `-n`, `--name` | Name der Wurzelentität. Pflicht. |
| `--stage` | Name des Stages (Standard: der Standard-Stage der Rolle). |
| `--source` | Die Quelle der neuen Entitäten. |
| `--dry-run` | Zeigt die Vorschau und ändert nichts. |
| `--yes`, `-y` | Führt es ohne Nachfrage aus (eine Pipeline). |

`dgw introspect` aktualisiert `lambdaORM.yaml` mit der Struktur der Daten in `countries.json`, mit `Countries` als Wurzelentität, und überträgt die Änderungen.
Wie push schreibt er das Modell des Stages und die auf jede Quelle angewendete DDL in den Ordner `orm_state`:

```sh
├── countries.json
├── lambdaORM.yaml
└── orm_state
    ├── default-model.json
    └── <source>
        └── V<yyMMddHHmmss>__push.sql
```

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

Siehe das [CLI-Lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/12-introspect).

## Aus einer Anwendung {#from-an-application}

`createAdmin` des [Node-Clients](../clients/node/index.md) führt introspect über das Management des Gateways aus, mit den Daten und dem Namen der Wurzelentität:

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

Als Ergebnis:

- Die Datei `lambdaORM.yaml` wird mit der aus den Daten abgeleiteten Struktur aktualisiert.
- Die Datenbanken des Stages werden mit dem neuen Schema aktualisiert.
- Das Modell des Stages und die angewendete DDL werden in den Ordner `orm_state` geschrieben.

`dgw introspect --dry-run -o json` antwortet nur, was es tun würde, und schreibt, pusht und importiert nichts: den
Diff von `lambdaORM.yaml`, die Zeilen, die `incorporate` importieren würde, und die Anweisungen des Push.

Siehe das [Node-Lab](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node/12-introspect).
