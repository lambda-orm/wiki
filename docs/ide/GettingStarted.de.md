# Erste Schritte

Von nichts zu einer Abfrage, einer vom Assistenten geschriebenen Abfrage und einem Diagramm, mit Northwind. Etwa 10
Minuten, mit Docker und einem Browser (oder der [Desktop-App](Download.md)).

## 1. Ein Gateway mit Northwind {#1-a-gateway-with-northwind}

Folge den Schritten 1 bis 4 der [Ersten Schritte](../data-gateway/GettingStarted.md) des Data Gateway: Sein Compose
startet Postgres, ein Gateway mit Northwind und die Web-IDE, legt die Tabellen an und importiert die Daten. Das Gateway
hat seinen Port `management`, den Port der IDE, auf 9090, den im Compose nur die IDE erreicht.

Mit der [Desktop-App](Download.md) statt der Web-IDE veröffentlichst du diesen Port nur auf deinem Rechner, im Dienst
`data-gateway` des Compose:

```yaml
    ports:
      - "127.0.0.1:9090:9090"   # management, für die Desktop-IDE
```

## 2. Die Verbindung {#2-the-connection}

Öffne die IDE: die Web-IDE unter `http://localhost:8090` oder die Desktop-App. Beim ersten Mal öffnet sie sich mit einer
**Neuen Verbindung**:

| Feld | Wert |
| --- | --- |
| **Name** | `northwind` |
| **Protokoll** | `REST · http` |
| **Management-Adresse** | `data-gateway:9090` in der Web-IDE (so wie die IDE es im Compose erreicht); `localhost:9090` in der Desktop-App |
| **Authentifizierung** | **API-Schlüssel**, **Header** `X-Api-Key`, **Schlüssel** `reader-demo-key` |
| **Schlüssel in diesem Browser merken** | angehakt, damit er nicht erneut abgefragt wird |

Die Adresse ist der erste Schritt, **Gateway**, der Schlüssel der zweite, **Zugang**: **Testen** sagt, wer der Schlüssel ist, und die Version des Gateways. **Weiter** führt zur Zusammenfassung,
wo **Verbindung hinzufügen** sie speichert. Ein Schlüssel, der das Gateway verwaltet, hat [weitere Schritte](Connections.md#a-new-connection).

![Neue Verbindung](images/ide-new-connection.png)

Die Seite der Verbindung öffnet sich. **Wer ich hier bin** zeigt, was `reader` darf: `read`, nichts weiter. Damit liest
und fragst du ab; was du speicherst, bleibt in deinem Browser ([Workbench](Projects.md#where-it-is-saved)).

## 3. Der Explorer {#3-the-explorer}

Links die Verbindung und ihr Schema (`/`, das einzige dieses Gateways). Ein Klick darauf öffnet seine
**Informationen**: was es hat, und die View, die Rolle und den Stage, mit denen du arbeitest. Klappe **domain →
Entitäten** auf: die Entitäten von Northwind. Ein Klick auf `Orders` öffnet seine Ansicht: seine Eigenschaften,
seine Beziehungen, seine Schlüssel, seine Zeilen und sein Diagramm ([Entitäten](Entities.md)).

![Die Ansicht von Orders](images/ide-entity-properties.png)

## 4. Eine Abfrage {#4-a-query}

Die Schaltfläche **Abfragen** von `Orders` öffnet einen Abfrage-Tab mit `Orders.page(1, 10)`. Ersetze sie durch:

```ts
Customers
	.filter(p => p.country == 'Germany')
	.map(p => ({ id: p.id, name: p.name, city: p.city, country: p.country }))
	.sort(p => p.name)
	.page(1, 10)
```

Der Editor macht beim Tippen Vorschläge: nach `Customers.` die Klauseln, nach `p.` die Felder und Beziehungen.
**run** (Strg+Enter) führt sie aus; **table** zeigt die Zeilen als Tabelle.

![Eine Abfrage und ihr Ergebnis](images/ide-query.png)

## 5. Eine Abfrage des Assistenten {#5-a-query-of-the-wizard}

Das **+** der Leiste → **Neue Abfrage**, ein Name und **Erstellen**; dann **Assistent**, in der Leiste:

1. **ausgehend von** `Orders`;
2. das **+** von `Orders`: `Customers` und `Orders.details` anhaken, **hinzufügen (2)**; das **+** von `Orders.details`:
   `Products`;
3. ein Klick auf den Kasten von `Orders` öffnet sein Formular: **alle Felder** abhaken (nur sein Schlüssel, `id`,
   bleibt) und `orderDate` anhaken; **Filter:** `p.customer.country == 'Germany'`; **+ Reihenfolge hinzufügen:**
   `orderDate`, **absteigend**; **Seite** `1`, **Zeilen pro Seite** `20`;
4. ein Klick auf `Customers`: **alle Felder** abhaken und `name` und `country` anhaken; bei `Products` dasselbe, und
   `name` anhaken. Die Positionen (`Orders.details`) mit allen Feldern lassen;
5. **Abfrage erstellen**, dann **run**.

Jede Bestellung kommt mit ihrem Kunden und ihren Positionen, jede Position mit ihrem Produkt. Die Seite
[Abfrage-Assistent](QueryWizard.md) erklärt jeden Schritt (ihre Bilder zeigen dieselben Schritte im TPC-H-Labor).

![Der Assistent](images/ide-wizard.png)

## 6. Speichere sie {#6-save-it}

**speichern** (Strg+S) bewahrt sie auf. Die Abfrage von `Orders`, die noch keinen Namen hat, fragt nach einem, mit
einer Beschreibung und einem Ordner. Ein Ordner wird zuerst mit dem **+** → **Neuer Ordner** angelegt. Die
gespeicherte Abfrage behält ihren Assistenten: Ihre Schaltfläche **Assistent** öffnet ihn so, wie er verlassen
wurde.

![Die Abfrage speichern](images/ide-save-query.png)

## 7. Ein Diagramm {#7-a-diagram}

Das **+** → **Neues Diagramm**: ein Name, hake `Orders` an und **Nachbarn hinzufügen** (sein Kunde und
seine Positionen), **Erstellen**. Die Boxen ordnen sich von selbst an; ziehe sie, und **Speichern** behält sie dort, wo
sie gelassen wurden ([Diagramme](Diagrams.md)).

![Ein Diagramm](images/ide-diagram.png)

## Weiter {#next}

- Die Administration der Verbindung: ihre Benutzer, Rollen und Sitzungen, die Tools ihres MCP und ihre Endpoints
  ([Verbindungen](Connections.md#administration)).
- Eine Source aus einer Datenbank, die du schon hast, oder aus einem Produkt, das λORM kennt
  ([Neue Source](SourceWizard.md)).
- Die Verwaltung der Schemas aus der IDE braucht Zugangsdaten mit den Berechtigungen ihrer Abschnitte (`config.read`,
  `domain.write`…) ([Verwaltung](Administration.md)).
- Eine Web-IDE für ein Team, neben den Gateways ([Bereitstellen](Deploying.md)).
