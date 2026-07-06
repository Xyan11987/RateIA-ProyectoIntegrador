# Integración continua y proyección de despliegue de RateIA

## 1. CI/CD en el contexto de RateIA

CI/CD reúne prácticas para integrar, validar y entregar cambios de software de forma repetible. **Integración continua (CI)** significa comprobar automáticamente los cambios incorporados al repositorio. **Entrega o despliegue continuo (CD)** extiende el proceso hacia la preparación o publicación del sistema en un entorno determinado.

RateIA implementa actualmente una primera etapa de **CI básica** mediante GitHub Actions. Su finalidad es verificar que los siete proyectos Node.js principales puedan instalar sus dependencias y que aquellos con un proceso de compilación puedan construir sus artefactos. Esta fase no implementa despliegue ni entrega continua real.

## 2. Workflow `ci.yml`

El archivo `.github/workflows/ci.yml` define el workflow **RateIA CI**. Utiliza una estrategia de matriz para ejecutar una validación independiente por cada aplicación. La matriz evita repetir la misma definición y permite identificar con claridad qué proyecto falla.

Cada ejecución realiza los siguientes pasos:

1. Descarga el contenido del repositorio con `actions/checkout`.
2. Configura Node.js 20 mediante `actions/setup-node`.
3. Habilita la caché de npm asociada al `package-lock.json` del proyecto.
4. Ejecuta `npm ci` cuando existe `package-lock.json`; de lo contrario, utiliza `npm install`.
5. Ejecuta `npm run build --if-present`.

La opción `--if-present` permite que los servicios backend sin script `build` terminen correctamente. Los frontends sí contienen dicho script y son compilados por Vite. La matriz establece `fail-fast: false`, por lo que un fallo no cancela inmediatamente las demás validaciones y se obtiene un resultado para cada proyecto.

## 3. Eventos que ejecutan la integración continua

El workflow se activa ante:

- un `push` a la rama `main`;
- un `push` a la rama `develop`;
- un `pull_request` cuyo destino sea `main`;
- un `pull_request` cuyo destino sea `develop`.

Los cambios en otras ramas no ejecutan el workflow por un `push` directo, salvo que esas ramas abran o actualicen un pull request hacia `main` o `develop`.

## 4. Proyectos revisados

La matriz valida:

- `api-gateway`;
- `catalog-service`;
- `review-service`;
- `ranking-worker`;
- `recommendation-lambda`;
- `frontend-user`;
- `frontend-admin`.

Cada elemento se ejecuta como un trabajo independiente sobre `ubuntu-latest`. El workflow no necesita que los servicios estén iniciados simultáneamente porque solo instala y compila.

## 5. Validaciones realizadas

La implementación actual comprueba:

- que cada carpeta disponga de un proyecto npm válido;
- que el archivo de bloqueo sea compatible con `package.json` cuando se utiliza `npm ci`;
- que las dependencias puedan resolverse e instalarse;
- que los scripts de compilación existentes finalicen correctamente;
- que los frontends React puedan ser procesados por Vite.

No se ejecuta `npm run dev`, no se abren puertos y no se levantan servidores. Tampoco se invoca un script de pruebas inexistente. Esto mantiene el pipeline alineado con las capacidades actuales del repositorio.

## 6. Alcance y limitaciones actuales

Esta versión básica:

- **no despliega** RateIA en producción;
- **no construye imágenes Docker**;
- **no publica artefactos o imágenes**;
- **no inicia PostgreSQL, Redis ni RabbitMQ**;
- **no ejecuta pruebas automatizadas avanzadas**, porque los proyectos todavía no disponen de una suite común;
- **no realiza pruebas de integración** entre microservicios;
- **no analiza cobertura, vulnerabilidades o calidad estática** mediante herramientas especializadas.

Por tanto, un resultado exitoso indica que las dependencias se instalan y los builds disponibles funcionan. No garantiza por sí solo el funcionamiento completo de RateIA en ejecución.

## 7. Propuesta futura de despliegue

Una evolución hacia CI/CD completo podría incorporar etapas claramente separadas:

1. Ejecutar pruebas unitarias, de integración y análisis estático.
2. Construir imágenes Docker versionadas para los servicios backend.
3. Publicar las imágenes en Docker Hub o GitHub Container Registry.
4. Desplegar el backend en un VPS, una plataforma de contenedores o un proveedor cloud.
5. Desplegar `frontend-user` y `frontend-admin` en Vercel o Netlify.
6. Utilizar PostgreSQL, Redis y mensajería como servicios administrados.
7. Proteger credenciales mediante GitHub Environments y GitHub Secrets.
8. Incorporar aprobación manual, estrategia de reversión y verificación posterior al despliegue.

Estas actividades constituyen una **propuesta futura**. El workflow actual no contiene credenciales ni acciones de despliegue.

## 8. Buenas prácticas de ramas

Se recomienda el siguiente esquema:

- `main`: versión estable y defendible del proyecto;
- `develop`: integración de funcionalidades antes de promoverlas a estable;
- `feature/*`: desarrollo aislado de funcionalidades, por ejemplo `feature/cache-redis`.

Los cambios deberían ingresar a `develop` o `main` mediante pull requests revisados. Cuando el repositorio lo permita, se pueden configurar reglas de protección para exigir que **RateIA CI** finalice correctamente antes de fusionar.

## 9. Buenas prácticas de commits

Una convención sencilla mejora la trazabilidad:

- `feat:` nueva funcionalidad;
- `fix:` corrección de un defecto;
- `docs:` cambios de documentación;
- `refactor:` reorganización interna sin cambiar el comportamiento esperado;
- `chore:` mantenimiento, dependencias o configuración.

Ejemplos:

```text
feat: agregar cache de rankings con Redis
fix: evitar conflicto entre puertos de Serverless Offline
docs: documentar arquitectura C4
refactor: separar cliente Redis del controlador
chore: agregar workflow de integración continua
```

Los mensajes deben ser breves, específicos y redactados de forma consistente.

## 10. Relación con la mantenibilidad

La integración continua ayuda a detectar errores de instalación antes de mezclar cambios, evita aceptar modificaciones que desincronicen `package.json` y `package-lock.json`, y comprueba que los frontends continúen compilando.

Además, cada ejecución queda vinculada al commit o pull request que la originó. Esto mejora la trazabilidad: es posible identificar cuándo comenzó un fallo, qué proyecto fue afectado y qué cambio lo introdujo. A medida que RateIA incorpore pruebas automatizadas, estas podrán añadirse al mismo workflow sin modificar el propósito de los servicios.

## Conclusión

El workflow **RateIA CI** constituye una base de integración continua adecuada para el estado actual del proyecto. Automatiza validaciones reproducibles sin depender de Docker ni de servicios activos y diferencia explícitamente la comprobación actual de una futura estrategia de despliegue. Su principal valor consiste en proporcionar retroalimentación temprana y uniforme para los cambios enviados a las ramas principales de desarrollo.
