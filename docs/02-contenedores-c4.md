# Diagrama C4 - Nivel 2: Contenedores

## Visión general

La arquitectura de RateIA está organizada en aplicaciones web, servicios backend, un proceso asíncrono y componentes de infraestructura. Los clientes no acceden directamente a los microservicios: emplean el API Gateway como punto de entrada centralizado.

En C4, el término *contenedor* representa una unidad ejecutable o almacén de datos. No implica necesariamente que todos los elementos se ejecuten como contenedores Docker. En RateIA, PostgreSQL, Redis y RabbitMQ sí se ejecutan mediante Docker; las aplicaciones Node.js se ejecutan con npm en el entorno local.

## Catálogo de contenedores

| Contenedor | Tecnología | Responsabilidad |
|---|---|---|
| `frontend-user` | React y Vite | Interfaz pública para recomendaciones, catálogo, reseñas y ranking. |
| `frontend-admin` | React y Vite | Panel para registrar servicios, consultar el catálogo, ranking y enlaces operativos. |
| `api-gateway` | Node.js, Express y Axios | Centraliza la API REST, redirige solicitudes, expone Swagger y aplica caché Redis. |
| `catalog-service` | Node.js, Express y `pg` | Administra la consulta, detalle y creación de aplicaciones y servicios. |
| `review-service` | Node.js, Express, `pg` y `amqplib` | Administra reseñas, consulta rankings y publica eventos de nuevas reseñas. |
| `ranking-worker` | Node.js, `amqplib` y `pg` | Consume eventos y recalcula `average_rating` y `total_reviews`. |
| `recommendation-lambda` | Node.js, Serverless Framework y Serverless Offline | Procesa el problema escrito por el usuario y produce recomendaciones basadas en palabras clave. |
| PostgreSQL | PostgreSQL 16 | Persiste usuarios, servicios, reseñas y registros del sistema. |
| Redis | Redis 7 | Almacena durante 60 segundos las respuestas de catálogo y ranking del Gateway. |
| RabbitMQ | RabbitMQ 3 con Management | Transporta eventos `review_created` entre el servicio de reseñas y el worker. |

## Diagrama de contenedores

```mermaid
flowchart LR
    user["Usuario"]
    admin["Administrador"]

    subgraph clients["Aplicaciones cliente"]
        frontendUser["frontend-user<br/>React + Vite"]
        frontendAdmin["frontend-admin<br/>React + Vite"]
    end

    subgraph backend["Backend RateIA"]
        gateway["api-gateway<br/>Express + Axios"]
        catalog["catalog-service<br/>Express + pg"]
        reviews["review-service<br/>Express + pg + amqplib"]
        recommender["recommendation-lambda<br/>Serverless Offline"]
        worker["ranking-worker<br/>Node.js + amqplib"]
    end

    subgraph infrastructure["Infraestructura Docker"]
        postgres[("PostgreSQL<br/>rateia_db")]
        redis[("Redis<br/>Caché TTL 60 s")]
        rabbit[["RabbitMQ<br/>Cola review_created"]]
    end

    user --> frontendUser
    admin --> frontendAdmin
    frontendUser -->|"HTTP/JSON"| gateway
    frontendAdmin -->|"HTTP/JSON"| gateway
    gateway -->|"HTTP/JSON"| catalog
    gateway -->|"HTTP/JSON"| reviews
    gateway -->|"HTTP/JSON"| recommender
    gateway <-->|"GET, SET y DEL"| redis
    catalog -->|"SQL"| postgres
    reviews -->|"SQL"| postgres
    reviews -->|"Publica evento"| rabbit
    rabbit -->|"Entrega evento"| worker
    worker -->|"Consulta y actualiza ranking"| postgres
```

## Comunicación entre contenedores

Las aplicaciones React se comunican con el API Gateway mediante HTTP y JSON usando `127.0.0.1:3001`. El Gateway delega las operaciones al servicio correspondiente y conserva en Redis las respuestas frecuentes de `/api/services` y `/api/rankings/top`.

El catálogo y las reseñas emplean conexiones independientes a la misma base PostgreSQL. Al crear una reseña, `review-service` publica un mensaje en RabbitMQ. `ranking-worker` consume el mensaje, calcula los agregados a partir de las reseñas y actualiza el servicio relacionado. Este flujo separa la escritura de la reseña del procesamiento posterior del ranking.
