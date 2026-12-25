# Performance tests {#performance-tests}

A performance test runs queries and scripts that already exist, many times and many at once, and says how long they
take and how many the gateway answers per second. It answers three questions: whether a query is fast enough, how many
calls at once the gateway holds, and whether a change made it better or worse.

It needs IDE ≥ 1.39.0, web or desktop. The gateway needs nothing new, but `scripts.enabled` to run scripts.

![The results of a performance test](images/ide-performance-results.png)

## A new test {#new}

The **+** of the [bar](index.md#the-bar) → **New performance test**, or the **+** of **workbench** or of a folder: a name, a
description and the folder. Its tabs:

| Tab | What it has |
| --- | --- |
| **Information** | the name, the description, the schema and the dates |
| **Config** | the test as YAML, with what is wrong in it |
| **Tree** | the same as a tree of steps, with a form for each one: add, duplicate, move, remove |
| **Diagram** | the same as a diagram; while it runs, with the times of each step |
| **Results** | the report of each run, and the comparison of two |

**Config** and **Tree** change the same text: use the one you prefer.

![The steps as a tree](images/ide-performance-tree.png)

## The steps {#steps}

```yaml
stage: default
timeout: 10s
limits: { p95: 100ms, errors: 1% }
steps:
  - name: warm-up
    run: storefront.productById
    data: { id: 1 }
    times: 50
    warmup: true
  - sleep: 200ms..500ms
  - name: load
    mode: cycle
    concurrency: [1, 10, 50]
    duration: 10s
    steps:
      - run: storefront.productById
        data: [{ id: 1 }, { id: 2 }, { id: 3 }]
      - name: product page
        mode: parallel
        steps:
          - run: storefront.categories
          - run: storefront.ordersOf
            data: { customerId: VINET }
```

| A step is | With | What it does |
| --- | --- | --- |
| a **call** | `run` | runs a query or a script of a [project](Application.md), by its name |
| | `saved` | runs one of the [workbench](Projects.md), by its folder and name: `Reports/Sales` |
| a **sleep** | `sleep` | waits `2s`, or a time between two: `100ms..500ms` |
| a **group** | `steps`, `mode` | runs its steps, which may be groups too |

The `mode` of a group is `sequence` (one after another, the default), `parallel` (all at once) or `cycle` (each turn takes
the next step and, after the last, the first again).

A call or a group also takes:

| Key | What it is |
| --- | --- |
| `name` | what it is called in the diagram and in the results |
| `times` or `duration` | how much it is repeated: a number of times, shared by all that run at once, or a time (`30s`, `2m`; an hour at most) |
| `concurrency` | how many at once. A list, `[1, 10, 50]`, is a **ramp**: one level after another, up to the first one that doesn't keep the limits |
| `warmup: true` | it runs, but it isn't measured |
| `data` | of a call: its parameters. A list of objects is taken in turn, so that not all the calls ask for the same |

And the test: `stage` and `view` (without them, those by default), `timeout` of each call (30 s without it) and `limits`.

## The limits {#limits}

`limits` says when the test passes: `p50`, `p95` and `p99` (the time that 50, 95 or 99 % of the calls don't exceed), `errors`
(the most, `1%`) and `perSecond` (the fewest calls per second). Without limits there is no **Passed** nor **Failed**: only the
times.

## Running it {#run}

**Run** starts it and **Stop** ends it: what was measured until then is kept as a report. Before, it says how many calls at
once there will be.

- **The calls are made by the server of the IDE**, not by the browser, which sends only a few at once. The times are the
  ones between that server and the `management` of the gateway, whose limits (`rateLimit`, sessions) count too.
- It makes at most 500 calls at once: `DATA_GATEWAY_IDE_PERF_MAX_CONCURRENCY` ([Deploying](Deploying.md#its-targets)).
- **A test that writes asks first**, with the names of what writes, or may. Nothing is undone at the end: use a stage
  with test data.

![The diagram while it runs](images/ide-performance-diagram.png)

## The reports {#reports}

Each run leaves a report: the calls, the errors, the calls per second, the mean and the percentiles of the test and of each step
(of each level, in a ramp), how they went along the time, and the errors by their message. For a ramp, it says how many
calls at once it held.

**Compare with** puts another run next to it, with the difference of each number. When the test changed between the two, it
says so.

## Where they are kept {#kept}

The tests and their reports (the last 50 of each test) are kept in **the browser**, or in the desktop app: nobody else sees them,
and they go if the data of the site is cleared. **Export**, in the bar, gives the YAML of the test or the JSON of a
report.
