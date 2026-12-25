# Tests de performance {#performance-tests}

Un test de performance ejecuta consultas y scripts que ya existen, muchas veces y muchos a la vez, y dice cuánto tardan y
cuántos responde el gateway por segundo. Contesta tres preguntas: si una consulta es lo bastante rápida, cuántas llamadas a la
vez aguanta el gateway, y si un cambio lo mejoró o lo empeoró.

Necesita IDE ≥ 1.39.0, web o de escritorio. El gateway no necesita nada nuevo, salvo `scripts.enabled` para ejecutar scripts.

![Los resultados de un test de performance](images/ide-performance-results.png)

## Un test nuevo {#new}

El **+** de la [barra](index.md#the-bar) → **Nuevo test de performance**, o el **+** de **workbench** o de una carpeta: un
nombre, una descripción y la carpeta. Sus pestañas:

| Pestaña | Qué tiene |
| --- | --- |
| **Información** | el nombre, la descripción, el esquema y las fechas |
| **Config** | el test como YAML, con lo que está mal en él |
| **Árbol** | lo mismo como un árbol de pasos, con un formulario para cada uno: agregar, duplicar, mover, quitar |
| **Diagrama** | lo mismo como un diagrama; mientras se ejecuta, con los tiempos de cada paso |
| **Resultados** | el reporte de cada ejecución, y la comparación de dos |

**Config** y **Árbol** cambian el mismo texto: usa el que prefieras.

![Los pasos como un árbol](images/ide-performance-tree.png)

## Los pasos {#steps}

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

| Un paso es | Con | Qué hace |
| --- | --- | --- |
| una **llamada** | `run` | ejecuta una consulta o un script de un [proyecto](Application.md), por su nombre |
| | `saved` | ejecuta uno del [workbench](Projects.md), por su carpeta y su nombre: `Reports/Sales` |
| una **pausa** | `sleep` | espera `2s`, o un tiempo entre dos: `100ms..500ms` |
| una **serie** | `steps`, `mode` | ejecuta sus pasos, que también pueden ser series |

El `mode` de una serie es `sequence` (uno tras otro, por defecto), `parallel` (todos a la vez) o `cycle` (cada vez toma el
paso siguiente y, después del último, otra vez el primero).

Una llamada o una serie también lleva:

| Clave | Qué es |
| --- | --- |
| `name` | cómo se llama en el diagrama y en los resultados |
| `times` o `duration` | cuánto se repite: una cantidad de veces, repartida entre todos los que corren a la vez, o un tiempo (`30s`, `2m`; una hora como mucho) |
| `concurrency` | cuántos a la vez. Una lista, `[1, 10, 50]`, es una **rampa**: un nivel tras otro, hasta el primero que no cumple los límites |
| `warmup: true` | se ejecuta, pero no se mide |
| `data` | de una llamada: sus parámetros. Una lista de objetos se usa por turno, para que no todas las llamadas pidan lo mismo |

Y el test: `stage` y `view` (sin ellos, los de por defecto), `timeout` de cada llamada (30 s si no está) y `limits`.

## Los límites {#limits}

`limits` dice cuándo pasa el test: `p50`, `p95` y `p99` (el tiempo que no supera el 50, 95 o 99 % de las llamadas), `errors`
(como mucho, `1%`) y `perSecond` (las llamadas por segundo, como mínimo). Sin límites no hay **Pasó** ni **Falló**: solo los
tiempos.

## Ejecutarlo {#run}

**Ejecutar** lo empieza y **Parar** lo termina: lo que se midió hasta ahí queda como un reporte. Antes, dice cuántas llamadas
a la vez va a haber.

- **Las llamadas las hace el servidor del IDE**, no el navegador, que solo envía unas pocas a la vez. Los tiempos son los
  que hay entre ese servidor y el `management` del gateway, cuyos límites (`rateLimit`, sesiones) también cuentan.
- Hace como mucho 500 llamadas a la vez: `DATA_GATEWAY_IDE_PERF_MAX_CONCURRENCY` ([Despliegue](Deploying.md#its-targets)).
- **Un test que escribe pregunta antes**, con los nombres de lo que escribe, o puede hacerlo. Al final no se deshace nada:
  usa un stage con datos de prueba.

![El diagrama mientras se ejecuta](images/ide-performance-diagram.png)

## Los reportes {#reports}

Cada ejecución deja un reporte: las llamadas, los errores, las llamadas por segundo, la media y los percentiles del test y de
cada paso (de cada nivel, en una rampa), cómo fueron a lo largo del tiempo, y los errores por su mensaje. De una rampa, dice
cuántas llamadas a la vez aguantó.

**Comparar con** pone otra ejecución al lado, con la diferencia de cada número. Si el test cambió entre las dos, lo avisa.

## Dónde se guardan {#kept}

Los tests y sus reportes (los últimos 50 de cada test) se guardan en **el navegador**, o en la aplicación de escritorio: nadie
más los ve, y se pierden si se borran los datos del sitio. **Exportar**, en la barra, da el YAML del test o el JSON de un
reporte.
