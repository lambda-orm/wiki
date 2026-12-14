# Streams and files {#streams}

## Reading in streaming {#stream}

```go
func (c *Client) Stream(ctx context.Context, query string, data any, options *QueryOptions) (*Stream, error)
```

`Stream` reads a query a batch at a time, as the gateway reads it: the whole result is never in memory, neither in the
gateway nor in the program. It works like `sql.Rows`:

| Method | |
| --- | --- |
| `Next() bool` | advances to the next batch; `false` at the end, or on an error |
| `Decode(v any) error` | decodes the rows of the current batch into `v`, a pointer to a slice (`*[]Order`, `*[]map[string]any`…) |
| `Batch() []json.RawMessage` | the rows of the current batch, each one as its JSON |
| `Err() error` | the error that ended the stream; `nil` when it ended well, or was closed |
| `Close() error` | stops the stream; before its end, the read in the gateway stops too |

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

- `QueryOptions.BatchSize` is the rows of each batch, 1 to 10 000 (0: the default of the gateway).
- Over REST it is `POST /execute` with `Accept: application/x-ndjson` ([REST](../../data-gateway/Rest.md#streaming));
  over WebSocket, `query.stream` ([WebSocket](../../data-gateway/WebSocket.md#streaming)). On MCP it fails with the
  code `unsupported`.
- Only reads: a write fails with the code `invalid` (`StreamNotSupportedError`).
- An error before the first rows can come from `Stream` or from `Err`; an error after them (the gateway's, with the
  same code as `Execute`'s) comes from `Err`. A stream cut before its end is the code `transport`.
- Leaving the loop early is fine: `defer s.Close()` stops the read in the gateway.

## Files of the properties {#files}

`gw.Files` is for the properties whose value is the key of a file in a storage (`files.properties` of the gateway,
[Files of properties](../../data-gateway/Configuration.md#files)). The gateway signs short-lived URLs and the bytes go
between the program and the storage, never through the gateway. REST and WebSocket (on MCP, `unsupported`).

!!! note
    The files are not available yet in the gateway: these methods answer 501 (the code `internal`, status 501).

| Method | Answers |
| --- | --- |
| `Files.List(ctx)` | `[]FileProperty{Entity, Property, Storage, MaxBytes, Types}`: the properties that keep files the credential sees |
| `Files.Upload(ctx, entity, property, FileUploadRequest{Name, Type, Size})` | `FileUpload{Key, URL, Method, Headers, ExpiresAt}`: a signed URL to upload a file (write on the entity; its type and size within what its storage takes) |
| `Files.URL(ctx, entity, property, key)` | `FileURL{URL, ExpiresAt}`: a signed URL to read the file a row keeps |

```go
up, err := gw.Files.Upload(ctx, "Products", "photo", gateway.FileUploadRequest{Name: "mate.jpg", Type: "image/jpeg", Size: size})
// a request with up.Method and up.Headers to up.URL, the bytes as its body; then keep up.Key with an update
_, err = gw.Execute(ctx, "Products.update(p => ({ photo: key })).filter(p => p.id == id)", map[string]any{"key": up.Key, "id": 77}, nil)
link, err := gw.Files.URL(ctx, "Products", "photo", up.Key)
```

## Notifications and subscriptions {#on}

!!! note
    The subscriptions to the changes of the data and the notifications are not available yet in the gateway: it
    answers 501 ([Changes](../../data-gateway/Changes.md)). The API of the client is already there, over WebSocket.

They need a `ws://` or `wss://` connection; on any other transport they fail with the code `unsupported`.

```go
func (c *Client) Subscribe(ctx context.Context, to SubscribeTarget, listener func(Event)) (*Subscription, error)
func (c *Client) On(event string, listener func(params json.RawMessage)) (off func(), err error)
```

- `SubscribeTarget{Entity: "Orders"}` follows the writes of an entity (each write: its action, the keys its view sees,
  the count); `SubscribeTarget{Query: …, Data: …}` the result of a query, and `SubscribeTarget{Name: …, Data: …}` that
  of a named query (its result now in `Subscription.Result`, and again when it changes).
- The listener gets `Event{Type, Subscription, Params}`; `Type` is `gateway.EventDataChanged` (`data.changed`),
  `EventQueryChanged` (`query.changed`) or `EventSubscriptionFailed` (`subscription.failed`).
- `sub.Unsubscribe(ctx)` ends a subscription.
- `On` listens to a notification of the gateway: `EventQueueCompleted` and `EventQueueFailed` (when an `ExecuteQueued`
  of this connection ends), `EventSchemaStatusChanged`. It answers the function that stops listening.
- The listeners run on the goroutine that reads the socket: they must not block (hand the work to a channel).

```go
gw, err := gateway.Connect(ctx, "ws://localhost:8083/northwind", gateway.WithAPIKey(key))
sub, err := gw.Subscribe(ctx, gateway.SubscribeTarget{Entity: "Orders"}, func(e gateway.Event) {
	events <- e
})
defer sub.Unsubscribe(ctx)
```
