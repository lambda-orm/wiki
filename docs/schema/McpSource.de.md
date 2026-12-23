# Ein MCP-Server als Quelle {#mcp-source}

Der Dialekt **`Mcp`** macht die Tools eines [MCP](https://modelcontextprotocol.io)-Servers zu den Operationen der
Entitäten der Domäne: Ein Tool listet die Zeilen, ein anderes gibt eine nach ihrem Schlüssel, andere schreiben.
Verwenden Sie ihn für ein Produkt, das einen MCP-Server hat, aber keine API oder Datenbank zur Hand: Seine Daten
werden mit denselben Ausdrücken abgefragt und in Beziehung gesetzt wie Ihre Tabellen.

Er funktioniert wie [eine REST-API](HttpSource.md): Was das Tool nicht filtern, sortieren oder gruppieren kann,
geschieht im Speicher. Er braucht data-gateway ≥ 9.38.0.

!!! note
    Dies ist eine Quelle, **aus** der λORM liest. Das MCP, das das Gateway den KI-Agenten **anbietet**, ist etwas
    anderes: [MCP](../data-gateway/Mcp.md).

```yaml
infrastructure:
  mappings:
    - name: gitea
      entities:
        - name: Repos
          mapping: repo_read                        # the tool that lists its rows
          mcp:
            list: "repo_read?method=list_my_repos"  # with a fixed argument
            params: [page, perPage]                 # the arguments of the list that are not a field
          properties:
            - { name: fullName, mapping: full_name }
            - { name: perPage, mapping: per_page }
        - name: Issues
          mapping: list_issues
          mcp:
            get: "issue_read?method=get&number={id}"   # the tool of one, with its key
            filters: [state]                           # the fields the tool filters by
            insert: none                               # it has none: an insert is an error
  sources:
    - name: gitea
      dialect: Mcp
      mapping: gitea
      connection: { url: https://gitea.example.com/mcp, headers: { Authorization: 'Bearer ${GITEA_TOKEN}' } }
```

16 [bekannte Produkte](KnownSchemas.md#kinds) bringen dieses Mapping fertig mit (`gitea_mcp`, `grafana_mcp`,
`netbox_mcp`…).

## Die Tools einer Entität {#tools}

Das `mapping` der Entität ist das Tool, das ihre Zeilen listet. Der Schlüssel `mcp` des Entitäts-Mappings sagt den Rest:

| Schlüssel | Beschreibung |
| --- | --- |
| `list` | das Tool der Liste, wenn es feste Argumente braucht: `tool?argument=value` |
| `get` | das Tool einer einzelnen Zeile, mit ihrem Schlüssel: `issue_read?method=get&number={id}`. Ohne es wird die Zeile in der Liste gesucht |
| `insert`, `update`, `delete` | die Tools, die schreiben. Was nicht deklariert ist, gibt es nicht: Schreiben ist ein Fehler |
| `items` | wo die Zeilen in der Antwort stehen, wenn sie in einem Objekt sind (`data.items`) |
| `filters` | die Eigenschaften, nach denen das Tool filtert, als Argumente; der Rest des Filters läuft im Speicher |
| `params` | die Eigenschaften, die Argumente der Liste und keine Felder der Antwort sind (`page`, `perPage`): Sie werden im Filter angegeben, mit Gleichheit, durch `&&` verbunden |
| `none` (als Wert von `list`, `get`, `insert`, `update` oder `delete`) | der Server hat es nicht |

## Die Verbindung {#connection}

Über HTTP (Streamable HTTP):

| Schlüssel | Beschreibung |
| --- | --- |
| `url` | die Adresse des Servers |
| `headers` | seine Header, mit dem Token in einer [Variable](SchemaDefinition-EnvironmentVariables.md) |
| `auth` | OAuth2 Client Credentials, wie bei [einer API](HttpSource.md#authentication) |
| `forward` | Header, die aus dem [Kontext](Context.md) dessen entnommen werden, der die Abfrage ausführt, wie bei [einer API](HttpSource.md#authentication) |
| `timeout` | ms, die auf ein Tool gewartet wird |

Als Programm (stdio), vom Gateway in seinem eigenen Container gestartet:

```yaml
connection: { command: gitea-mcp, args: [-t, stdio], env: { GITEA_ACCESS_TOKEN: '${GITEA_TOKEN}' } }
```

Wer ein Schema bearbeitet, könnte auf diese Weise jedes Programm des Rechners ausführen, deshalb ist es
ausgeschaltet: Das Gateway braucht `LAMBDAORM_MCP_STDIO=true` in seiner Umgebung, und das Programm in seinem Image.
`forward` braucht eine `url`.

## Was sie nicht kann {#limits}

- Es gibt kein Rollback: Innerhalb einer Transaktion warten ihre Schreibvorgänge auf den Commit, wie [die einer
  API](HttpSource.md#transactions).
- `push`, `pull`, `drop` und `fetch` haben nichts zu vergleichen: Sie hat keine Tabellen.
- Eine Liste, die in Seiten kommt, gibt eine Seite: Ein `count` oder ein `sum` gilt für diese Seite.
