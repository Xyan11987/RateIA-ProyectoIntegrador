# Infraestructura y Despliegue

## Entorno local

RateIA se ejecuta localmente mediante una combinación de procesos Node.js y servicios de infraestructura en Docker. Los procesos de aplicación se inician desde sus respectivas carpetas con npm. La infraestructura de datos y mensajería se administra desde el archivo `docker-compose.yml` ubicado en la raíz del proyecto.

Para evitar el conflicto observado entre resoluciones IPv4 e IPv6 de `localhost`, las comunicaciones internas y las pruebas utilizan preferentemente `127.0.0.1`.

## Infraestructura Docker

- **PostgreSQL 16:** contenedor `rateia-postgres`; conserva la base `rateia_db` en un volumen persistente y publica el puerto 5432.
- **Redis 7:** contenedor `rateia-redis`; proporciona caché al API Gateway mediante el puerto 6379.
- **RabbitMQ 3 Management:** contenedor `rateia-rabbitmq`; publica AMQP en 5672 y su interfaz de administración en 15672.

Estas capas se ejecutan en Docker conforme al alcance del proyecto. Los volúmenes permiten que los datos de PostgreSQL sobrevivan a la recreación del contenedor.

## Aplicaciones ejecutadas con npm

- `api-gateway`: servidor Express central y Swagger UI.
- `catalog-service`: API REST del catálogo.
- `review-service`: API REST de reseñas y productor de mensajes.
- `ranking-worker`: consumidor de RabbitMQ, sin servidor HTTP.
- `recommendation-lambda`: función local mediante Serverless Offline.
- `frontend-user`: aplicación React servida por Vite.
- `frontend-admin`: aplicación React administrativa servida por Vite.

## Puertos del entorno

| Componente | Puerto | Protocolo o uso |
|---|---:|---|
| API Gateway | 3001 | HTTP |
| Catalog Service | 3002 | HTTP |
| Review Service | 3003 | HTTP |
| Recommendation Lambda | 3004 | HTTP público de Serverless Offline |
| Lambda interna | 3005 | Invocación interna de Serverless Offline |
| PostgreSQL | 5432 | PostgreSQL |
| Redis | 6379 | Redis |
| RabbitMQ | 5672 | AMQP |
| RabbitMQ Management | 15672 | HTTP |
| Frontend User | 5173 actualmente | Puerto asignado/configurado por Vite |
| Frontend Admin | 5174 actualmente | Puerto asignado/configurado por Vite |

Los puertos de Vite pertenecen al entorno de desarrollo y pueden variar si están ocupados, salvo que la configuración del proyecto exija un puerto concreto.

## Diagrama de despliegue local

```mermaid
flowchart TB
    browser["Navegador web"]

    subgraph host["Equipo local"]
        subgraph vite["Procesos Vite"]
            userUi["frontend-user<br/>127.0.0.1:5173"]
            adminUi["frontend-admin<br/>127.0.0.1:5174"]
        end

        subgraph node["Procesos Node.js / npm"]
            gateway["api-gateway<br/>127.0.0.1:3001"]
            catalog["catalog-service<br/>127.0.0.1:3002"]
            reviews["review-service<br/>127.0.0.1:3003"]
            lambda["recommendation-lambda<br/>HTTP 3004 / Lambda 3005"]
            worker["ranking-worker<br/>Proceso consumidor"]
        end

        subgraph docker["Docker Compose"]
            postgres[("rateia-postgres<br/>5432")]
            redis[("rateia-redis<br/>6379")]
            rabbit[["rateia-rabbitmq<br/>5672 / Management 15672"]]
            volume[("Volumen PostgreSQL")]
            postgres --- volume
        end
    end

    browser --> userUi
    browser --> adminUi
    userUi --> gateway
    adminUi --> gateway
    gateway --> catalog
    gateway --> reviews
    gateway --> lambda
    gateway --> redis
    catalog --> postgres
    reviews --> postgres
    reviews --> rabbit
    rabbit --> worker
    worker --> postgres
    browser -.->|"Supervisión"| rabbit
```

## Secuencia general de arranque

1. Iniciar PostgreSQL, Redis y RabbitMQ con `docker compose up -d` desde la raíz.
2. Iniciar `catalog-service`, `review-service`, `ranking-worker`, `recommendation-lambda` y `api-gateway` en terminales separadas.
3. Iniciar `frontend-user` y `frontend-admin` con Vite.
4. Verificar la API mediante `http://127.0.0.1:3001/health` y Swagger UI mediante `http://127.0.0.1:3001/docs`.

La separación entre aplicaciones y servicios Docker facilita observar cada componente, reiniciarlo de forma independiente y demostrar los estilos arquitectónicos REST, caché y mensajería asíncrona utilizados en RateIA.
