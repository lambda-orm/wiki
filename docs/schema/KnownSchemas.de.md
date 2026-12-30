# Bekannte Produkte {#known-schemas}

λORM bringt die Schemas von **411 bekannten Produkten** mit, in 73 Kategorien: Identität (Keycloak), Observability
(Grafana), ERP (Odoo), E-Learning (Moodle), E-Commerce, Abrechnung, DevOps, KI… Mit einem davon fragen Sie die Daten
eines Produkts ab, das Sie bereits installiert haben, setzen sie in Beziehung zu Ihren eigenen Entitäten und geben ihnen
Views und Rollen, ohne seine Tabellen zu modellieren.

Jedes hat, nach Version, seine Entitäten mit ihren Beziehungen, das Mapping jeder Datenbank, auf der es läuft, und ein
Projekt mit Beispielabfragen, die alle nur lesen.

## Wie ein Produkt gelesen wird {#kinds}

Dasselbe Produkt kann bis zu dreimal vorhanden sein, mit unterschiedlichen Entitäten und Abfragen:

| Sein Name | Es wird gelesen | Wie viele |
| --- | --- | --- |
| `keycloak` | aus seiner **Datenbank** (PostgreSQL, MySQL, SQLite, MongoDB…: die, die das Produkt unterstützt) | 212 |
| `keycloak_api` | über seine **REST-API**: eine [Source `Http`](HttpSource.md) | 181 |
| `gitea_mcp` | über die Tools seines **MCP-Servers**: eine [Source `Mcp`](McpSource.md) | 18 |

Die mit einem MCP-Server: `aws_knowledge`, `clickhouse`, `directus`, `gitea`, `grafana`, `kubernetes`, `microsoft_learn`,
`mlflow`, `mongodb`, `n8n`, `netbox`, `sonarqube`, `superset`, `tempo`, `temporal`, `twenty`, `umami` und
`victoriametrics`.

Ein Produkt kann mehrere Versionen haben (`keycloak` hat 14): Zählt man sie mit, sind es 431 Schemas. Einige gehören zu
keinem Produkt, sondern sind ein allgemeines Modell eines Geschäfts (Zugangskontrolle, eine Klinik, ein Fuhrpark), um
davon auszugehen.

Die ganze Liste, mit dem, was jedes hat, steht im Assistenten der IDE (unten), nach Kategorie und mit einer Suche, und in
der Antwort von `GET /admin/known-schemas` der Administration.

## Öffentliche Quellen {#public}

22 davon gehören nicht zu einem Produkt, das Sie installieren, sondern zu einem öffentlichen Dienst mit eigenen Daten: 8
Datenbanken (Ensembl, Rfam, RNAcentral, FlyBase, der UCSC Genome Browser…), 12 APIs (Weltbank, USGS, GBIF, UniProt, openFDA,
ClinicalTrials.gov…) und 2 MCP-Server (Microsoft Learn und AWS Knowledge). Ihr Schema enthält die Verbindung, die der Betreiber
veröffentlicht: Nichts muss ausgefüllt werden, und ihre Beispielabfragen laufen, wie sie sind. Sie haben keine Beispieldaten, da
sie eigene haben.

Es sind gemeinsam genutzte Server, nur zum Lesen: Begrenzen Sie jede Abfrage, halten Sie wenige Verbindungen offen und lesen
Sie die Nutzungsbedingungen jedes Dienstes.

## Eines zu einem Schema hinzufügen {#adding}

**Aus der IDE:** das **+** → **source** → **Bekannt**. Der Assistent fragt Schritt für Schritt nach der Version, den
Entitäten und Eigenschaften, den Abfragen und der Verbindung: [Neue Source](../ide/SourceWizard.md#known).

![Der Katalog in der IDE](../ide/images/ide-source-wizard-catalog.png)

**Über die API** der Administration, dieselben Schritte ([Administration](../data-gateway/Admin.md#schema-wizard)):

```sh
curl http://data-gateway:9090/admin/known-schemas -H "X-Data-Gateway-Session: $TOKEN"
curl "http://data-gateway:9090/admin/known-schemas/keycloak?version=26.4.6" -H "X-Data-Gateway-Session: $TOKEN"
```

Ein vollständiges Beispiel, mit einer maskierten View und einer Rolle, die nur liest: [Ein Agent auf Keycloak](../ai/Keycloak.md).

## Bevor Sie es verbinden {#care}

- **Wählen Sie die Version, die Sie installiert haben.** Die Tabellen eines Produkts ändern sich zwischen den Versionen;
  ist Ihre nicht dabei, nehmen Sie die nächstliegende und verwenden Sie **Vergleichen** in ihrer
  [Source](../ide/Sources.md#compare).
- **Seine Struktur gehört dem Produkt.** Führen Sie auf seiner Datenbank weder `push` noch `drop` noch `migrate`
  aus: Sie würden seine Tabellen ändern.
- **Verwenden Sie einen Benutzer seiner Datenbank, der nur liest.** Die Beispielabfragen lesen nur, aber in die
  Entitäten kann schreiben, wer eine Rolle hat, die schreibt.
- **Grenzen Sie es mit Views und Rollen ein.** Ein Schema hat alle Tabellen des Produkts, auch die, die Passwörter,
  Sitzungen und Token enthalten: Lassen Sie sie beim Hinzufügen weg, oder aus den [Views](Views.md).
- **Schreiben Sie über seine API**, nicht in seine Tabellen, wenn Sie etwas ändern müssen: Das Produkt hat Regeln, die
  seine Datenbank nicht kennt.
