# Kontext und Zeilenfilter {#context-and-row-filters}

Der **Kontext** ist, wer einen Ausdruck ausführt: Benutzer, Tenant, Region, Rollen, Claims. Das [Data Gateway](../index.md)
liefert ihn aus der Identität des Aufrufers (dem `context` seines Benutzers oder den Claims seines Tokens), und die
Ausdrücke des Schemas lesen ihn als `context`. Verwenden Sie ihn, wenn dasselbe Schema mehrere Benutzer, Tenants oder
Regionen bedient und seine Regeln (welche Zeilen jeder sieht, was ein Insert schreibt) davon abhängen, wer aufruft.

```yaml
# data-gateway.config.yaml: the context of a user
authorization:
  users:
    ana:
      roles: [ shop.seller ]
      context: { region: north, tenant: t1 }
```

- Die Daten einer Abfrage **können ihn nicht ersetzen**: Ein Schlüssel `context` in den Daten ist nicht der Kontext.
- Er wird als **Parameter** übertragen: Eine kompilierte Anweisung dient jedem Aufrufer, und der Cache speichert keine
  Werte von irgendjemandem.
- Eine Transaktion, ihre Skripte und Listener erben ihn, so wie sie die Sicht und den Stage erben.
- `actor` bleibt getrennt: Es ist das, was die Observability aufzeichnet; `context` ist das, womit die Regeln
  entscheiden.

## Wo er gelesen wird {#where-it-is-read}

| Ausdruck | Liest den Kontext |
| --- | --- |
| `filter` einer Sicht und eines Mappings | ja; ein fehlender Wert ist ein Fehler |
| `readExp` und `writeExp` einer [Rolle](Roles.md) | ja; ein fehlender Wert ist ein Fehler |
| `default` einer Eigenschaft, die eine Sicht verbirgt | ja |
| `default`, `writeValue` und `constraints` der Domäne | ja; ein fehlender Wert ist `null` |
| `readExp` (Domäne und Sicht) | ja, als Parameter |
| Bedingungen der Listener (`context`) | ja |
| `forward`-Header einer [Http-Quelle](HttpSource.md) | ja |
| Bedingungen der Quellen eines Stages | **nein**: Sie bestimmen die Route beim Kompilieren der Abfrage, und die Route wird gecacht |

`context` ist ein reservierter Name in den Ausdrücken des Schemas (`context.region`, `context.roles.includes("admin")`).

Eine Eigenschaft einer Entität namens `context` ist nicht der Kontext: `context` allein, ohne Punkt, ist ein Wert der Daten, daher schreibt ein `insert` oder ein `update` sie mit ihrem Wert. `context.<name>` ist weiterhin der Kontext dessen, der die Abfrage ausführt.

## Der Filter der Zeilen einer Sicht {#the-filter-of-the-rows-of-a-view}

```yaml
views:
  - name: seller
    entities:
      - name: Orders
        filter: 'regionId == context.region'                               # its rows
        properties:
          - { name: "*" }
          - { name: tenantId, exclude: true, default: 'context.tenant' }   # an insert writes its tenant
```

- Er wird jedem Select, Update und Delete auf der Entität, den Joins über eine Beziehung und den Includes hinzugefügt
  sowie, wenn es beide gibt, dem Filter des Mappings.
- Er verwendet die Eigenschaften der Domäne, auch diejenigen, die die Sicht verbirgt (oben `tenantId`).
- **Ein Schreibvorgang kann ihn nicht verlassen**: Ein Insert oder ein Update, das eine Eigenschaft des Filters ändert,
  außerhalb davon ist ein `ViewError` (wie `WITH CHECK` in PostgreSQL). Damit ein Insert ihn erfüllt, ohne dass der
  Aufrufer es weiß, verbergen Sie die Eigenschaft mit einem `default` aus dem Kontext, wie oben `tenantId`.
- Ein Wert des Kontexts, den ein Filter braucht und den die Ausführung nicht mitbringt, ist ein `ContextError`
  (`context.region is required by the view seller`), nicht stillschweigend null Zeilen.
- Er wird beim Laden des Schemas validiert: Er muss kompilieren und darf nur Eigenschaften der Entität und `context`
  verwenden.

Der `filter` einer Sicht gilt für alle ihre Rollen; jede [Rolle](Roles.md) fügt eigene Filter hinzu, einen für die
Zeilen, die sie liest (`readExp`), und einen für die, die sie schreibt (`writeExp`). Die Sicht `default` ist die Domäne und hat keinen Filter. Der `filter` eines Mappings (`mappings[].entities[].filter`)
funktioniert genauso, für jede Sicht, und kann ebenfalls `context` lesen:

```yaml
mappings:
  - name: keycloak
    entities:
      - name: Users
        mapping: user_entity
        filter: 'realmId == context.realm'
```

## Sicherheit {#security}

Wie die Sicht wird auch der Kontext vom [Data Gateway](../index.md) gewählt, nie von der Abfrage: Es baut ihn aus der
Identität des Aufrufers auf und verwirft den `context`, den ein Client in seinen Optionen sendet, und λORM garantiert,
dass eine Abfrage ihn weder ändern noch umgehen kann. Dort ist er eine Sicherheitsgrenze. Siehe
[Sicherheit](../data-gateway/Security.md#context), [Sichten](Views.md) und [Rollen](Roles.md).
