# Diagrama C4 - Nivel 3: Componentes Backend

## Propósito

El nivel de componentes describe las piezas internas más relevantes de cada aplicación backend. RateIA sigue una separación sencilla entre rutas HTTP, controladores, acceso a infraestructura y lógica especializada. Esta organización permite mantener el Gateway como punto de entrada y distribuir las responsabilidades de negocio entre servicios.

## API Gateway

El `api-gateway` centraliza las peticiones REST que llegan desde los dos frontends.

- **Express application:** configura CORS, JSON, registro HTTP, `/health`, `/docs` y el prefijo `/api`.
- **Routes:** relacionan cada ruta pública con su controlador.
- **Controllers:** realizan las llamadas HTTP a los servicios mediante Axios y conservan sus códigos de respuesta.
- **Redis cache client:** administra conexión tolerante a fallos, serialización, TTL de 60 segundos e invalidación de catálogo y ranking.
- **Swagger configuration:** contiene la especificación OpenAPI y los ejemplos mostrados por Swagger UI.

## Catalog Service

`catalog-service` administra las aplicaciones y servicios disponibles.

- **Routes:** define operaciones de listado, consulta por identificador y creación.
- **Controllers:** valida entradas y ejecuta consultas SQL sobre `app_services`.
- **Database connection:** exporta un `pg.Pool` configurado mediante variables de entorno.

## Review Service

`review-service` administra reseñas y publica eventos al completar una creación.

- **Routes:** expone creación de reseñas, consulta por servicio y ranking general.
- **Controllers:** valida la reseña, persiste datos y consulta información agregada.
- **Database connection:** proporciona el `pg.Pool` hacia PostgreSQL.
- **Queue publisher:** abre la conexión con RabbitMQ y publica mensajes persistentes en `review_created`.

## Ranking Worker

`ranking-worker` es un proceso sin API HTTP.

- **Queue consumer:** escucha la cola `review_created`, interpreta el identificador del servicio y confirma el mensaje cuando termina el procesamiento.
- **Ranking updater:** calcula promedio y cantidad desde `reviews`, y actualiza `app_services`.
- **Database connection:** mantiene el acceso a PostgreSQL mediante `pg.Pool`.

## Recommendation Lambda

`recommendation-lambda` implementa la capacidad de recomendación como una función ejecutada localmente con Serverless Offline.

- **Lambda handler:** interpreta el evento HTTP, valida `problem` y construye respuestas JSON con CORS.
- **Recommender logic:** normaliza el texto, compara palabras clave, asigna puntajes y devuelve hasta cinco recomendaciones; utiliza recomendaciones generales cuando no encuentra coincidencias.

## Diagrama de componentes backend

```mermaid
flowchart TB
    clients["Frontends"]

    subgraph gateway["api-gateway"]
        gatewayApp["Express application"]
        gatewayRoutes["Routes"]
        gatewayControllers["Controllers"]
        cacheClient["Redis cache client"]
        swaggerConfig["Swagger configuration"]
        gatewayApp --> gatewayRoutes --> gatewayControllers
        gatewayApp --> swaggerConfig
        gatewayControllers <--> cacheClient
    end

    subgraph catalog["catalog-service"]
        catalogRoutes["Service routes"]
        catalogControllers["Service controllers"]
        catalogDb["Database connection"]
        catalogRoutes --> catalogControllers --> catalogDb
    end

    subgraph reviews["review-service"]
        reviewRoutes["Review routes"]
        reviewControllers["Review controllers"]
        reviewDb["Database connection"]
        publisher["Queue publisher"]
        reviewRoutes --> reviewControllers
        reviewControllers --> reviewDb
        reviewControllers --> publisher
    end

    subgraph ranking["ranking-worker"]
        consumer["Queue consumer"]
        updater["Ranking updater"]
        workerDb["Database connection"]
        consumer --> updater --> workerDb
    end

    subgraph lambda["recommendation-lambda"]
        handler["Lambda handler"]
        logic["Recommender logic"]
        handler --> logic
    end

    redis[("Redis")]
    postgres[("PostgreSQL")]
    rabbit[["RabbitMQ"]]

    clients -->|"HTTP/JSON"| gatewayApp
    gatewayControllers -->|"HTTP"| catalogRoutes
    gatewayControllers -->|"HTTP"| reviewRoutes
    gatewayControllers -->|"HTTP"| handler
    cacheClient <--> redis
    catalogDb --> postgres
    reviewDb --> postgres
    publisher --> rabbit
    rabbit --> consumer
    workerDb --> postgres
```

## Colaboración de los componentes

El Gateway no accede directamente a PostgreSQL ni contiene las reglas de catálogo o reseñas. Su función consiste en enrutar, documentar y optimizar las consultas repetidas mediante Redis. `catalog-service` conserva la responsabilidad sobre las aplicaciones; `review-service`, sobre las reseñas y la emisión de eventos; y `ranking-worker`, sobre el cálculo asíncrono de calificaciones. La Lambda permanece desacoplada de la base de datos y resuelve recomendaciones con su lógica local actual.
