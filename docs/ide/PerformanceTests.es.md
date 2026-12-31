# Tests de performance

Un test de performance ejecuta consultas y scripts que ya existen, muchos a la vez, y dice cuánto tardan, cuántos pasan
por segundo y si cumplen los límites que pones. Úsalo para saber cuánto aguanta un esquema antes de llevarlo a producción,
o si un cambio lo hizo más lento.

El **+** de la [barra](index.md#the-bar) → **Nuevo test de performance**, o el **+** de una carpeta del
[workbench](Projects.md), pide su nombre, su descripción y su carpeta.

## Sus pasos {#steps}

**Árbol** y **Config** son el mismo test, como formulario y como YAML: lo que cambia en uno cambia en el otro.

![El árbol de un test](images/ide-performance-tree.png)

- **Llamada:** una consulta o un script de un [proyecto](Application.md), o uno guardado en el workbench (`saved: Reports/Sales`), con sus datos. Una
  lista de datos se usa por turno, uno en cada llamada.
- **Pausa:** `2s`, o un rango (`100ms..500ms`).
- **Serie:** otros pasos, uno tras otro, todos a la vez o por turno (cada vez, el siguiente). Tiene cuántos se ejecutan **a la vez** (`10`, o
  escalones: `1, 5, 10`), y cuántas **veces** o durante cuánto tiempo (**duración**).

Sin stage ni vista, un test usa los que hay por defecto. **Tiempo máximo de una llamada** es el de cada una.

```yaml
limits: { p95: 200ms, errors: 1% }        # también p50, p99 y perSecond (el mínimo)
steps:
- run: customersOf                        # una consulta o un script de un proyecto, por su nombre
  data: { country: Germany }
  times: 20
  warmup: true                            # se ejecuta, pero no se mide
- name: noon
  mode: cycle                             # o sequence (por defecto), parallel
  concurrency: [1, 5, 10]                 # escalones, o un número
  duration: 4s                            # de cada escalón; o times, entre todos
  steps:
  - run: customersOf
    data: [{ country: Germany }, { country: France }]   # se usan por turno
  - mode: parallel
    steps:
    - run: catalog.cheaperThan
      data: { top: 20 }
    - run: customersOf
      data: { country: Spain }
```

![El YAML de un test](images/ide-performance-config.png)

Lo que está mal se dice sobre el editor, con su paso, y **Ejecutar** espera a que esté bien.

## Ejecutarlo {#running}

**Ejecutar** lo inicia. Uno que escribe, o puede escribir, pregunta antes, con los nombres de lo que escribe: al final no se deshace nada.

El **Diagrama** lo muestra en vivo: los pasos que se están ejecutando están en verde, con cuántas llamadas tiene cada uno (▶ 3), su p95 y su cuenta.
Arriba, el tiempo que lleva, las llamadas, cuántas por segundo y los errores. **Parar** lo termina, y lo medido
queda. Al final el diagrama sigue ahí, con **Pasó** o **Falló**.

![Un test, en ejecución](images/ide-performance-live.png)

Una serie con escalones sube uno por uno hasta el que no cumple los límites: *aguantó 10 a la vez*.

## Resultados {#results}

Cada ejecución deja su reporte: los límites, uno por uno, cada paso en cada escalón (llamadas, errores, por segundo, media, p50,
p95, p99) y cómo fue a lo largo del tiempo. **Comparar con** pone otra ejecución al lado, y dice cuando el test no era igual.

![Los resultados](images/ide-performance-results.png)

Los tests y sus últimos 50 reportes se guardan en el workbench del esquema, para todos los que lo usan (gateway ≥ 9.41.0); antes, en el navegador.

## Qué mide {#what-it-measures}

- Las llamadas las hace el servidor del IDE, con tu sesión: los tiempos son los que van de él al `management` del
  gateway, no desde tu navegador. Ejecútalo cerca del gateway.
- Los límites del gateway también cuentan: los del [rol](../data-gateway/Security.md#roles) y los de las sesiones.
- Los scripts necesitan `scripts.enabled` en el gateway.
- `DATA_GATEWAY_IDE_PERF_MAX_CONCURRENCY` (500) es el máximo de llamadas a la vez que hace el servidor del IDE; con `0`, no ejecuta ningún test.
