# Rollen und Benutzer der Agenten

Was ein Agent darf, entscheiden **die Rollen seines Benutzers**, wie bei einer Person. Damit es einfach ist, **bringt
jedes Gateway die Rollen und Benutzer der KI-Agenten mit**, fertig zum Benutzen: eine Rolle pro Art von Arbeit, in jedem
Schema, und einen Benutzer pro Rolle. Man gibt jedem Benutzer nur einen Schlüssel.

## Die Rollen und ihre Benutzer

| Benutzer | Rolle (in jedem Schema) | Für | Aktionen | Stages | maxRows |
| --- | --- | --- | --- | --- | --- |
| `agent-analyst` | `agents.analyst` | die Daten abfragen, die personenbezogenen maskiert | `script` | `default` | 5000 |
| `agent-developer` | `agents.developer` | die Workbench und die Projekte: Abfragen, Skripte, Diagramme, benannte Abfragen, Funktionen | `config.read`, `application.write`, `sourceCode.read`, `metadata.read`, `workbench.write`, `script`, `transaction` | `default` | 1000 |
| `agent-modeler` | `agents.modeler` | die Domäne, die Mappings, die Sources und die Stages; `push` / `pull` mit Vorschau | `config.write`, `domain.write`, `infrastructure.write`, `application.read`, `sourceCode.write`, `metadata.read`, `ddl`, `workbench.write`, `script`, `transaction` | alle | 1000 |
| `agent-performance` | `agents.performance` | Abfragen messen (`orm_plan`, Traces) und Indizes, Mappings und Sources anpassen | `config.read`, `domain.write`, `infrastructure.write`, `metadata.read`, `ddl`, `workbench.write`, `script`, `transaction`, `state.read` | alle | 10000 |
| `agent-security` | `agents.security` | die Views, ihre Rollen und die personenbezogenen Daten (`pii`); berührt die Datenbanken nicht | `config.read`, `domain.write`, `infrastructure.write`, `metadata.read`, `workbench.write` | `default` | 1000 |
| `agent-admin` | `default` + `agent_admin` (Administration) | alles: die Daten unmaskiert und die Administration des Gateways | alle | alle | — |

- Der volle Name einer Rolle ist `<Schema>.agents.<Rolle>`: `northwind.agents.analyst`. Jeder Benutzer hat seine Rolle
  **in jedem Schema**, das das Gateway bereitstellt, also erreicht ein Schlüssel alle Schemas (je ein MCP-Server).
- **Was sie lesen, gehört λORM**: die View `agents` der `lambdaORM.yaml`, alle Entitäten, nur lesend, die
  personenbezogenen Daten maskiert ([unten](#the-view-agents)). Was sie außer Lesen dürfen, sind die Aktionen des
  Gateways in der Tabelle.
- **Keine hat `destructive` oder `approve`**, außer `agent-admin`: Einen Befehl, der Daten verliert (`drop`, ein `push`,
  der Spalten entfernt), führt eine Person aus, und kein Agent genehmigt Schreibvorgänge.
- `agent-security` ändert das Modell (`domain.write`, um `pii` zu markieren, `infrastructure.write` für die Views),
  aber nicht die Datenbanken: Er hat kein `ddl`.
- Die Tools, die jede Rolle sieht: *Administration › Sicherheit › Autorisierung › Berechtigungen* in der IDE, oder
  [Tools](Tools.md). Ungefähr: analyst ≈ 30, security ≈ 45, modeler und performance ≈ 47, developer ≈ 50, admin alle.

## Welche Rolle {#which-role}

| Der Agent soll… | Rolle |
| --- | --- |
| Fragen mit den Daten beantworten, Berichte machen | `agent-analyst` |
| Abfragen, Skripte, Diagramme, Panels schreiben und speichern; benannte Abfragen und Funktionen mit ihren Tests hinzufügen | `agent-developer` |
| das Modell prüfen und ändern (Entitäten, Relationen, Enums, Mappings, Sources, Stages) und die Datenbanken nachziehen | `agent-modeler` |
| langsame Abfragen finden und beheben (Indizes, Mappings, Sources) | `agent-performance` |
| entscheiden, was jede View und Rolle sieht, personenbezogene Daten markieren | `agent-security` |
| alles, während man alles einrichtet oder eine Person zusieht | `agent-admin` |

Mit der kleinsten beginnen, die die Arbeit erledigt. Eine Sitzung von Claude Code kann mehrere Server haben, jeden mit
seinem Schlüssel: zum Beispiel `northwind-analyst` und `northwind-modeler`.

## Schlüssel {#keys}

Die Benutzer der Agenten **kommen ohne Schlüssel**: Keiner kann herein, bis er einen bekommt.

- **Aus der Umgebung des Gateways**: `DATA_GATEWAY_AGENT_ANALYST_KEY`, `…_DEVELOPER_KEY`, `…_MODELER_KEY`,
  `…_PERFORMANCE_KEY`, `…_SECURITY_KEY`, `…_ADMIN_KEY`. Ein Benutzer, dessen Variable nicht definiert ist, hat keinen
  Schlüssel. Sie wie jedes Geheimnis erzeugen (`openssl rand -hex 32`) und bei den anderen Geheimnissen der Bereitstellung
  aufbewahren.
- **Aus der IDE**: *Administration › Benutzer*, der Benutzer, **Bearbeiten**, **Schlüssel erstellen**: ein Name, und
  sein Wert, der nur einmal gezeigt wird.

Der Agent sendet ihn in `X-Api-Key` ([Einen Agenten verbinden](Connect.md)). Um einen Agenten zu trennen, seinen
Schlüssel (oder seinen Benutzer) deaktivieren: Die nächste Anfrage schlägt mit `401` fehl.

## In der View oder in der Rolle {#view-or-role}

Was ein Agent sieht, wird an zwei Stellen begrenzt, und **beide können Entitäten wegnehmen, Eigenschaften wegnehmen, Zeilen
filtern und Werte maskieren**:

| | [View](../schema/Views.md) | [Rolle der View](../schema/Roles.md) |
| --- | --- | --- |
| **Entitäten** | die in `entities`; die anderen gibt es nicht | die in ihrem `entities`, mit `read` und `write` |
| **Eigenschaften** | `properties`, oder `exclude: true`, um eine wegzunehmen | `properties`, jede mit `read` und `write` |
| **Zeilen** | `filter` | `readExp` zum Lesen, `writeExp` zum Schreiben |
| **Masken** | `readExp` in einer Eigenschaft, oder `pii: mask`, `hash` oder `exclude` für alle personenbezogenen Daten | `readExp` in einer Eigenschaft: Sie gewinnt gegen die der View |

In die View gehört, was für alle gilt, die sie nutzen, und in die Rolle, was sich von einer zur anderen ändert. Eine Rolle
bekommt nie eine Entität oder eine Eigenschaft, die ihre View nicht hat.

```yaml
infrastructure:
  views:
    - name: support
      pii: mask                                              # View: maskiert, was die Domäne mit pii markiert
      entities:
        - name: Customers
          properties:
            - { name: "*" }
            - { name: taxId, exclude: true }                 # View: diese Eigenschaft gibt es nicht
        - { name: Orders }                                   # View: und keine andere Entität
      roles:
        - name: agent
          entities:
            - name: Customers
              readExp: 'country == context.country'          # Rolle: nur die Zeilen ihres Landes
              properties:                                    # Rolle: nur diese Eigenschaften
                - { name: name, read: true }
                - { name: email, read: true }
                - { name: country, read: true }
                - { name: phone, readExp: 'maskLeft(phone, 2)' }   # Rolle: ihre eigene Maske
            - { name: Orders, read: true }
```

Die Eigenschaft, die die Zeilen filtert (`country`), muss unter denen sein, die die Rolle sieht. Das Land jedes Benutzers
steht in seinem [Kontext](../schema/Context.md), den der Agent nicht ändern kann.

## Die View `agents` {#the-view-agents}

Die Rollen `agents.*` sind Rollen **einer View von λORM**, `agents`. Ein neuer Workspace wird mit ihr erstellt; für
einen, der sie nicht hat:

- **IDE**: *Administration › Sicherheit › Autorisierung › Rollen nach Schema*, das Schema, **Sicht agents hinzufügen**;
- **MCP**: das Tool `model_agents_view` (mit `infrastructure.write`; `agent-security` hat es);
- **REST**: `POST /admin/workspaces/{path}/agents-view` von management.

Es fügt `infrastructure.views` der `lambdaORM.yaml` hinzu:

```yaml
    - name: agents
      description: 'What the AI agents see: every entity, the personal data masked (the properties with pii)'
      pii: mask
      entities:
        - name: "*"
      roles:
        - name: security
          entities:
            - { name: "*", read: true }
        - name: modeler
          entities:
            - { name: "*", read: true }
        # … developer, performance, analyst
```

Ohne die View lesen die Rollen nichts (jede Abfrage antwortet `may not read`), behalten aber ihre Aktionen: Der
Sicherheitsagent kann sie hinzufügen.

### Personenbezogene Daten markieren

`pii: mask` verbirgt nur die Eigenschaften, die die Domäne mit `pii` markiert
([Personenbezogene Daten](../schema/Views.md#personal-data-pii)):

```yaml
domain:
  entities:
    - name: Customers
      properties:
        - { name: email, pii: email }      # maskEmail
        - { name: phone, pii: phone }      # maskLeft(x, 4)
        - { name: name, pii: name }        # maskRight(x, 1)
        - { name: taxId, pii: id }
```

`model_review` warnt vor einem Schema, dessen Views maskieren, dessen Domäne aber nichts markiert (`piiUnmarked`). Was
keine Eigenschaft mit `pii` ist (ein Embedding, ein JSON mit Personen, eine Unterschrift), wird von Hand aus der View
genommen:

```yaml
      entities:
        - name: "*"
        - name: Profiles
          properties:
            - { name: "*" }
            - { name: embedding, exclude: true }
```

!!! note "Verschlüsselte Eigenschaften"
    Eine `pii`-Eigenschaft, die über `readValue` gelesen wird (eine verschlüsselte Spalte), kommt in einer maskierenden
    View als `null` an: Die Maske wird auf die Spalte angewandt, nicht auf das, was `readValue` liefert. Nichts sickert
    durch, aber der Agent sieht nicht, dass es einen Wert gibt.

## Eigene Rollen

Die Rollen der Agenten sind ein Ausgangspunkt, keine Grenze:

- **Die Konfiguration gewinnt**: Eine Rolle oder ein Benutzer der Konfiguration mit demselben Namen ersetzt die des
  Gateways, und was in der IDE geändert wird, bleibt in seinem Zustand, wie bei jeder anderen Rolle.
- `authorization.agents: false` lässt die Benutzer und `agent_admin` weg; `orm.schemas[].authorization.agents: false`
  die Rollen dieses Schemas.
- Eine eigene Rolle für einen Agenten ist eine Rolle wie jede andere ([Sicherheit](../data-gateway/Security.md#roles)):
  eine View von λORM für das, was sie liest und schreibt, und die `actions`, `stages` und `maxRows` des Gateways.

```yaml
orm:
  schemas:
    - path: shop
      authorization:
        roles:
          shop.agents.analyst: { maxRows: 500 }                     # weniger als die des Gateways
          shop.support.agent: { actions: [ script ], stages: [ default ] }
authorization:
  users:
    support-bot: { roles: [ shop.support.agent ], keys: [ { name: bot, value: $SUPPORT_BOT_KEY } ] }
```

In der IDE tragen die Rollen und Benutzer der Agenten die Markierung *Der KI-Agenten (das Gateway)*.
