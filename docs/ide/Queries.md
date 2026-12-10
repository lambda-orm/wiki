# Queries

A query tab is where a query of λORM's [language](../queries/Query-Language.md) is written, checked and run against a
schema of the gateway, with its data and options, and its result seen as a tree, a table, JSON or YAML. Each tab has its
own schema, text, data, options and result; switching tabs loses nothing. A tab is opened with the **+** of the tabs,
with **Query** of an [entity](Entities.md), from a saved query, from **query of the diagram** of a
[diagram](Diagrams.md), or by the [query wizard](QueryWizard.md), which writes one from a diagram.

![A query and its result](images/ide-query.png)

## The toolbar

| Control | What it does |
| --- | --- |
| **schema** | the schema the query runs on (only those that are ready; `/` is the one at the root) |
| **query** / **script** | the mode: a query, or a [script](../data-gateway/Rest.md#script), several queries in one transaction (it runs where the schema has scripts enabled). Each mode keeps its own text |
| copy | copies the query (or the script) |
| format | puts each clause of the query on its own line ([below](#format)) |
| **wizard** | opens the [query wizard](QueryWizard.md) on this query |
| **Save** (Ctrl+S) / **Save as…** | keeps the query in the [workbench](Projects.md); **saved** says it has no changes |

## The editor

The editor knows the domain of the schema and λORM's language:

- **Suggestions** while typing, or with Ctrl+Space:

    | After | It suggests |
    | --- | --- |
    | an entity, `Products.`, or a clause, `….` | the clauses: `filter`, `include`, `map`, `sort`, `page`, `first`, `distinct`, `having`, `insert`, `update`, `delete`…, each with what it does |
    | a variable, `p.` | the properties (with their type, PK, required) and the relations (`→ Categories`) of its entity |
    | a relation to many, `p.details.` | the clauses of a relation (`map`, `filter`, `include`, `first`…) and the members of its entity |
    | a property, `p.name.` | the functions that fit its type (`upper()`, `year()`…), with their documentation |
    | nothing | the variables in scope, the entities and the functions |

- **Errors** marked in the text while typing: half a second after you stop, λORM reads the query in the gateway and
  marks where it fails (`entity Area not found`). It needs `read`.
- **Ctrl+Enter** runs the main action: **run** (or **execute script**).

![Suggestions](images/ide-autocomplete.png)

### Format {#format}

The format button writes each clause on its own line, indented, and splits an include or a map that doesn't fit in 80
columns, one item per line. Formatting twice gives the same text; the strings are kept as they are.

```ts
Orders.filter(p => p.customer.country == 'Germany').include(p => p.customer).page(1, 10)
```

```ts
Orders
	.filter(p => p.customer.country == 'Germany')
	.include(p => p.customer)
	.page(1, 10)
```

## data, options and execute {#the-tabs}

Under the query, four tabs in a panel: **data**, **options**, **execute** (the one it opens on) and, since the IDE
1.12.0, **history** ([below](#history)). The panel folds to its tabs (▾) and its height is dragged (or set with the
arrow keys); the browser remembers both. A • on data or options says it has something.

## Data

The values of the parameters of the query, as a JSON object: in `Orders.filter(p => p.customerId == customer)`,
`customer` is a parameter, and **data** gives it, `{ "customer": "ALFKI" }`. It is folded while it is empty, with its
text on one line; it opens when something fills it. The **parameters** action fills it with the parameters of the
query, each with a value of its type (`0`, `""`, today…), keeping those already there.

## Options

The options the query runs with, on one line (`none: the defaults`, or `stage: default · view: sales`), and **edit**,
which opens them as a **form** or as **JSON**; **done** closes them:

| Option | What it is |
| --- | --- |
| **stage** | where it runs: a stage of the schema, to choose (with data-gateway 4.4, those the roles of the credential allow); empty, its default one |
| **view** | with data-gateway 4.4, when the roles of the credential give more than one: which of them; empty, the one of its roles |
| **chunk size** | rows per batch of a bulk operation |
| **try all it can** | go on when a sentence fails: (default), yes or no |
| **timeout (ms)** | of a script: it stops after this time (script mode) |
| **max iterations** | of a script: its loops, all together (script mode) |
| **headers** | pairs of name and value that go with the query (**add a header**) |

An empty field is not sent. Options the form doesn't know are kept as they are in the JSON.

![Options](images/ide-options.png)

**topic** and **chunk**, next to the options, are those of **execute queued**: the topic of the queue, and the rows
per message.

## Execute {#execute}

Since the IDE 1.10.0 the tab **execute** (it was **result**) has the actions of the query in one bar:
**run** | **result** **plan** **metadata** **model** **parameters** **constraints**. Left of the line, what executes
the query; right of it, the views of the tab, each one what λORM says of the query when it is chosen.

![The tab Execute](images/ide-query-execute.png)

| Button | What it does | Needs |
| --- | --- | --- |
| **run** (Ctrl+Enter) | runs the query and shows its rows in **result** (it was **execute**) | `read`, or `write` for a query that writes |
| **save to file…** (**gzip**) | runs the query into a JSON Lines file ([below](#save-to-file)); a query, not a script | as **run** |
| **execute queued** | sends it to the queue of **topic**, to run later | `queue` |
| **execute script** | runs the script (script mode; the only one there) | `script`, and scripts enabled in the schema |
| **result** | the rows of the last run again, without running it | |
| **plan** | the sentences it would run on each source, without running them | `read` |
| **metadata** | what the query reads and gives: its fields, types and parameters | `read` |
| **model** | the shape of its result | `read` |
| **parameters** | the parameters λORM says it asks for; it also completes **data** with them (without leaving this tab) | `read` |
| **constraints** | the constraints it checks | `read` |

A button the credential can't use is disabled, and its tooltip says why (`"reader" has no queue permission`).
**plan**, **metadata**, **model**, **parameters** and **constraints** read only the text of the query: they send no
data and no options. Choosing one of them doesn't lose the rows of the run: **result** shows them again.

## The result {#the-result}

What **result** (or a view) shows: the status, the operation, its time (in ms, s or min; with a read in streaming, also
the time until the first rows, `first rows 120 ms`), the rows and the size; then four views:

| View | Shows |
| --- | --- |
| **tree** | the result unfolded two levels, each list and object with its size |
| **table** | the rows as a table, when the result is a list of rows; an object in a cell, as JSON |
| **json** / **yaml** | the text, read only, with colours, folding and search |

- The tree shows up to 200 rows (`Showing 200 of N rows: the downloads have all of them.`). Since the IDE 1.11.0 the
  table has all of them and draws only the rows in sight, so it scrolls through 100 000 rows as through 50. Numbers and
  dates follow the regional format of the [preferences](index.md#the-window) (the value as it came, in its tooltip).
- **json** and **yaml** are built only when they are chosen. A result over 10 MB is not shown as text (`The result is
  24.3 MB: too large to show as text here. Use the tree or the table, or export it.`): export it instead.
- Since the next version of the IDE (`@lambdaorm/ui` after 0.10.0) the tree draws the children of a node only while it is open, 100 at a time (**show N more**): a result of nested includes no longer puts hundreds of thousands of elements in the page.
- **clear**, next to the size (not while it reads), lets go of the results of the tab kept in the browser: a large read takes hundreds of MB until another replaces it. A new run lets go of the previous result when it starts.
- **copy** copies what is shown; the table, as tab-separated text, ready to paste in a spreadsheet.
- **export** downloads the whole result as **JSON**, **YAML** or **TXT (tab-separated)**.
- **An error** shows its name, code and message. When the gateway suggests a name (`entity Area not found; did you
  mean Areas?`), **use Areas** replaces it in the query.

## Large results {#large-results}

Since the IDE 1.11.0, with a data-gateway ≥ 8.2, **run** reads a query in streaming ([NDJSON](../data-gateway/Rest.md#streaming)):
the rows show as they come (`reading… 35000 rows`), and the result needn't wait for the last one.

- **stop**, next to the count, ends the read: the rows read until then stay (`Stopped: the 35000 rows read until
  then.`).
- The workbench keeps at most **100 000 rows**. It stops there and says so (`Stopped at 100000 rows, the most the
  workbench keeps: page the query (.page(1, n)) or filter it more.`). For more rows, [save them to a
  file](#save-to-file).
- With an older gateway, a query that writes, or one that can't be read in streaming, **run** runs as before: the result
  comes whole, at the end.

## Save to file {#save-to-file}

Since the IDE 1.12.0, **save to file…**, next to **run**, runs the query in streaming into a
[JSON Lines](https://jsonlines.org/) file: a row per line, as the gateway sends them, never kept in the IDE. With
**gzip** checked it is compressed as it is written (`.jsonl.gz`). The suggested name is the schema and the time
(`northwind-20261207-003801.jsonl`).

| Where | How the file is written | Limit |
| --- | --- | --- |
| Chrome, Edge, the desktop IDE | a dialog asks where, and the rows go to the disk as they come | none |
| Firefox, Safari | kept in memory until the end, then downloaded | 100 000 rows: it stops there and says so |

100 000 employees with 4 includes make a file of 146 MB (15 MB with gzip), in about 5 s.

- While it saves, the result counts the rows (`saving… 35000 rows`) and **stop** ends it: the file keeps the rows
  written.
- At the end: `Saved 100000 rows to` the file.
- A query that fails halfway leaves its file with the rows written until then, and the result says it is incomplete
  (`Incomplete: 35000 rows saved before the error to` the file). One that fails before its first row leaves no file.
- With a gateway older than 8.2 the file is written when the whole answer comes.

### The path of the file {#the-path-of-the-file}

Since the IDE 1.13.0 the result and the [history](#history) show the file with a button that copies it:

- **The desktop IDE** saves with the native dialog and writes the file itself: it shows the whole path
  (`/data/exports/northwind-20261207-003801.jsonl`), and **copy the path**.
- **A browser** tells the page only the name of the file, not its folder: the IDE shows the name, **copy the name**,
  and its tooltip says the file is where you chose to save it.

## History {#history}

Since the IDE 1.12.0, **history (N)** is a tab next to **execute** (it was a list under the result). It has every
execution of the schema, the last 100, newest first, failed ones too:

| Column | What it has |
| --- | --- |
| **when** | the date and time it ran |
| **query** | its text (`script:` before a script); a click loads it in the editor, with its data and options |
| **result** | the status, or the error; `(stopped)` when it was stopped, `(cut)` when it reached the limit |
| **rows** / **size** | what it read |
| **total** | the time of the whole execution |
| **first rows** | the time until the first rows of a read in streaming |
| **file** | the file it was [saved to](#the-path-of-the-file), with its copy button; ⚠ when it is incomplete |

It never keeps the rows nor a credential. **clear history** empties it. It is kept in the browser.
