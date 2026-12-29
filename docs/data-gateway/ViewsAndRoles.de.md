# Views und Rollen {#views-and-roles}

Nicht alle sollen dieselben Daten sehen. Eine Verkäuferin braucht die Kunden ihres Landes, ein KI-Agent muss wissen, wer ein
Kunde ist, aber nicht seine Steuernummer, und ein Bericht braucht nur Summen. Im Data Gateway wird das mit **Views** und
**Rollen** festgelegt: einmal, an einer Stelle, und es gilt für jeden, der fragt, und von überall.

- **Die View sagt, was existiert**: welche Entitäten und Eigenschaften, und welche maskiert werden.
- **Die Rolle sagt, was man damit tun darf**: was gelesen wird, was geschrieben wird und in welchen Zeilen.
- **Der Kontext sagt, wer fragt**: sein Land, seine Firma. Die Rollen wählen damit die Zeilen aus.

![Die Domäne wird durch die View eingegrenzt, dann durch die Rolle, und der Kontext sagt, wessen Zeilen es sind](images/views-roles-layers.svg)

Jeder Schritt kann nur wegnehmen. Eine Rolle gibt nie etwas, das ihre View nicht hat.

## Ein Beispiel {#example}

Ein Shop hat drei Entitäten: `Customers` (Kunden), `Orders` (Bestellungen) und `Salaries` (Gehälter). Drei Benutzer brauchen
seine Daten:

- **Ana**, Verkäuferin in Argentinien: arbeitet mit den Kunden und Bestellungen ihres Landes.
- **support-bot**, ein KI-Agent: beantwortet Fragen zu jedem Kunden, ohne dessen personenbezogene Daten zu sehen.
- **monthly-report**, ein Dienst: summiert die Verkäufe und muss nicht wissen, wer gekauft hat.

![Was jeder der drei Benutzer von Customers, Orders und Salaries erreicht](images/views-roles-callers.svg)

Niemand erreicht `Salaries`: keine View listet sie auf, also **existiert sie für alle drei nicht**.

## Was mit den Daten geschieht {#data}

Ana und der Agent lesen dieselbe Tabelle, und jeder erhält etwas anderes:

![Dieselbe Kundentabelle: der Agent erhält die E-Mail maskiert und kein taxId; Ana erhält nur die Zeilen ihres Landes](images/views-roles-table.svg)

Die Daten in der Datenbank ändern sich nicht, und es gibt keine Kopien zu pflegen.

## Wie man es schreibt {#yaml}

Die Views und ihre Rollen stehen im Schema:

```yaml
# lambdaORM.yaml
infrastructure:
  views:
    - name: sales
      entities:                                      # was in dieser View existiert: kein Salaries
        - { name: Customers }
        - { name: Orders }
      roles:
        - name: seller
          entities:                                  # was diese Rolle darf, und in welchen Zeilen
            - { name: Customers, readExp: 'country == context.country' }
            - { name: Orders, write: true, readExp: 'country == context.country' }

    - name: support
      pii: mask                                      # maskiert, was die Domäne mit pii markiert
      entities:
        - name: Customers
          properties:
            - { name: "*" }
            - { name: taxId, exclude: true }         # existiert in dieser View nicht
        - { name: Orders }
      roles:
        - name: agent
          entities:
            - { name: "*", read: true }              # sie liest nur

    - name: reports
      entities:
        - name: Orders
          properties:                                # nur diese: nicht wer gekauft hat
            - { name: id, exclude: true }            # sichtbar, außer man schließt ihn aus
            - { name: country }
            - { name: total }
            - { name: status }
      roles:
        - name: reader
          entities:
            - { name: Orders, read: true }
```

`pii: mask` maskiert die Eigenschaften, die die Domäne als personenbezogen markiert. **Was nicht markiert ist, wird nicht
maskiert**:

```yaml
domain:
  entities:
    - name: Customers
      properties:
        - { name: email, pii: email }                # personenbezogen
        - { name: phone, pii: phone }
```

Und das Gateway sagt, welche Rolle jeder Benutzer hat:

```yaml
# data-gateway.config.yaml
authorization:
  users:
    ana:
      roles: [ shop.sales.seller ]                   # Schema.View.Rolle
      context: { country: AR }                       # das Land ihrer Zeilen
      keys: [ { name: ana, value: $ANA_KEY } ]
    support-bot:
      roles: [ shop.support.agent ]
      keys: [ { name: bot, value: $SUPPORT_BOT_KEY } ]
    monthly-report:
      roles: [ shop.reports.reader ]
      keys: [ { name: report, value: $REPORT_KEY } ]
```

## Was jeder erhält {#answers}

Die drei senden **dieselbe Abfrage**, jeder mit seinem Schlüssel:

```typescript
Customers.map(p => [p.name, p.email])
```

**Ana** erhält zwei Kunden, die aus Argentinien:

```json
[
  { "name": "Elena Paz",  "email": "elena.paz@mail.com" },
  { "name": "Bruno Sosa", "email": "bruno@mail.com" }
]
```

**support-bot** erhält alle drei, mit maskierter E-Mail:

```json
[
  { "name": "Elena Paz",  "email": "e********@mail.com" },
  { "name": "Bruno Sosa", "email": "b****@mail.com" },
  { "name": "Carla Lima", "email": "c****@mail.com" }
]
```

**monthly-report** erhält einen Fehler, denn in seiner View gibt es keine Kunden:

```text
ViewError: the entity Customers is not in the view reports.reader
```

## Warum man es nicht umgehen kann {#why-it-holds}

Die Grenzen werden nicht am Ende an der Antwort geprüft. Sie sind Teil der Abfrage, die die Datenbank erhält:

![Anas Schlüssel ergibt ihren Benutzer, ihre Rolle und ihr Land, und die Abfrage der Datenbank trägt schon den Filter ihrer Rolle](images/views-roles-request.svg)

Das sind Versuche, weiter zu gehen, mit der Antwort des Gateways:

| Versuch | Antwort |
| --- | --- |
| Der Agent fragt nach `taxId` | Ein Fehler: für ihn existiert diese Eigenschaft nicht |
| Irgendwer fragt nach `Salaries` | `ViewError`: die Entität ist nicht in der View |
| Der Agent schreibt eine Bestellung | `ForbiddenError`: er hat die Berechtigung `write` nicht |
| Ana ändert oder erstellt eine Bestellung aus Brasilien | `AuthorizationError`: diese Zeile liegt außerhalb ihrer Rolle |
| Ana sendet ein anderes Land im Kontext ihrer Abfrage | Es wird ignoriert: der Kontext ist der ihres Benutzers |
| Der Agent fragt nach der View `default.owner` | Er bekommt sie nicht: er sieht weiter seine eigene |
| Der Agent sucht einen Kunden über seine echte E-Mail | Nichts: er kann nur nach dem filtern, was er sieht, der maskierten E-Mail |

Über REST, WebSocket und MCP ist es dasselbe.

## In der View oder in der Rolle? {#view-or-role}

Beide können Entitäten und Eigenschaften wegnehmen, Zeilen filtern und maskieren. Eine einfache Regel:

| Wenn die Grenze… | Gehört in | Beispiel |
| --- | --- | --- |
| für alle gilt, die die View nutzen | die **View** | niemand im Support sieht `taxId` |
| sich von einem zum anderen ändert | eine **Rolle** | der Agent liest nur; ein Supervisor schreibt auch |
| davon abhängt, wer fragt | eine **Rolle**, mit dem Kontext | jeder Verkäufer die Zeilen seines Landes |

Sehen zwei Gruppen Verschiedenes, machen Sie zwei Views. Sehen sie dasselbe und dürfen Verschiedenes, machen Sie eine View
mit zwei Rollen.

## Für einen KI-Agenten {#ai-agents}

Alles, was ein Agent liest, geht auch an den Anbieter seines Modells. Bevor Sie ihm einen Schlüssel geben:

1. **Machen Sie eine View für ihn**, nur mit den Entitäten und Eigenschaften seiner Aufgabe.
2. **Nehmen Sie die personenbezogenen und sensiblen Daten heraus, die er nicht braucht** (`exclude: true`).
3. **Maskieren Sie, was er nur wiedererkennen muss**: Markieren Sie es in der Domäne mit `pii`, und schreiben Sie
   `pii: mask` in die View.
4. **Geben Sie ihm eine Rolle, die nur liest**, außer seine Aufgabe ist das Schreiben.
5. **Testen Sie es mit seinem Schlüssel**: Fragen Sie nach etwas, das er nicht sehen darf, und prüfen Sie, dass er es nicht
   kann.

!!! warning "Drei Dinge, die man leicht übersieht"
    - **Die Rolle `default.owner` hat keine Grenzen**: sie liest und schreibt die ganze Domäne. Sie ist nichts für einen
      Agenten.
    - **Freitext wird nicht von selbst maskiert**: eine Notiz oder ein Kommentar kann Namen und Telefonnummern enthalten.
      Braucht der Agent ihn nicht, nehmen Sie ihn heraus.
    - **Ein Schlüssel ist sichtbar, auch wenn Sie ihn nicht auflisten, und `pii` maskiert ihn nicht.** Ist er
      personenbezogen, etwa eine Ausweisnummer, schließen Sie ihn mit seinem Namen aus (`exclude: true`), und auch die
      Schlüssel, die auf ihn zeigen (`customerId`). λORM nutzt sie intern weiter, um die Beziehungen zu holen, gibt sie
      aber nicht zurück. Ab dem Gateway 9.50.0.

## Weiter {#more}

- [Views](../schema/Views.md) und [Rollen](../schema/Roles.md): alle ihre Optionen.
- [Kontext und Zeilenfilter](../schema/Context.md): wer den Kontext gibt und wo er benutzt wird.
- [Rollen und Benutzer der Agenten](../ai/Roles.md): die, die das Gateway schon mitbringt.
- [Sicherheit mit KI](../ai/Security.md): was zum Modell geht, und in den Daten versteckte Anweisungen.
- [Administration](../ide/Administration.md#views-and-roles): wie man sie in der IDE bearbeitet, ohne YAML zu schreiben.
