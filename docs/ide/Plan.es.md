# Plan

Lo que λORM hace con una consulta, sin ejecutarla: la sentencia que manda a cada fuente, cómo lee cada campo de su
columna, los filtros que agregan el mapping y la view y lo que corre en memoria. Es una pestaña de una
[consulta](Queries.md), junto a **ejecutar**.

**plan** es una pestaña de la consulta, entre **ejecutar** e **historial** (solo en modo consulta). Al abrirla, pide al
gateway el plan de la consulta tal como está, con sus opciones; lo pide otra vez cuando cambian la consulta o sus
opciones, medio segundo después de dejar de escribir (no en cada tecla). No envía datos ni ejecuta nada. Necesita
`read`.

Tiene dos subpestañas (el navegador recuerda la elegida):

- **Diagrama**: lo que λORM hace con la consulta, en swimlanes, de izquierda a derecha:

    | Lane | Qué tiene |
    | --- | --- |
    | **domain** | una tabla por sentencia (la raíz y cada include, unido a su padre por su relación), como el [asistente](QueryWizard.md) dibuja una consulta: las propiedades de su map como filas, con sus expresiones y lo que se les hace más allá de la consulta (`readExp`, una máscara de la view, `writeExp`, `default`); debajo su filtro (y los filtros que agrega la view, con su origen), sort y page |
    | **mapping** | la tabla de su mapping, cada propiedad unida por una línea a su columna; los filtros que agrega el mapping, con su origen |
    | **dialect** | la sentencia que se ejecuta: el SQL cortado en sus cláusulas, o el pipeline de MongoDB como JSON |
    | **source** | la source donde se ejecuta |
    | **in memory** | lo que λORM hace en memoria después de las sentencias |

    Una tabla, una fila o una sección elegida muestra su detalle a la derecha; una propiedad y su columna se iluminan
    juntas. La rueda hace zoom, arrastrar lo mueve, y **alejar**, **acercar** y **ajustar** están en su barra.

- **YAML**: lo mismo, como YAML, con **copiar** y **descargar**.

Los mappings, las expresiones de cada campo y los filtros y máscaras de la view son la metadata completa de la
consulta: necesitan `metadata.read` (data-gateway ≥ 9.11). Sin él, o con un gateway anterior, el plan muestra solo sus
sentencias y sources, y una línea arriba dice por qué (`"reader" no tiene metadata.read: se muestra solo el plan…`).
Una consulta con un error lo muestra como el [resultado](Queries.md#the-result), con **use …** cuando el gateway sugiere un
nombre.

![La pestaña Plan: su diagrama, con una sentencia elegida](images/ide-query-plan.png)

## Lo que pide al gateway {#gateway}

| Qué | Petición | Necesita |
| --- | --- | --- |
| las sentencias y sus fuentes | [`POST /plan`](../data-gateway/Rest.md#plan): `{ entity, dialect, source, sentence, children?, inMemory? }` | `read` |
| los mappings, los campos y los filtros | [`POST /metadata`](../data-gateway/Rest.md#metadata) | `metadata.read` (data-gateway ≥ 9.11) |

El YAML de la subpestaña es lo que responden. El mismo plan es `dgw plan`, `orm_plan` por MCP y `query.plan` por
WebSocket ([las operaciones](../data-gateway/Rest.md#summary)).
