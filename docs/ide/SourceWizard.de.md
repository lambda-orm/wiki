# Neue Source, Schritt für Schritt {#new-source}

Eine Source eines Schemas wird mit einem Assistenten hinzugefügt: Er nimmt die Entitäten aus der Datenbank eines
**Produkts, das λORM kennt** (Keycloak, Grafana, Odoo…), aus **jeder anderen Datenbank** oder aus einer **REST-API** mit
ihrem OpenAPI-Dokument. Du wählst die Entitäten und ihre Eigenschaften und siehst, was sich in der `lambdaORM.yaml`
ändert, bevor etwas geschrieben wird.

Der Assistent **fügt nur hinzu**: Was das Schema schon hat, bleibt, wie es ist. Die Datenbank wird nur gelesen, und
nichts wird gespeichert bis **Anwenden**, im letzten Schritt. Er arbeitet auf einem Schema, das existiert: Ein
neues erstellst du leer ([Neues Schema](Administration.md#new-schema-remove-a-schema)) und fügst ihm seine Sources
hinzu.

Er braucht data-gateway ≥ 9.38.0 und Zugangsdaten mit `infrastructure.write` und `config.write`
([Berechtigungen](Administration.md)); der Schritt **Projekt** auch `application.write` (ohne sie erscheint der Schritt
nicht).

## Ihn öffnen {#opening}

- Eine neue Source: das **+** der [Leiste](index.md#the-bar) → **source**, oder das **+** von **infrastructure → out →
  sources** im [Explorer](Explorer.md).
- Mehr Entitäten für eine Source, die das Schema hat: **Entitäten aus einer Datenbank**, im Tab **Aktionen** der
  [Source](Sources.md#actions). Er beginnt bei den Entitäten: Die Herkunft und die Verbindung sind die der Source.

Er öffnet sich in einem Tab, **Neuer Source**. Seine Schritte sind die Zeile oben: Die erledigten haben ein
Häkchen, und ein Klick auf einen kehrt zu ihm zurück und behält, was gewählt war. **Abbrechen**, **Zurück** und
**Weiter** (im letzten **Anwenden**) sind rechts. Der Tab wird nicht mit dem Workspace aufbewahrt: Ihn zu schließen
oder die Seite neu zu laden verwirft, was gewählt war.

![Die Herkunft einer Source](images/ide-source-wizard-origin.png)

| Herkunft | Für | Ihre Schritte |
| --- | --- | --- |
| **Bekannt** | die Datenbank, die API oder den MCP-Server eines Produkts, das λORM kennt: Seine Entitäten sind fertig, und nichts muss verbunden werden | Herkunft → Version und Datenbank → Entitäten und Eigenschaften → Projekt → Verbindung → Prüfung |
| **Unbekannt** | jede andere Datenbank, oder eine REST-API mit ihrem OpenAPI-Dokument (Swagger): Ihre Entitäten werden daraus gelesen | Herkunft → Datenbanksystem → Verbindung → Entitäten → Eigenschaften → Prüfung |

Der Link **das Formular ausfüllen**, darunter, öffnet das [Formular einer Source](Sources.md) für den Rest: eine
API ohne dieses Dokument (`Http`, `Grpc`, `Mcp`), oder eine leere Source.

## Ein bekanntes Produkt {#known}

### 1. Das Produkt {#known-product}

Der Katalog hat die 411 Produkte von [Bekannte Produkte](../schema/KnownSchemas.md), als **Karten** oder als
**Liste**, in Seiten von 24, 48 oder 96 (beide Entscheidungen werden gemerkt). Die Suche sucht im Namen, in der
Kategorie und in der Beschreibung aller Produkte.

![Der Katalog der bekannten Produkte](images/ide-source-wizard-catalog.png)

Jedes nennt seine Kategorie, was es ist, seine Datenbanken, seine Version, seine Lizenz, seine Website und sein
Repository. Ein Produkt kann mehrmals vorkommen: `Keycloak` wird aus seiner Datenbank gelesen, `Keycloak API` über seine
REST-API und eines mit `MCP` im Namen über die Tools seines MCP-Servers. Ihre Entitäten sind unterschiedlich.
**Mock** markiert die mit Beispieldaten, und **Public** die, [die alle verwenden können](#known-public).

### 2. Version und Datenbank {#known-version}

![Die Version und die Datenbank](images/ide-source-wizard-version.png)

| Feld | Was es ist |
| --- | --- |
| **Version** | die, die du installiert hast: Die Tabellen eines Produkts können sich von einer Version zur anderen ändern. Anfangs die neueste |
| **Verbinden mit** | **Ihre Datenbank** (oder seine API), oder [**Mock**](#known-mock), seine Beispieldaten |
| **Datenbank** | die Engine, auf der es installiert ist, mit der Anzahl der Entitäten, die es dort hat |
| **Name des Source** | der Name, den sie im Schema haben wird |
| **Präfix seiner Entitäten** | optional: womit der Name jeder Entität dieser Source beginnt (`Keycloak` → `KeycloakUsers`), damit keine heißt wie eine einer anderen Source. **Keycloak verwenden (Vorschlag)** füllt es aus. Die Tabellen behalten ihre Namen |

#### Mock: seine Beispieldaten {#known-mock}

Mit **Mock (Beispieldaten)** braucht die Source weder das Produkt noch eine Verbindung: Sie ist ein SQLite mit erfundenen
Daten, mit denselben Entitäten und den Abfragen ihres Projekts. Den Schritt Verbindung gibt es nicht; **Anwenden** legt
die Datei im Datenordner des Schemas an (`data/mock/keycloak-26.8.4.sqlite`), und die Source kann sofort abgefragt
werden. Es ist eine Datei wie jedes andere SQLite: Was darin geschrieben wird, bleibt, und eine andere Source desselben
Produkts und derselben Version verwendet dieselbe.

Es wird ab dem Gateway 9.39.0 und der IDE 1.39.0 angeboten.

#### Öffentliche: mit ihrer Verbindung {#known-public}

Einige sind öffentliche Datenbanken, APIs oder MCP-Server, die alle verwenden können, mit ihren eigenen Daten: Genome
(Ensembl, UCSC), Proteine (UniProt), Erdbeben (USGS), Indikatoren der Länder (Weltbank), Wechselkurse (Frankfurter)…
**Öffentliche Quellen** zeigt nur sie. Ihr Schritt **Verbindung** ist schon mit der ausgefüllt, die der Betreiber
veröffentlicht, sodass die Source abgefragt werden kann, sobald sie angewendet ist. Es sind gemeinsam genutzte Server, nur
zum Lesen, manche mit einem Limit für Aufrufe: Begrenze jede Abfrage, und lies ihre Nutzungsbedingungen auf ihrer Website.

### 3. Entitäten und Eigenschaften {#known-entities}

![Die Entitäten wählen](images/ide-source-wizard-entities.png)

- Hake die Tabellen an, die du nehmen willst, oder **Alle**. Der Filter findet sie über die Tabelle oder die
  Entität (`*` und `+` wie in einem [Diagramm](Diagrams.md#in-a-diagram)), und **Nur die gewählten** zeigt, was
  angehakt ist.
- Die Entität kann in ihrem Feld einen anderen Namen bekommen. Aufgeklappt (**▸**) zeigt eine Tabelle ihre Spalten: Jede
  kann weggelassen werden oder einen anderen Namen bekommen. Der Primärschlüssel geht immer mit.
- **Sie beziehen sich auf nicht gewählte Tabellen**: Eine Beziehung zu einer Tabelle, die nicht genommen wird, wird
  weggelassen. **Hinzufügen** hakt auch diese Tabellen an.
- Ein Name, den das Schema schon hat, kann nicht genommen werden ([unten](#names)).

### 4. Projekt {#known-project}

Jedes bekannte Produkt bringt ein Projekt mit Beispielabfragen mit, die alle nur lesen. Das Gateway plant jede auf
dem, was du gewählt hast: Eine, die eine weggelassene Entität, Eigenschaft oder Beziehung verwendet, kann nicht
angehakt werden und sagt warum.

![Die Abfragen des Projekts](images/ide-source-wizard-project.png)

Die angehakten werden als ein Projekt der [application](Application.md) gespeichert, in einer eigenen Datei
(`projects/Keycloak.yaml`), und unter ihrem Namen aufgerufen (`keycloak.realms()`). Anfangs ist keine angehakt:
Ohne eine wird kein Projekt erstellt.

### 5. Verbindung {#known-connection}

**Die Verbindung später ergänzen** ist anfangs angehakt: Die Source wird **getrennt** gespeichert, und das Schema
kann ohne ihre Datenbank modelliert, geplant und geprüft werden. So erscheint sie im Explorer und in ihrer Ansicht;
kein Befehl läuft auf ihrer Datenbank, noch eine Abfrage auf ihren Entitäten, bis ihr Tab **Verbindung** ergänzt
ist ([Sources](Sources.md#the-connection)).

![Eine Source ohne Verbindung](images/ide-source-disconnected.png)

Nicht angehakt ist es dasselbe Formular wie [das einer unbekannten Datenbank](#unknown-connection).

!!! warning "Auf der Datenbank eines Produkts"
    Verwende einen Benutzer der Datenbank, der **nur liest**, und führe darauf weder `push` noch `drop` noch `migrate`
    aus: Ihre Tabellen gehören dem Produkt. Gib den [Rollen](../schema/Roles.md) des Schemas nur die Entitäten, die sie
    brauchen: Ein Produkt bewahrt in seinen Tabellen auch Passwörter und Token auf.

### 6. Prüfung {#known-review}

![Die Prüfung dessen, was sich ändert](images/ide-source-wizard-review.png)

Was geschrieben wird: die Entitäten, mit der Anzahl ihrer Eigenschaften; was weggelassen wird; die Abfragen des
Projekts; und der Diff der `lambdaORM.yaml` (der Rest der Datei und ihre Kommentare bleiben). **Anwenden** schreibt
es und schließt den Tab; das Schema lädt mit der neuen Source neu. Kann das Projekt nicht geschrieben werden, ist
die Source schon geschrieben, und **Anwenden** versucht nur das Projekt erneut.

## Jede andere Datenbank {#unknown}

### Datenbanksystem {#unknown-engine}

![Die Engines](images/ide-source-wizard-engine.png)

Die Systeme, mit denen λORM getestet wurde, als Karten in Seiten von 20, 40 oder 60. Jedes sagt, was es ist (relational,
Dokumente, Schlüssel-Wert, Suche, Zeitreihen, Observability…), seine **Lizenz** und deren Art (Open Source; Quellcode
einsehbar, mit Grenzen; kommerziell; ein offener Standard) und was daraus übernommen wird. Die Suche sucht in all dem.

| Es sagt | Was der Assistent tut |
| --- | --- |
| **Liest die Tabellen** | die Schritte unten: `PostgreSQL`, `MySQL`, `MariaDB`, `SqlServer`, `Oracle`, `SQLite`, `MongoDB`, `LibSQL`, `H2`, `CrateDB`, `Greenplum`, `TimescaleDB`, `GreptimeDB`, `FerretDB` |
| **Aus dem Dokument** | [eine REST-API](#rest-api) |
| **Nur der Source** | das System hat keine lesbaren Tabellen (`Redis`, `Cassandra`, `Elasticsearch`, `Prometheus`…): Von seiner Verbindung geht es zur Prüfung, und er fügt die Source mit ihrem Mapping und ihrem Platz im Stage hinzu. Ihre Entitäten werden danach geschrieben, im [Schema](Administration.md#forms) |

Ein Klick auf eine Karte wählt es und geht weiter; **Anderes wählen**, im nächsten Schritt, kehrt zurück. Es wird ab dem
Gateway 9.42.0 angeboten.

### Verbindung {#unknown-connection}

![Die Verbindung einer neuen Source](images/ide-source-wizard-connection.png)

Der Name der Source, das optionale **Präfix seiner Entitäten** und ihre Verbindung, mit dem
[Formular ihres Systems](Sources.md#the-connection): Jedes fragt nach dem, was seine Verbindung braucht. **Testen**
verbindet und sagt, in wie vielen ms (bei einem System ohne Tabellen, dass sein Server erreicht wird).

**Das Passwort** (oder das Token oder der Schlüssel) kommt nie in die `lambdaORM.yaml`: Es steht in einer Variablen der `.env` des Workspace, deren
Namen der Assistent nennt (`ORM_BILLING_PASSWORD`). Wenn es sich nicht vom Rest trennen lässt (es steht in einer
URL oder in einem Header), kommt die ganze Verbindung in eine Variable (`ORM_BILLING_CNX`). Ein Feld kann auch aus
einer vorhandenen Variablen genommen werden, mit seiner Schaltfläche **${ }**.

### Entitäten {#unknown-entities}

![Ihre Tabellen](images/ide-source-wizard-tables.png)

Die Tabellen der Datenbank, zum Anhaken, mit der Entität, die jede sein wird. **Präfix der Tabellen** wird aus dem
Namen ihrer Entitäten weggelassen (`cmn_regions` → `Regions`); **Präfix seiner Entitäten** wird ihm vorangestellt.
Hat das Schema mehrere Stages, wird auch nach dem Stage gefragt, in den die Source kommt.

**Ein Name, der vergeben ist.** <span id="names"></span>Hat das Schema schon eine Entität mit diesem Namen, sagt der
Assistent welche und macht nicht weiter: Gib der Source ein Präfix oder dieser Entität einen anderen Namen.

![Ein Name, den das Schema schon hat](images/ide-source-wizard-collision.png)

### Eigenschaften {#unknown-properties}

![Ihre Spalten](images/ide-source-wizard-properties.png)

Die gewählten Tabellen stehen links, die Spalten einer Tabelle rechts: Jede Spalte kann weggelassen werden oder einen anderen Namen bekommen, außer dem
Primärschlüssel, der immer mitgeht.

### Prüfung {#unknown-review}

![Was sich im Schema ändert](images/ide-source-wizard-changes.png)

Wie [die eines bekannten Produkts](#known-review). Einmal angewendet, können die Entitäten abgefragt werden: Die
Datenbank hat ihre Tabellen schon, also ist kein push nötig.

## Eine REST-API {#rest-api}

Mit dem System **REST API (OpenAPI)** (`Http`) kommen die Entitäten aus dem OpenAPI-Dokument der API (OpenAPI 3.x
oder Swagger 2.0; JSON oder YAML, bis zu 10 MB): seine URL, oder eine Datei mit **Datei wählen**. Die API selbst wird nicht
aufgerufen.

![Das OpenAPI-Dokument einer API](images/ide-source-wizard-openapi.png)

- **Entitäten:** jedes `GET`, das eine Liste antwortet (oder eine Seite mit der Liste darin), mit dem `GET` einer
  einzelnen Zeile nach ihrem Schlüssel. Ein `GET` eines Objekts ohne Schlüssel ist eine Entität mit einer Zeile.
- **Eigenschaften:** die Felder der Antwort und die Parameter der Liste. Die Objekte und Listen darin sind `json`.
- **Beziehungen:** aus den Namen abgeleitet (`customerId` → `Customers`), weil das Dokument sie nicht nennt. Prüfe sie.
- **Was die API nicht hat** (Schreiben, Lesen nach Schlüssel…), wird im Mapping vermerkt: Eine Abfrage, die es braucht,
  schlägt mit einem klaren Fehler fehl.
- Der Assistent warnt vor den Listen, die in Seiten kommen: Eine Abfrage liest eine Seite, also gilt ein `count`
  für diese Seite.

Die Verbindung hat die **URL** der API (sie kann leer sein, wenn das Dokument sie nennt) und ihre **Header**. Die
Header gehen nur dann mit der URL des Dokuments mit, wenn es auf demselben Server liegt. Wie die Entitäten einer
API gelesen und geschrieben werden, steht in [Eine REST-API als Quelle](../schema/HttpSource.md).

## Die Regel des Stage {#stage}

Die Sources eines [Stage](Administration.md#stages) entscheiden, wohin jede Entität geht. Eine Source, die in ihrem Stage
allein ist, nimmt alles. Mit anderen schreibt der Assistent die Regel der neuen, `entity.in([...])` mit ihren Entitäten,
vor die, die den Rest nimmt. Hat die Regel einer Source eine andere Form, sagt er es und überlässt es dir.

## Danach {#afterwards}

- Die Entitäten und das Mapping sind Elemente des Schemas wie alle anderen: [bearbeite sie](Administration.md#forms).
- Um etwas herauszunehmen, oder um später zu holen, was sich in der Datenbank geändert hat, verwende **pull**
  ([Sources](Sources.md#pull)).
- Die neuen Abfragen sind im Projekt, in der [application](Application.md).
