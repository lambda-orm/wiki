# Seed {#seed}

Diese Seite erklärt seed: die Daten, mit denen ein Stage beginnt (Kataloge, ein erster Benutzer, Testdaten), im Schema
deklariert und angewendet, ohne sie zu duplizieren. Verwenden Sie es, um eine neue Datenbank, eine
Entwicklungsumgebung oder einen Test einzurichten.

```yaml
infrastructure:
  stages:
    - name: dev
      sources: [{ name: db }]
      seed: [data/seed/base.json, data/seed/dev.json]   # relative to the schema, applied in order
```

- **Format:** Jede Datei ist wie die von `stage export` (`{ entities: [{ entity, rows }] }`). Stages können Dateien
  gemeinsam nutzen (`base.json`) und eigene hinzufügen.
- **Idempotent:** Von jeder Entität fügt es nur die Zeilen ein, deren Schlüssel (der Primärschlüssel oder der
  eindeutige, wenn die Zeilen den Primärschlüssel nicht mitbringen, wie bei einem Autoincrement-Schlüssel) noch nicht
  in der Datenbank ist. **Eine bereits vorhandene Zeile wird nicht angetastet**, sodass erhalten bleibt, was jemand in
  der Datenbank geändert hat. Zeilen ohne ihren Schlüssel sind ein Fehler.
- **Wann:** nur, wenn es angefordert wird, niemals von selbst (damit niemand es versehentlich in der Produktion
  anwendet):

```sh
dgw seed --stage dev                        # the rows that are not there yet
dgw push --stage dev --yes && dgw seed --stage dev --yes   # after creating or updating the tables
```

```typescript
await admin.command('lab', 'seed', { stage: 'dev' })   // createAdmin of the Node client
```

- **Was es zurückgibt:** pro Datei und Entität die eingefügten Zeilen und diejenigen, die bereits vorhanden waren. Mit
  [Observability](Observability.md) hinterlässt es ein Ereignis `schema.change` vom Typ `stage.seed`.

Das Gateway führt seed als Job seines [Management](../data-gateway/Admin.md#the-commands)-Ports aus, mit einer
Vorschau der Dateien, die es importiert (`stage.import`).
