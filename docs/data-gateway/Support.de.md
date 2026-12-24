# Tests, Versionen und Support {#support}

Diese Seite sagt, was am Data Gateway getestet ist, wie seine Versionen funktionieren, wo es Hilfe gibt und was Ihnen
bleibt, wenn das Projekt endet. Lesen Sie sie, bevor Sie das Gateway in Produktion nehmen.

## Was getestet ist {#tests}

- **Das Gateway**, bei jeder Änderung in seinem öffentlichen Repository: seine eigenen Tests, eine Suite, die dieselben
  Fälle mit allen Clients gegen das Gateway ausführt, und die Anmeldung mit einem Identitätsanbieter (Keycloak). Die
  Ergebnisse stehen in [GitHub Actions](https://github.com/lambda-orm/data-gateway/actions).
- **Die Datenbanken**: welche Engines getestet sind, mit welcher Version und wie weit:
  [Datenbanken](../schema/Engines.md#tested).
- **Die Performance**, mit den Ergebnissen, die für das Gateway sprechen, und denen, die es nicht tun:
  [Performance](../Performance.md#measurements).
- **Was fehlt**, steht auch da: [Noch nicht verfügbar](Comparison.md#not-yet).

## Versionen {#versions}

- Jede Version des Gateways ist ein Tag seines Docker-Images. **Legen Sie den Tag in einem Deployment fest** (`latest`
  ändert sich mit jeder Version).
- Das [Änderungsprotokoll](CHANGELOG.md) sagt, was jede Version bringt, und kennzeichnet mit **Breaking**, was eine
  Änderung von Ihnen verlangt. Lesen Sie es vor dem Upgrade, und testen Sie die neue Version zuerst außerhalb der
  Produktion.
- Korrekturen kommen in neuen Versionen, oft mehrere pro Woche: Ältere Versionen erhalten sie nicht.

## Hilfe bekommen oder ein Problem melden {#issues}

Öffnen Sie ein [Issue](https://github.com/lambda-orm/data-gateway/issues) im Repository des Data Gateways, ob zum Gateway,
zu λORM, zur IDE, zu `dgw` oder zu einem Client. Sehen Sie zuerst nach, ob es schon eines gibt. Es hilft anzugeben:

- die Version des Gateways und die des Clients oder der IDE;
- die Datenbank und ihre Version;
- die Abfrage, den Teil des Schemas, den sie nutzt, und den ganzen Fehler, **ohne Passwörter, Schlüssel oder Daten von
  Personen**: Die Issues sind öffentlich.

Das Data Gateway wird von seinem Autor gepflegt, ohne garantierte Antwortzeit.

## Ein Sicherheitsproblem {#security}

**Öffnen Sie für eine Schwachstelle kein öffentliches Issue**: Es würde sie allen verraten, bevor es eine Korrektur gibt.
Melden Sie sie vertraulich, wie es die
[Sicherheitsrichtlinie](https://github.com/lambda-orm/data-gateway/blob/main/SECURITY.md) des Repositorys beschreibt.

## Wenn das Projekt endet {#continuity}

- **Ihre Daten bleiben in Ihren Datenbanken**, in Ihren eigenen Tabellen: Das Gateway behält keine Kopie.
- **Ihr Modell ist Text**: Das Schema, die Abfragen und die Konfiguration sind Ihre YAML-Dateien.
- **Was Sie installiert haben, läuft weiter**: Es braucht keinen Lizenzschlüssel und keinen Dienst des Autors. Bewahren
  Sie eine Kopie des Images in Ihrer eigenen Registry auf.
- **Der Code ist verfügbar**: der des Gateways in seinem [Repository](https://github.com/lambda-orm/data-gateway), der von
  λORM in seinem [Crate](https://crates.io/crates/lambdaorm). Sie dürfen ihn ändern und Ihre eigene Version bauen, im
  Rahmen seiner [Lizenz](../usage/License.md).
