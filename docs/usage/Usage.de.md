# Verwendung {#usage}

Diese Seiten zeigen verschiedene Möglichkeiten, λORM mit derselben Beispieldomäne (Northwind) auf unterschiedlichen Infrastrukturen zu verwenden:
eine einzelne Quelle, mehrere Quellen, CQRS mit mehreren Stages und ein Node.js-Client, der mit einem
[Data Gateway](../data-gateway/index.md) verbunden ist.

Um die Schemas kurz zu halten, werden die Eigenschaften, Schlüssel, Indizes und Beziehungen der Entitäten sowie die Mappings
weggelassen. Die vollständigen Schemas finden Sie in den [Labs](../labs/index.md).

- [Einzelne Quelle](SingleSource.md)
- [Mehrere Quellen](MultipleSources.md)
- [CQRS](Cqrs.md)
- [CQRS mit Kafka](CqrsKafka.md)
- [Node.js-Client](../clients/Node.md)

## Verbindungen prüfen {#checking-the-connections}

`orm.checkConnections()` öffnet und gibt eine Verbindung jeder Quelle frei, sodass eine ausgefallene Datenbank, falsche Zugangsdaten oder eine nicht gesetzte Umgebungsvariable beim Start auffallen und nicht erst bei der ersten Abfrage. Es wirft keine Fehler: Es antwortet für jede Quelle, ob die Verbindung geöffnet wurde, in wie vielen Millisekunden und warum nicht.

```typescript
await orm.init('./lambdaORM.yaml')
const checks = await orm.checkConnections({ timeout: 5000 })
// [ { source: 'Catalog', ok: true, ms: 12 }, { source: 'Crm', ok: false, ms: 5001, error: 'no answer in 5000 ms' } ]
for (const check of checks.filter(p => !p.ok)) console.error(check.source, check.error)
```

| Option | Beschreibung | Standard |
| --- | --- | --- |
| `stage` | Die Quellen dieser Stage. |  |
| `sources` | Diese Quellen. |  |
| `timeout` | Millisekunden, die auf jede Verbindung gewartet wird. | 10000 |

Ohne `stage` und `sources` prüft es jede Quelle, die eine Verbindung hat. Seit `@lambdaorm/lib` 6.1.0; `checkConnections`, `onDataChange` und `outbox` gehören zur Schnittstelle `IOrm`.

## Überlegungen {#considerations}

- Sowohl mit `@lambdaorm/lib` als auch mit `@lambdaorm/data-gateway-client-node` können Abfragen als Lambda-Ausdrücke
  oder als Zeichenfolgen geschrieben werden.
- Abfragen werden gegen das Domänenmodell geschrieben und hängen nicht von der Infrastruktur ab. Ein Projekt kann mit einer
  einfachen Infrastruktur beginnen und sie später ändern, ohne den Code anzufassen.
- Entwicklungs-, Test- und Produktionsumgebungen können mit demselben Code unterschiedliche Infrastrukturen (Stages) haben.
- Seit `@lambdaorm/lib` 5.0.0 lässt ein Lesevorgang die Eigenschaften mit dem Wert `null`, `""` oder `[]` weg: eine
  Zeile der obigen Ergebnisse hat nur die Eigenschaften mit einem Wert. `includeNull` und `includeEmpty` behalten sie
  (siehe [Null- und leere Werte](../queries/Select.md#null-and-empty-values)).

Viele weitere Anwendungsfälle lassen sich durch Konfiguration des Schemas und das Schreiben von Abfragen lösen. Erkunden Sie die
[Labs](../labs/index.md) und den Rest dieser Dokumentation.
