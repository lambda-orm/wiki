# Productos conocidos {#known-schemas}

λORM viene con los esquemas de **411 productos conocidos**, en 73 categorías: identidad (Keycloak), observabilidad
(Grafana), ERP (Odoo), e-learning (Moodle), comercio electrónico, facturación, DevOps, IA… Con uno de ellos consultas
los datos de un producto que ya tienes instalado, los relacionas con tus propias entidades y les das vistas y roles, sin
modelar sus tablas.

Cada uno tiene, por versión, sus entidades con sus relaciones, el mapping de cada base de datos sobre la que funciona, y
un proyecto de consultas de ejemplo, todas de lectura.

## Cómo se lee un producto {#kinds}

El mismo producto puede estar hasta tres veces, con distintas entidades y consultas:

| Su nombre | Se lee | Cuántos |
| --- | --- | --- |
| `keycloak` | desde su **base de datos** (PostgreSQL, MySQL, SQLite, MongoDB…: las que soporta el producto) | 212 |
| `keycloak_api` | por su **API REST**: una [fuente `Http`](HttpSource.md) | 181 |
| `gitea_mcp` | por las tools de su **servidor MCP**: una [fuente `Mcp`](McpSource.md) | 18 |

Los que tienen un servidor MCP: `aws_knowledge`, `clickhouse`, `directus`, `gitea`, `grafana`, `kubernetes`,
`microsoft_learn`, `mlflow`, `mongodb`, `n8n`, `netbox`, `sonarqube`, `superset`, `tempo`, `temporal`, `twenty`, `umami`
y `victoriametrics`.

Un producto puede tener varias versiones (`keycloak` tiene 14): contándolas, hay 431 esquemas. Algunos no son de un
producto sino un modelo genérico de un negocio (control de acceso, una clínica, una flota), para partir de él.

La lista completa, con lo que tiene cada uno, está en el asistente del IDE (abajo), por categoría y con un buscador, y
en la respuesta de `GET /admin/known-schemas` de la administración.

## Fuentes públicas {#public}

22 de ellos no son de un producto que se instala, sino de un servicio público con sus propios datos: 8 bases de datos
(Ensembl, Rfam, RNAcentral, FlyBase, el UCSC Genome Browser…), 12 APIs (World Bank, USGS, GBIF, UniProt, openFDA,
ClinicalTrials.gov…) y 2 servidores MCP (Microsoft Learn y AWS Knowledge). Su esquema trae la conexión que publica quien
los mantiene: no hay que completar nada, y sus consultas de ejemplo funcionan tal como están. No tienen datos de
ejemplo, porque tienen los suyos.

Son servidores compartidos que solo se leen: acota cada consulta, mantén pocas conexiones y lee las condiciones de cada
uno.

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
