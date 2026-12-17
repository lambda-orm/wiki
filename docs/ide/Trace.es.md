# Trace

Lo que λORM hizo para una consulta al ejecutarla: su compilación, las conexiones que tomó, cada sentencia que mandó a
una fuente con sus includes, las transacciones, y en streaming el cursor y cada lote, con el tiempo de cada uno. Es una
pestaña de una [consulta](Queries.md), junto a **plan**; donde [Plan](Plan.md) dice lo que λORM va a hacer, Trace dice
lo que hizo y cuánto tardó.

La casilla **trace** de **ejecutar** (desmarcada por defecto) hace que **run** pida el trace de la consulta
(`options.trace`; data-gateway ≥ 9.15): lo que λORM hizo para ella, como spans con sus tiempos. Marcada, aparece una
pestaña **trace** entre **plan** e **historial**; desmarcada, nada cambia. Un gateway que no da el trace lo dice (`Este
gateway no dio el trace (necesita un data-gateway en Rust ≥ 9.15).`).

| Parte | Qué tiene |
| --- | --- |
| la barra | **total** (el tiempo del todo), cuántas **sentencias** y **conexiones**, los **errores** cuando los hay; **expandir todo**, **contraer todo** y **copiar** (los spans como JSON) |
| el árbol | una fila por span: `execute` (la raíz), `compile`, `connection` (la espera de una conexión de un pool), `sentence` (cada una enviada a una source, con sus includes), `includes`, `transaction`, `cursor` y `fetch` (una lectura en streaming); cada una con lo que dice (entidad, source, filas…), su tiempo como una barra sobre el tiempo del todo, y su duración. ▾ / ▸ pliegan un span con hijos |
| el detalle | un span elegido: su inicio y su duración, su error, su expresión o su sentencia, sus parámetros (de una lista larga, los primeros 20 y cuántos más hay) y sus demás atributos |

Es en vivo: mientras corre una lectura en streaming, los spans llegan a medida que ocurren (`trazando…`), y los que no
terminaron crecen. El trace es `options.trace` de [execute](../data-gateway/Rest.md#trace); no cambia nada del
resultado.

![La pestaña Trace: los spans de una lectura con includes, uno elegido](images/ide-query-trace.png)

## Cómo leer un trace {#reading}

Cada span está dentro de aquel en el que corrió. Para `Orders.include(p => p.details)` (el ejemplo de
[execute](../data-gateway/Rest.md#trace)):

```text
execute      Orders.include(p => p.details)               12.4 ms
├ compile    Orders · select · cache                       0.3 ms
└ sentence   Orders · default · 830 rows                  11.7 ms
  ├ connection  default                                    0.3 ms
  └ includes    details · 830 parents · sequential         6.2 ms
    └ sentence  Orders.details · default · 2155 rows       5.9 ms
```

- La `connection` que toma una sentencia y sus `includes` están dentro de esa `sentence`, así que el tiempo de una
  sentencia cuenta sus includes. La sentencia de cada include está dentro de sus `includes`, con los ids de sus padres
  como `parameters`.
- Una `connection` larga es una espera por una conexión libre del pool de su fuente.
- `includes` dice en `mode` cómo se leyeron: `spread` o `parallel` (en otras conexiones libres del pool, a la vez) o
  `sequential` (uno tras otro, en la conexión de la consulta, como en una transacción).
- Una consulta entre fuentes tiene un `execute` dentro de otro: λORM corre antes la otra fuente.

La casilla **trace** y la opción **trace** de [Opciones](Queries.md#options) son una sola: marcar una marca la otra.
