# Build {#build}

Genera el código fuente del dominio para el lenguaje de desarrollo: el modelo (`model.ts`, con las entidades y
enumeraciones) y un repositorio por entidad (`repository<Entity>.ts`). Ver [Repositorios](../../usage/Repository.md).

Un archivo de repositorio solo se genera si todavía no existe, de modo que se conserva el código propio que se le haya
añadido; el modelo se regenera cada vez.

## Opciones {#options}

| Opción | Corta | Descripción |
| :-- | :-- | :-- |
| workspace | `-w` | Ruta del proyecto. |
| language | `-l` | Lenguaje de desarrollo: `node` (el valor por defecto y el único, usa `@lambdaorm/lib`). `client-node` se eliminó en @lambdaorm/cli 3.0.0. |
| model | `-m` | Genera el modelo. |
| repositories | `-r` | Genera los repositorios. |
| all | `-a` | Genera el modelo y los repositorios (es el valor por defecto cuando no se indica ninguna de `-m`, `-r`, `-a`). |
| src-path | | Ruta relativa del código fuente en el workspace (`--src-path`). |
| data-path | | Ruta relativa de la carpeta de datos en el workspace (`--data-path`). |
| domain-path | | Ruta relativa del dominio dentro de la ruta del código fuente (`--domain-path`). |
| view | | Genera el modelo y los repositorios de una [vista](../../schema/Views.md) o de un [rol](../../schema/Roles.md) (`--view crm.customer`): solo sus entidades y propiedades; sus repositorios la usan y tienen los métodos que el rol permite. |
| all-roles | | Con `--view` de una vista con roles: el modelo y los repositorios de cada rol, cada uno en su carpeta (`domain/<rol>/`). |

Con [consultas](../../schema/SchemaDefinition-Application.md#queries) o
[scripts](../../schema/SchemaDefinition-Application.md#scripts) en los proyectos del esquema, el modelo también escribe
`queries.ts`: una clase por namespace de sus signatures (`CrmQueries`, `Queries` para las globales), el tipo del
resultado de cada consulta y un método tipado que la ejecuta; un script tiene un método con sus parámetros y el tipo de
su resultado ([Consultas tipadas](../../usage/TypedQueries.md)). Antes de @lambdaorm/cli 5.0.0 la clase era por
proyecto.

También prepara el proyecto: crea `package.json` y `tsconfig.json` si no existen, e instala `typescript`, la librería
(`@lambdaorm/lib`) y el driver del dialecto de cada fuente (`mysql2`, `pg`, `tedious`, …) cuando faltan. La ruta del
código fuente es por defecto `src` y la del dominio `domain` (o las de `infrastructure.paths` del esquema si están
definidas).

Desde @lambdaorm/cli 3.0.0, `build` solo genera código para la librería: `-l client-node` (el código para
`@lambdaorm/client`, que se eliminó) ya no existe. Una aplicación que consulta un Data Gateway usa su
[cliente de Node](../../data-gateway/ClientNode.md).

## Ejemplos {#examples}

```sh
lambdaorm build -w lab/countries
```

El modelo y los repositorios de un rol, y de cada rol de una vista (`src/domain/<rol>/`):

```sh
lambdaorm build -w lab/crm --view crm.customer
lambdaorm build -w lab/crm --view crm --all-roles
```
