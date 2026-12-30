# Lizenz {#license}

Das Data Gateway ist **source-available**: Sein Code ist öffentlich, und Sie dürfen es kostenlos nutzen, ändern und
weitergeben, auch in einem Unternehmen und in Produktion. Das Einzige, was seine Lizenz dem Autor vorbehält, ist, es
anderen **als Dienst** anzubieten. Diese Seite erklärt, was das in der Praxis bedeutet.

Diese Seite ist eine Zusammenfassung, keine Rechtsberatung: Maßgeblich ist der Text der jeweiligen Lizenz.

## Welche Lizenz für welchen Teil gilt {#which-license}

| Komponente | Lizenz |
|---|---|
| Das Data Gateway (`flaviorita/data-gateway`) und seine Engine, λORM | [Elastic License 2.0](https://github.com/lambda-orm/data-gateway/blob/main/LICENSE) (ELv2) |
| Die Data Gateway IDE (Web und Desktop) und `@lambdaorm/ui` | Elastic License 2.0 |
| Die Clients: Node.js, Java (und sein JPA-Provider), C#, Python, Go, Rust | [Apache License 2.0](https://github.com/lambda-orm/data-gateway/blob/main/packages/client-node/LICENSE) |
| Die Kommandozeile `dgw` | Elastic License 2.0 |
| Dieses Wiki | [MIT](https://github.com/lambda-orm/wiki/blob/main/LICENSE) |

Ihre Anwendungen dürfen die Clients enthalten, auch wenn Sie sie verkaufen: Der Code Ihrer Anwendung, der das Gateway
aufruft, gehört Ihnen, unter der Lizenz Ihrer Wahl. Der enthaltene Client behält seine eigene Lizenz, von der eine
Kopie beiliegen muss.

Die Clients sind Open Source: Die Apache License 2.0 erlaubt auch, sie zu ändern und als Teil eines Dienstes anzubieten.
Der Rest dieser Seite betrifft das, was unter der Elastic License 2.0 steht. Der Node.js-Client hat eine Abhängigkeit
unter dieser Lizenz, `@lambdaorm/base` (die Typen von λORM).

## Was die Elastic License 2.0 erlaubt {#allowed}

- **Kostenlos nutzen**, für jeden Zweck: private Projekte, Studium, im Unternehmen, in Produktion.
- **In kommerziellen Produkten nutzen**: Eine Anwendung, die Sie verkaufen, oder Ihr eigenes SaaS darf das Data Gateway
  für den Zugriff auf seine Daten verwenden, solange Ihre Kunden Ihr Produkt erhalten und nicht das Gateway selbst
  (siehe unten).
- **Ändern**: den Code lesen, korrigieren, anpassen, ein eigenes Image bauen.
- **Weitergeben**, geändert oder nicht, kostenlos oder nicht: mit einer Kopie der Lizenz und unter Kennzeichnung Ihrer
  Änderungen.
- **Für andere bereitstellen**: Ein Beratungsunternehmen oder Integrator darf es für einen Kunden installieren und
  betreiben, auf der Infrastruktur des Kunden oder als Teil einer eigenen Lösung.

## Was sie nicht erlaubt {#not-allowed}

- **Es Dritten als gehosteten oder verwalteten Dienst (Managed Service) anzubieten**, der seinen Nutzern Zugang zu
  einem wesentlichen Teil seiner Funktionen gibt: zum Beispiel ein „Data Gateway as a Service“, bei dem sich Kunden
  registrieren, ihre Schemas und Quellen konfigurieren und sie über das von Ihnen betriebene Gateway abfragen. Ob
  dieser Dienst kostenpflichtig oder kostenlos ist, spielt keine Rolle.
- **Lizenz-, Copyright- oder andere Hinweise** des Autors zu entfernen oder zu verbergen.
- **Lizenzschlüssel-Funktionen** zu verschieben, zu deaktivieren oder zu umgehen, falls die Software welche hat (heute
  hat sie keine).

## Beispiele {#examples}

| Fall | Erlaubt? |
|---|---|
| Ein Unternehmen betreibt das Gateway in seinem Kubernetes für seine eigenen Anwendungen und Teams | Ja |
| Das SaaS eines Startups nutzt das Gateway hinter seiner API; seine Kunden nutzen das SaaS, nicht das Gateway | Ja |
| Ein Beratungsunternehmen stellt das Gateway und die IDE für einen Kunden bereit | Ja |
| Jemand forkt es, ändert es und veröffentlicht den Fork mit seiner Lizenz | Ja |
| Eine Cloud bietet ein „verwaltetes Data Gateway“ an: Kunden erstellen Instanzen und verbinden ihre Datenbanken | Nein, ohne Vereinbarung mit dem Autor |
| Eine Plattform bietet ihren Kunden REST, MCP oder die IDE des Gateways als eigenes Produkt an | Nein, ohne Vereinbarung mit dem Autor |

## Als Dienst anbieten {#commercial}

Wer das Data Gateway als gehosteten oder verwalteten Dienst anbieten möchte, oder für jede Nutzung, die die Lizenz
nicht abdeckt, schreibt dem Autor, **Flavio Lionel Rita**, in den [GitHub Discussions](https://github.com/lambda-orm/wiki/discussions).

## Frühere Versionen {#earlier-versions}

Die Lizenz gilt für die ab Dezember 2026 veröffentlichten Versionen. Früher veröffentlichte Versionen behalten die
Lizenz, unter der sie veröffentlicht wurden (die PolyForm Noncommercial License 1.0.0, davor MIT), wie es in ihrer
eigenen `LICENSE` und in den Metadaten ihres Pakets steht. Die unter MIT veröffentlichten Versionen der Clients
und von `dgw` bleiben unter MIT, und die unter der Elastic License 2.0 veröffentlichten Versionen der Clients behalten
diese.
