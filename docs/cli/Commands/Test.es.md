# Test {#test}

Ejecuta los tests de las funciones de los proyectos y guarda sus resultados: una función está bloqueada hasta que pasan
sus tests. Ver [Aplicación: tests](../../schema/SchemaDefinition-Application.md#tests).

## Opciones {#options}

| Opción | Corta | Descripción |
| :-- | :-- | :-- |
| workspace | `-w` | Ruta del proyecto (por defecto: el directorio actual). |
| stage | `-s` | El stage cuyas fuentes (una de cada dialecto) prueban las funciones de dialecto. |
| functions | `-f` | Funciones (`Crm.fullName`) o proyectos (`Crm`), separados por comas; todas cuando no se indica. |
| output | `-o` | `json`: el resultado de cada test. |
| envfile | `-e` | Lee un archivo de variables de entorno. |

El código de salida es 1 cuando falla un test.

## Ejemplo {#example}

```sh
lambdaorm test -s default
```

```text
passed  Crm.shout  3xpr
FAILED  Crm.wrong  3xpr
        two: expected 3, got 2
passed  Crm.shout  SQLjs
2 passed, 1 failed
```
