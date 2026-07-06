# Análisis arquitectónico de RateIA

## 1. Introducción

RateIA es una plataforma para buscar, recomendar y calificar aplicaciones o servicios digitales. El usuario puede explorar un catálogo, describir un problema para recibir recomendaciones y publicar reseñas; el administrador puede registrar nuevas herramientas y consultar información general del sistema.

La solución adopta una arquitectura distribuida compuesta por un API Gateway, microservicios especializados, una función de recomendación con enfoque Lambda, un worker asíncrono, RabbitMQ como intermediario de mensajes, Redis como caché y PostgreSQL como base de datos relacional. Los clientes web se implementan con React y consumen exclusivamente la API centralizada. Esta combinación permite demostrar patrones relevantes de diseño de software sin ocultar las limitaciones propias de un entorno académico local.

## 2. Caché

### Implementación actual

Redis se utiliza como caché dentro de `api-gateway`. Actualmente se almacenan las respuestas de las siguientes operaciones frecuentes:

- `GET /api/services`, que devuelve el catálogo de aplicaciones y servicios.
- `GET /api/rankings/top`, que devuelve el ranking general.

El tiempo de vida o TTL de cada entrada es de **60 segundos**. La estrategia implementada corresponde al patrón **Cache-Aside**:

1. El Gateway consulta la clave en Redis.
2. Si la entrada existe, registra `CACHE HIT` y responde con el dato almacenado.
3. Si no existe, registra `CACHE MISS` y consulta el microservicio correspondiente.
4. El resultado obtenido se guarda en Redis con su TTL antes de responder.

Cuando se crea un servicio mediante `POST /api/services` o una reseña mediante `POST /api/reviews`, el Gateway invalida las claves del catálogo y del ranking. La invalidación reduce el riesgo de presentar información desactualizada después de una escritura.

El cliente de Redis está diseñado para tolerar fallos: si Redis no está disponible, el Gateway continúa consultando directamente a `catalog-service` o `review-service`. Por tanto, la caché optimiza el sistema, pero no constituye una dependencia obligatoria para responder.

### Beneficio arquitectónico

La caché disminuye la latencia de consultas repetidas y reduce el número de solicitudes enviadas a los microservicios y a PostgreSQL. Resulta especialmente útil para el catálogo y el ranking, porque son datos consultados con mayor frecuencia que la tasa con la que cambian.

## 3. Balanceo

### Estado actual

La ejecución local no implementa balanceo de carga real. Cada servicio se ejecuta como una única instancia en un puerto determinado y el API Gateway utiliza direcciones directas configuradas mediante variables de entorno.

### Propuesta para producción

La arquitectura permite incorporar un balanceador delante del API Gateway y, cuando sea necesario, delante de grupos de microservicios. Podrían utilizarse Nginx, Traefik o un balanceador administrado de un proveedor cloud. Este componente distribuiría tráfico entre varias instancias equivalentes de `api-gateway`, `catalog-service` o `review-service`.

Para aplicar esta mejora, las instancias deberían mantenerse sin estado local relevante y compartir dependencias externas como PostgreSQL, Redis y RabbitMQ. El beneficio sería una mayor disponibilidad y la posibilidad de escalar horizontalmente según la demanda. Esta capacidad es una **propuesta futura**, no una característica de la versión local actual.

## 4. Indexación

PostgreSQL utiliza índices para evitar recorridos completos de tablas en búsquedas frecuentes. En RateIA, los campos asociados a identificación de usuarios, filtros de catálogo y consultas de reseñas son candidatos naturales para indexación.

Se proponen los siguientes índices:

```sql
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_app_services_name ON app_services(name);
CREATE INDEX idx_app_services_category ON app_services(category);
CREATE INDEX idx_reviews_service_id ON reviews(service_id);
CREATE INDEX idx_reviews_rating ON reviews(rating);
CREATE INDEX idx_reviews_created_at ON reviews(created_at);
```

El índice sobre `reviews.service_id` es especialmente relevante. `review-service` consulta las reseñas de una aplicación por ese campo y `ranking-worker` filtra las reseñas del servicio para calcular el promedio y la cantidad total. A medida que la tabla crezca, este índice puede reducir sustancialmente el costo de dichas operaciones.

Los índices sobre `name` y `category` facilitarían futuras búsquedas o filtros del catálogo. Los índices sobre `rating` y `created_at` beneficiarían análisis por calificación o período si se incorporan esas consultas. Debe considerarse que cada índice ocupa espacio y agrega trabajo a las escrituras, por lo que en producción su adopción debería basarse en planes de ejecución y métricas reales. Estos comandos son una **propuesta de optimización** y no se presentan como índices ya creados por esta fase.

## 5. Redundancia

### Estado actual

En el entorno local, PostgreSQL, Redis y RabbitMQ se ejecutan en contenedores Docker. PostgreSQL utiliza un volumen persistente configurado en Docker Compose. La configuración actual no establece réplicas ni múltiples instancias de servicios, y tampoco configura volúmenes persistentes para Redis o RabbitMQ.

### Propuesta para producción

Una instalación productiva debería considerar:

- copias de seguridad automáticas y verificadas de PostgreSQL;
- réplicas de base de datos y procedimientos documentados de conmutación;
- varias instancias de los servicios críticos;
- persistencia de RabbitMQ y, según el nivel de criticidad, un clúster del broker;
- políticas de retención y restauración;
- pruebas periódicas de recuperación ante fallos.

La redundancia evita que un único fallo destruya información o detenga completamente el servicio. Su propósito no es reemplazar los respaldos, sino combinar continuidad operativa con capacidad de recuperación.

## 6. Disponibilidad

La separación por servicios favorece la **disponibilidad parcial**: una falla localizada no necesariamente inutiliza todas las capacidades de RateIA.

- Si `ranking-worker` se detiene, `review-service` puede continuar guardando reseñas. RabbitMQ conserva los mensajes durables mientras el broker siga disponible, y el worker puede procesarlos cuando se recupere.
- Si Redis falla, el API Gateway omite la caché y llama directamente a los microservicios.
- Si `recommendation-lambda` falla, el catálogo, las reseñas y el ranking pueden continuar funcionando.
- Si el servicio de catálogo falla, las recomendaciones y otras capacidades independientes pueden seguir disponibles, aunque la experiencia del frontend resulte parcial.

Esta separación limita el alcance de algunos fallos, pero la versión local aún contiene puntos únicos de falla: existe una sola instancia del Gateway, de cada microservicio, de PostgreSQL y de RabbitMQ. La alta disponibilidad completa requeriría las medidas de balanceo y redundancia propuestas para producción.

## 7. Concurrencia

Varios usuarios pueden consultar el catálogo, solicitar recomendaciones y enviar reseñas al mismo tiempo. Node.js atiende las operaciones de red de forma no bloqueante, mientras PostgreSQL proporciona control transaccional y aislamiento para inserciones y consultas concurrentes.

Al crear una reseña, `review-service` la persiste y publica el evento `review.created` en la cola `review_created`. `ranking-worker` consume el evento de forma asíncrona, consulta las reseñas del servicio y actualiza `average_rating` y `total_reviews`. Así, el cliente no necesita esperar a que el cálculo del ranking forme parte de la respuesta principal de creación.

El diseño introduce consistencia eventual: durante un intervalo breve, la reseña puede existir y el agregado del catálogo todavía no haberse actualizado. Esta decisión es adecuada para un ranking, donde una demora pequeña es aceptable. Si se agregaran múltiples consumidores, sería necesario evaluar el orden por servicio, la idempotencia y posibles actualizaciones concurrentes del mismo ranking.

## 8. Latencia

La arquitectura contiene varias decisiones orientadas a controlar la latencia:

- Redis evita repetir consultas para catálogo y ranking durante 60 segundos.
- RabbitMQ desplaza el cálculo del ranking fuera del flujo síncrono de creación de reseñas.
- El API Gateway ofrece al cliente una única dirección y evita que el frontend coordine directamente varios servicios.
- `recommendation-lambda` procesa las recomendaciones como una capacidad independiente y no necesita consultar la base de datos en su implementación actual.

El Gateway también agrega un salto de red adicional respecto a una conexión directa, pero compensa este costo con centralización, caché y simplificación de clientes. En producción podrían incorporarse una CDN para los recursos estáticos de los frontends, una política de caché basada en métricas, conexiones persistentes y escalamiento horizontal. Estas medidas son propuestas y deberían evaluarse mediante pruebas de carga.

## 9. Costo y proyección

La versión local tiene un costo económico bajo porque utiliza herramientas de código abierto y ejecución en una sola computadora:

- PostgreSQL;
- Redis;
- RabbitMQ;
- Node.js;
- React;
- Serverless Framework con Serverless Offline.

En producción, el costo dependería del alojamiento de los frontends, las instancias de cómputo, la base de datos administrada, Redis administrado, el servicio de colas, las funciones serverless, el almacenamiento, la observabilidad y el volumen de tráfico.

Una proyección razonable es:

1. **Etapa inicial:** un VPS o planes gratuitos/de bajo costo, conservando una topología sencilla.
2. **Etapa media:** frontends en una plataforma cloud, PostgreSQL administrado, respaldos automáticos y observabilidad básica.
3. **Etapa avanzada:** balanceadores, múltiples instancias, réplicas, mensajería redundante, caché administrada y monitoreo con alertas.

La adopción de servicios administrados eleva el costo directo, pero reduce tareas operativas y riesgos de mantenimiento. La decisión debe relacionarse con el tráfico, los objetivos de disponibilidad y el presupuesto.

## 10. Performance y escalabilidad

La división por responsabilidades permite escalar de forma selectiva:

- `api-gateway` puede replicarse horizontalmente para atender más conexiones.
- `catalog-service` puede escalar cuando predominen las consultas al catálogo.
- `review-service` puede aumentar instancias cuando crezca la creación o consulta de reseñas.
- `ranking-worker` puede incorporar consumidores adicionales de RabbitMQ para aumentar capacidad de procesamiento, considerando coordinación e idempotencia.
- `recommendation-lambda` puede escalar independientemente del resto del backend.
- Redis mejora el rendimiento de lecturas repetidas y descarga trabajo de los servicios.
- PostgreSQL puede optimizarse mediante índices, análisis de consultas, ajuste de conexiones y, en una fase futura, réplicas de lectura.

Actualmente el sistema no ejecuta estos componentes en clúster ni contiene autoescalamiento. Su aporte arquitectónico consiste en permitir que esas mejoras se incorporen por componente, sin escalar necesariamente toda la plataforma como una sola unidad.

## 11. Mantenibilidad y gestión de logs

La mantenibilidad se favorece mediante responsabilidades explícitas:

- `catalog-service`: administra aplicaciones y servicios.
- `review-service`: administra reseñas y publica sus eventos.
- `ranking-worker`: realiza el procesamiento asíncrono del ranking.
- `api-gateway`: proporciona la entrada REST centralizada, Swagger y caché.
- `recommendation-lambda`: valida el problema y genera recomendaciones.

Dentro de los servicios HTTP se separan rutas, controladores y conexiones de infraestructura. Esta organización facilita localizar cambios y reduce el acoplamiento entre transporte y acceso a datos.

La implementación actual utiliza logs en consola. El API Gateway emplea Morgan para registrar solicitudes HTTP y añade mensajes `CACHE HIT` y `CACHE MISS`. Los servicios y el worker informan errores y operaciones relevantes. Además, `ranking-worker` inserta en la tabla `system_logs` un registro después de actualizar un ranking.

Para producción se podría centralizar la observabilidad con Grafana Loki, ELK Stack o un servicio de Cloud Logging. Prometheus y Grafana podrían complementar los logs con métricas. Esta integración todavía no está implementada.

## 12. Monitoreo

Actualmente, `api-gateway`, `catalog-service` y `review-service` exponen endpoints `/health`. Swagger UI permite ejecutar y validar las rutas principales. RabbitMQ Management permite observar conexiones, colas y mensajes, mientras Docker facilita consultar la salida de los contenedores mediante `docker logs`. `ranking-worker` y `recommendation-lambda` se supervisan principalmente mediante sus logs y pruebas funcionales; no todos los procesos exponen hoy un endpoint de salud propio.

En producción se recomienda recopilar y visualizar, como mínimo:

- latencia por endpoint y percentiles de respuesta;
- tasa de solicitudes y errores;
- consumo de CPU y memoria;
- conexiones y tasa de aciertos de Redis;
- cantidad y antigüedad de mensajes en RabbitMQ;
- disponibilidad, conexiones y consultas lentas de PostgreSQL;
- estado del worker y tiempo de procesamiento;
- alertas automáticas asociadas a umbrales y objetivos de servicio.

Un monitoreo útil debe combinar métricas, logs y alertas. Disponer únicamente de logs sin reglas de notificación obligaría a detectar fallos de forma manual.

## 13. Seguridad básica

RateIA aplica algunas medidas básicas acordes con su estado actual:

- configuración de direcciones y credenciales mediante variables de entorno;
- separación entre interfaces, Gateway y servicios de backend;
- API Gateway como punto central de acceso para los frontends;
- validaciones básicas de campos en los endpoints;
- consultas SQL parametrizadas en los servicios revisados.

Las credenciales de producción no deberían almacenarse en GitHub. Tampoco deben versionarse `node_modules`, archivos de entorno con secretos reales ni artefactos innecesarios. Para una versión futura se recomienda incorporar autenticación JWT, autorización basada en roles, HTTPS, rate limiting, políticas CORS específicas, gestión segura de secretos y validación centralizada de esquemas.

Actualmente no existe login ni control de roles, por lo que el frontend administrativo no constituye por sí mismo una barrera de seguridad. Las medidas mencionadas son requisitos futuros antes de una exposición pública.

## 14. Conclusión

RateIA presenta una solución modular y mantenible para su alcance académico. El API Gateway simplifica el acceso; los microservicios separan catálogo y reseñas; la Lambda encapsula las recomendaciones; RabbitMQ y el worker desacoplan la actualización de rankings; Redis mejora las lecturas frecuentes; y PostgreSQL proporciona persistencia transaccional.

La arquitectura evidencia los patrones **API Gateway**, **microservicios**, **Serverless/Lambda**, **arquitectura orientada a eventos**, **Worker**, **Cache-Aside** y **separación por capas**. En su versión actual, estos patrones funcionan en un entorno local de instancia única. Las propuestas de balanceo, redundancia, índices adicionales, seguridad avanzada y observabilidad permiten proyectar el sistema hacia producción sin afirmar que dichas capacidades ya estén implementadas.

En consecuencia, RateIA constituye una base defendible para explicar cómo las decisiones arquitectónicas influyen en latencia, disponibilidad, concurrencia, costo, escalabilidad y mantenibilidad, a la vez que reconoce de manera explícita sus límites actuales.
