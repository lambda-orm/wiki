# Beispiel: ein Agent auf Keycloak {#keycloak}

Diese Anleitung verbindet einen KI-Agenten mit den Daten eines Produkts, das Sie schon installiert haben,
[Keycloak](https://www.keycloak.org), ohne ihm das Passwort der Datenbank zu geben: Er liest nur, was eine Rolle erlaubt,
mit maskierten E-Mails. Alles läuft auf Ihrem Rechner mit Docker, mit erfundenen Benutzern.

Am Ende beantwortet der Agent Fragen wie *„Welche deaktivierten Benutzer haben noch die Rolle `billing-admin`?“*.

## Was gestartet wird {#start}

```sh
mkdir -p keycloak-agent/workspace && cd keycloak-agent
W=https://lambda-orm.github.io/wiki/ai/keycloak
curl -sO $W/docker-compose.yml
curl -sO $W/data-gateway.config.yaml
curl -sO $W/realm.json
curl -sO $W/grants.sql
curl -s $W/lambdaORM.yaml -o workspace/lambdaORM.yaml
docker compose up -d
```

| Datei | Was sie enthält |
| --- | --- |
| [docker-compose.yml](keycloak/docker-compose.yml) | PostgreSQL, Keycloak und das Data Gateway |
| [realm.json](keycloak/realm.json) | den Realm `demo`, mit drei erfundenen Benutzern |
| [lambdaORM.yaml](keycloak/lambdaORM.yaml) | das Schema: sechs Entitäten, ihre Tabellen, eine View und eine Rolle |
| [data-gateway.config.yaml](keycloak/data-gateway.config.yaml) | den Benutzer des Agenten, `auditor`, und seinen Schlüssel |
| [grants.sql](keycloak/grants.sql) | den Benutzer der Datenbank, der sechs Tabellen liest |

Keycloak legt seine Tabellen beim Start an. Sobald die erste Zeile antwortet, legen Sie den Benutzer der Datenbank an:

```sh
docker compose logs keycloak | grep "started in"
docker compose exec -T postgres psql -U keycloak < grants.sql
```

## Was der Agent sehen darf {#role}

Es gibt drei Schranken, jede enger als die vorige:

1. **Der Benutzer der Datenbank** liest sechs Tabellen. Die mit Passwörtern, Sitzungen, Tokens und Geheimnissen gehören
   nicht dazu: Nicht einmal das Gateway kann sie lesen.
2. **Das Schema** hat diese sechs Entitäten und sonst nichts. Für den Agenten gibt es `Credentials` nicht.
3. **Die View und die Rolle** maskieren die E-Mail und lassen nur die Benutzer, Gruppen und Rollen des Realms `demo`:

```yaml
views:
  - name: identity
    entities:
      - name: Users
        properties:
          - { name: "*" }
          - { name: email, readExp: "maskEmail(email)" }
      - { name: "*" }
    roles:
      - name: auditor
        entities:
          - { name: Realms, readExp: "id == context.realm" }
          - { name: Users, readExp: "realmId == context.realm" }
          - { name: Groups, readExp: "realmId == context.realm" }
          - { name: Roles, readExp: "realmId == context.realm" }
          - { name: UserGroups, read: true }
          - { name: UserRoles, read: true }
```

`context.realm` ist `demo`, weil die Konfiguration des Gateways es für den Benutzer `auditor` so festlegt; der Agent kann es
nicht ändern. Die Rolle schreibt nicht: Sie hat kein `write: true`.

Prüfen Sie es, bevor Sie den Agenten verbinden:

```sh
curl -X POST http://localhost:8080/execute -H "X-Api-Key: auditor-demo-key" -H "Content-Type: application/json" \
  -d '{"query": "Users.map(p => [p.username, p.email, p.enabled])"}'
```

```json
[{"username":"ana","email":"a**@example.com","enabled":true},
 {"username":"bruno","email":"b****@example.com","enabled":false},
 {"username":"carla","email":"c****@example.com","enabled":true}]
```

Der Administrator von Keycloak, der im Realm `master` ist, steht nicht in der Antwort.

## Den Agenten verbinden {#connect}

Mit Claude Code:

```sh
claude mcp add --transport http keycloak http://localhost:8081/mcp --header "X-Api-Key: auditor-demo-key"
```

Andere Clients: [Einen Agenten verbinden](Connect.md#other-clients). Dann fragen Sie ihn:

> Welche deaktivierten Benutzer haben noch die Rolle billing-admin?

Der Agent liest die Entitäten, schreibt die Abfrage und führt sie mit `orm_execute` aus. Das ist die Abfrage, die es
beantwortet, und ihr Ergebnis:

```typescript
UserRoles
  .filter(p => p.role.name == "billing-admin" && !p.user.enabled)
  .map(p => { user: p.user.username, email: p.user.email })
```

```json
[{"user":"bruno","email":"b****@example.com"}]
```

Versucht er, etwas zu ändern, lehnt das Gateway es mit `ForbiddenError` ab.

## Auf Ihrem eigenen Keycloak {#yours}

- **Gehen Sie vom Katalog aus.** λORM hat das ganze Schema von Keycloak, mit 101 Entitäten und Versionen von 15.0 bis 26.8,
  und 50 Beispielabfragen: [Bekannte Produkte](../schema/KnownSchemas.md). Wählen Sie Ihre Version und nur die Entitäten,
  die Sie brauchen.
- **Legen Sie einen Benutzer der Datenbank an, der nur liest**, Tabelle für Tabelle, wie in `grants.sql`, mit eigenem
  Passwort.
- **Nutzen Sie eine Kopie oder eine Replika**, wenn möglich, und führen Sie auf dieser Datenbank nie `push`, `drop` oder
  `migrate` aus.
- **Bedenken Sie, wohin die Daten gehen.** Was der Agent liest, geht an den Anbieter seines Modells: Auch Namen und
  Benutzernamen sind personenbezogene Daten. Maskieren Sie sie ebenso, wenn der Agent sie nicht braucht.
- **Um etwas zu ändern, nutzen Sie die API von Keycloak**, nicht seine Tabellen.

## Beenden {#stop}

`docker compose down -v` im Ordner entfernt die Container und ihre Daten.

*Keycloak ist Open-Source-Software unter der Apache-2.0-Lizenz. Die Namen der Produkte gehören ihren Inhabern; diese
Anleitung stammt nicht vom Keycloak-Projekt und wird nicht von ihm unterstützt.*
