# Streams und Dateien {#streams}

## Lesen im Streaming {#stream}

```go
func (c *Client) Stream(ctx context.Context, query string, data any, options *QueryOptions) (*Stream, error)
```

`Stream` liest eine Abfrage Batch für Batch, so wie das Gateway sie liest: Das ganze Ergebnis liegt nie im Speicher,
weder im Gateway noch im Programm. Es funktioniert wie `sql.Rows`:

| Methode | |
| --- | --- |
| `Next() bool` | geht zum nächsten Batch; `false` am Ende oder bei einem Fehler |
| `Decode(v any) error` | dekodiert die Zeilen des aktuellen Batches in `v`, einen Zeiger auf ein Slice (`*[]Order`, `*[]map[string]any`…) |
| `Batch() []json.RawMessage` | die Zeilen des aktuellen Batches, jede als ihr JSON |
| `Err() error` | der Fehler, der den Stream beendet hat; `nil`, wenn er gut endete oder geschlossen wurde |
| `Close() error` | stoppt den Stream; vor seinem Ende stoppt auch das Lesen im Gateway |

```go
s, err := gw.Stream(ctx, "Orders.include(p => p.details)", nil, &gateway.QueryOptions{BatchSize: 500})
if err != nil {
	return err
}
defer s.Close()
for s.Next() {
	var orders []Order
	if err := s.Decode(&orders); err != nil {
		return err
	}
	process(orders)
}
return s.Err()
```

- `QueryOptions.BatchSize` sind die Zeilen jedes Batches, 1 bis 10 000 (0: der Standard des Gateways).
- Über REST ist es `POST /execute` mit `Accept: application/x-ndjson` ([REST](../../data-gateway/Rest.md#streaming));
  über WebSocket `query.stream` ([WebSocket](../../data-gateway/WebSocket.md#streaming)). Über MCP schlägt es mit dem
  Code `unsupported` fehl.
- Nur Lesen: Ein Schreiben schlägt mit dem Code `invalid` fehl (`StreamNotSupportedError`).
- Ein Fehler vor den ersten Zeilen kann von `Stream` oder von `Err` kommen; ein späterer (der des Gateways, mit
  demselben Code wie bei `Execute`) kommt von `Err`. Ein vor dem Ende abgebrochener Stream ist der Code `transport`.
- Die Schleife früh zu verlassen ist in Ordnung: `defer s.Close()` stoppt das Lesen im Gateway.

## Dateien der Eigenschaften {#files}

`gw.Files` ist für die Eigenschaften, deren Wert der Schlüssel einer Datei in einem Speicher ist (`files.properties`
des Gateways, [Dateien von Eigenschaften](../../data-gateway/Configuration.md#files)). Das Gateway signiert kurzlebige
URLs, und die Bytes gehen zwischen Programm und Speicher, nie über das Gateway. REST und WebSocket (über MCP
`unsupported`).

!!! note
    Die Dateien sind im Gateway noch nicht verfügbar: Diese Methoden antworten mit 501 (der Code `internal`,
    Status 501).

| Methode | Liefert |
| --- | --- |
| `Files.List(ctx)` | `[]FileProperty{Entity, Property, Storage, MaxBytes, Types}`: die Eigenschaften mit Dateien, die die Anmeldedaten sehen |
| `Files.Upload(ctx, entity, property, FileUploadRequest{Name, Type, Size})` | `FileUpload{Key, URL, Method, Headers, ExpiresAt}`: eine signierte URL zum Hochladen einer Datei (Schreibrecht auf der Entität; Typ und Größe innerhalb dessen, was ihr Speicher annimmt) |
| `Files.URL(ctx, entity, property, key)` | `FileURL{URL, ExpiresAt}`: eine signierte URL zum Lesen der Datei, die eine Zeile hält |

```go
up, err := gw.Files.Upload(ctx, "Products", "photo", gateway.FileUploadRequest{Name: "mate.jpg", Type: "image/jpeg", Size: size})
// eine Anfrage mit up.Method und up.Headers an up.URL, die Bytes als Body; dann up.Key mit einem Update speichern
_, err = gw.Execute(ctx, "Products.update(p => ({ photo: key })).filter(p => p.id == id)", map[string]any{"key": up.Key, "id": 77}, nil)
link, err := gw.Files.URL(ctx, "Products", "photo", up.Key)
```

## Benachrichtigungen und Abonnements {#on}

!!! note
    Die Abonnements auf Datenänderungen und die Benachrichtigungen sind im Gateway noch nicht verfügbar: Es antwortet
    mit 501 ([Änderungen](../../data-gateway/Changes.md)). Die API des Clients ist schon da, über WebSocket.

Sie brauchen eine `ws://`- oder `wss://`-Verbindung; auf jedem anderen Transport schlagen sie mit dem Code
`unsupported` fehl.

```go
func (c *Client) Subscribe(ctx context.Context, to SubscribeTarget, listener func(Event)) (*Subscription, error)
func (c *Client) On(event string, listener func(params json.RawMessage)) (off func(), err error)
```

- `SubscribeTarget{Entity: "Orders"}` folgt den Schreibvorgängen einer Entität (je Schreiben: die Aktion, die
  Schlüssel, die ihre View sieht, die Anzahl); `SubscribeTarget{Query: …, Data: …}` dem Ergebnis einer Abfrage und
  `SubscribeTarget{Name: …, Data: …}` dem einer benannten Abfrage (ihr jetziges Ergebnis in `Subscription.Result`, und
  erneut, wenn es sich ändert).
- Der Listener bekommt `Event{Type, Subscription, Params}`; `Type` ist `gateway.EventDataChanged` (`data.changed`),
  `EventQueryChanged` (`query.changed`) oder `EventSubscriptionFailed` (`subscription.failed`).
- `sub.Unsubscribe(ctx)` beendet ein Abonnement.
- `On` hört auf eine Benachrichtigung des Gateways: `EventQueueCompleted` und `EventQueueFailed` (wenn ein
  `ExecuteQueued` dieser Verbindung endet), `EventSchemaStatusChanged`. Es liefert die Funktion, die das Zuhören beendet.
- Die Listener laufen auf der Goroutine, die den Socket liest: Sie dürfen nicht blockieren (Arbeit an einen Channel
  übergeben).

```go
gw, err := gateway.Connect(ctx, "ws://localhost:8083/northwind", gateway.WithAPIKey(key))
sub, err := gw.Subscribe(ctx, gateway.SubscribeTarget{Entity: "Orders"}, func(e gateway.Event) {
	events <- e
})
defer sub.Unsubscribe(ctx)
```
