# Pruebas, versiones y soporte {#support}

Esta página dice qué está probado en el Data Gateway, cómo funcionan sus versiones, dónde pedir ayuda y qué conservas si
el proyecto se detiene. Léela antes de poner el gateway en producción.

## Qué está probado {#tests}

- **El gateway**, en cada cambio de su repositorio público: sus propias pruebas, una suite que ejecuta los mismos casos
  con todos los clientes contra el gateway, y el inicio de sesión con un proveedor de identidad (Keycloak). Los resultados
  están en [GitHub Actions](https://github.com/lambda-orm/data-gateway/actions).
- **Las bases de datos**: qué motores están probados, con qué versión y hasta dónde:
  [Motores](../schema/Engines.md#tested).
- **El rendimiento**, con los resultados que favorecen al gateway y los que no:
  [Rendimiento](../Performance.md#measurements).
- **Lo que falta** también está escrito: [Todavía no disponible](Comparison.md#not-yet).

## Versiones {#versions}

- Cada versión del gateway es un tag de su imagen de Docker. **Fija el tag en un despliegue** (`latest` cambia con cada
  versión).
- El [registro de cambios](CHANGELOG.md) dice qué trae cada versión, y marca como **Breaking** lo que te obliga a cambiar
  algo. Léelo antes de actualizar, y prueba antes la versión nueva fuera de producción.
- Las correcciones salen en versiones nuevas, a menudo varias por semana: las anteriores no las reciben.

## Pedir ayuda o avisar de un problema {#issues}

Abre un [issue](https://github.com/lambda-orm/data-gateway/issues) en el repositorio del Data Gateway, sea del gateway,
de λORM, del IDE, de `dgw` o de un cliente. Mira antes si ya hay uno. Ayuda que diga:

- la versión del gateway, y la del cliente o del IDE;
- la base de datos y su versión;
- la consulta, la parte del esquema que usa y el error completo, **sin contraseñas, claves ni datos de personas**: los
  issues son públicos.

El Data Gateway lo mantiene su autor, sin un tiempo de respuesta garantizado.

## Un problema de seguridad {#security}

**No abras un issue público por una vulnerabilidad**: la contaría a todos antes de que haya un arreglo. Avisa en privado,
como dice la [política de seguridad](https://github.com/lambda-orm/data-gateway/blob/main/SECURITY.md) del repositorio.

## Si el proyecto se detiene {#continuity}

- **Tus datos siguen en tus bases de datos**, en tus propias tablas: el gateway no guarda una copia.
- **Tu modelo es texto**: el esquema, las consultas y la configuración son archivos YAML tuyos.
- **Lo que tienes instalado sigue funcionando**: no necesita una clave de licencia ni un servicio del autor. Guarda una
  copia de la imagen en tu propio registro.
- **El código está disponible**: el del gateway en su [repositorio](https://github.com/lambda-orm/data-gateway), y el de
  λORM en su [crate](https://crates.io/crates/lambdaorm). Puedes cambiarlo y construir tu propia versión, dentro de lo
  que permite su [licencia](../usage/License.md).
