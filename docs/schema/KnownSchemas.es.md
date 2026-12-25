# Productos conocidos {#known-schemas}

λORM viene con los esquemas de **389 productos conocidos**, en 73 categorías: identidad (Keycloak), observabilidad
(Grafana), ERP (Odoo), e-learning (Moodle), comercio electrónico, facturación, DevOps, IA… Con uno de ellos consultas
los datos de un producto que ya tienes instalado, los relacionas con tus propias entidades y les das vistas y roles, sin
modelar sus tablas.

Cada uno tiene, por versión, sus entidades con sus relaciones, el mapping de cada base de datos sobre la que funciona, y
un proyecto de consultas de ejemplo, todas de lectura.

## Cómo se lee un producto {#kinds}

El mismo producto puede estar hasta tres veces, con distintas entidades y consultas:

| Su nombre | Se lee | Cuántos |
| --- | --- | --- |
| `keycloak` | desde su **base de datos** (PostgreSQL, MySQL, SQLite, MongoDB…: las que soporta el producto) | 204 |
| `keycloak_api` | por su **API REST**: una [fuente `Http`](HttpSource.md) | 169 |
| `gitea_mcp` | por las tools de su **servidor MCP**: una [fuente `Mcp`](McpSource.md) | 16 |

Los que tienen un servidor MCP: `clickhouse`, `directus`, `gitea`, `grafana`, `kubernetes`, `mlflow`, `mongodb`, `n8n`,
`netbox`, `sonarqube`, `superset`, `tempo`, `temporal`, `twenty`, `umami` y `victoriametrics`.

Un producto puede tener varias versiones (`keycloak` tiene 14): contándolas, hay 409 esquemas. Algunos no son de un
producto sino un modelo genérico de un negocio (control de acceso, una clínica, una flota), para partir de él.

La lista completa, con lo que tiene cada uno, está en el asistente del IDE (abajo), por categoría y con un buscador, y
en la respuesta de `GET /admin/known-schemas` de la administración.

## Probarlo con datos de ejemplo {#mock}

Todos tienen **datos de ejemplo** ficticios (un *mock*), para probar sus entidades y sus consultas sin el producto: el
[asistente de un source nuevo](../ide/SourceWizard.md#known-mock) crea una SQLite con ellos, en lugar de la base de datos.

## Agregar uno a un esquema {#adding}

**Desde el IDE:** el **+** → **source** → **Conocido**. El asistente pide la versión, las entidades y propiedades, las
consultas y la conexión, paso a paso: [Source nuevo](../ide/SourceWizard.md#known).

![El catálogo en el IDE](../ide/images/ide-source-wizard-catalog.png)

**Desde la API** de administración, los mismos pasos ([Administración](../data-gateway/Admin.md#schema-wizard)):

```sh
curl http://data-gateway:9090/admin/known-schemas -H "X-Data-Gateway-Session: $TOKEN"
curl "http://data-gateway:9090/admin/known-schemas/keycloak?version=26.4.6" -H "X-Data-Gateway-Session: $TOKEN"
```

Un ejemplo completo, con una vista enmascarada y un rol que solo lee: [Un agente sobre Keycloak](../ai/Keycloak.md).

## Antes de conectarlo {#care}

- **Elige la versión que tienes instalada.** Las tablas de un producto cambian entre versiones; cuando la tuya no está,
  toma la más cercana y usa **Comparar** en su [source](../ide/Sources.md#compare).
- **Su estructura es del producto.** No ejecutes `push`, `drop` ni `migrate` sobre su base de datos: cambiarían sus
  tablas.
- **Usa un usuario de su base de datos que solo lea.** Las consultas de ejemplo solo leen, pero las entidades las puede
  escribir quien tenga un rol que escribe.
- **Acótalo con vistas y roles.** Un esquema tiene todas las tablas del producto, también las que guardan contraseñas,
  sesiones y tokens: déjalas fuera al agregarlo, o fuera de las [vistas](Views.md).
- **Escribe por su API**, no en sus tablas, cuando tengas que cambiar algo: el producto tiene reglas que su base de
  datos no conoce.
