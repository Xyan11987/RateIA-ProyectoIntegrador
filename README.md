# RateIA - Plataforma de recomendación y calificación de apps y servicios

## 1. Descripción general

RateIA es una plataforma web donde una persona describe un problema, recibe recomendaciones de aplicaciones o servicios y puede calificarlos mediante reseñas.

Por ejemplo, si el usuario escribe **“necesito organizar tareas de mi equipo”**, el sistema puede recomendar Trello, Notion o Asana y explicar por qué serían útiles. Después, el usuario puede seleccionar una herramienta, asignarle una calificación de 1 a 5 y dejar un comentario. Las reseñas alimentan un ranking general procesado de forma asíncrona.

El proyecto incluye una aplicación para usuarios, un panel administrativo, una API REST centralizada, servicios especializados y componentes de datos y mensajería ejecutados con Docker.

## 2. Objetivo académico

Este proyecto fue desarrollado para la materia **Diseño y Arquitectura de Software**. Su objetivo es aplicar y demostrar:

- arquitectura de microservicios;
- patrón API Gateway;
- función Serverless/Lambda;
- mensajería asíncrona mediante un gestor de colas;
- capas de datos ejecutadas con Docker;
- documentación REST con Swagger/OpenAPI;
- caché distribuida con Redis;
- documentación arquitectónica mediante el modelo C4;
- monitoreo y registro básico de eventos;
- separación de responsabilidades y buenas prácticas de arquitectura.

## 3. Arquitectura general

`frontend-user` y `frontend-admin` consumen únicamente el API Gateway. Este centraliza las rutas REST y delega cada operación al servicio correspondiente.

- `catalog-service` administra las aplicaciones y servicios.
- `review-service` administra reseñas y publica eventos en RabbitMQ.
- `ranking-worker` consume los eventos y actualiza el promedio y número de reseñas.
- `recommendation-lambda` analiza el problema del usuario y genera recomendaciones.
- PostgreSQL almacena los datos principales.
- Redis almacena temporalmente el catálogo y el ranking.
- RabbitMQ desacopla la creación de una reseña del cálculo posterior del ranking.

```text
frontend-user / frontend-admin
              |
              v
         api-gateway <------> Redis
         /    |     \
        v     v      v
  catalog  review  recommendation-lambda
     |       | 
     |       +----> RabbitMQ ----> ranking-worker
     |                                |
     +-----------> PostgreSQL <-------+
```

## 4. Tecnologías utilizadas

- Node.js y npm
- Express
- React
- Vite
- PostgreSQL
- Redis
- RabbitMQ
- Docker y Docker Compose
- Serverless Framework
- Serverless Offline
- Swagger UI y Swagger JSDoc
- Morgan
- Axios
- Git y GitHub

## 5. Estructura del proyecto

```text
rateia-integrador/
├── api-gateway/
├── catalog-service/
├── review-service/
├── ranking-worker/
├── recommendation-lambda/
├── frontend-user/
├── frontend-admin/
├── docs/
├── docker-compose.yml
└── README.md
```

| Carpeta | Responsabilidad |
|---|---|
| `api-gateway/` | Punto de entrada REST, proxy de servicios, caché Redis y Swagger. |
| `catalog-service/` | Consulta y creación de aplicaciones o servicios. |
| `review-service/` | Creación y consulta de reseñas, ranking y publicación de eventos. |
| `ranking-worker/` | Consumo de eventos y actualización asíncrona de rankings. |
| `recommendation-lambda/` | Generación de recomendaciones por palabras clave. |
| `frontend-user/` | Interfaz React para usuarios. |
| `frontend-admin/` | Panel React para administración. |
| `docs/` | Diagramas C4 y análisis arquitectónico. |

## 6. Requisitos previos

Antes de comenzar se necesita:

- Node.js y npm instalados;
- Docker Desktop instalado y en ejecución;
- Docker Compose, incluido actualmente con Docker Desktop;
- Git instalado;
- navegador web;
- PowerShell, Windows Terminal o una terminal equivalente.

## 7. Instalación inicial

Clonar el repositorio y entrar en su carpeta:

```powershell
git clone URL_DEL_REPOSITORIO
cd rateia-integrador
```

Se debe reemplazar `URL_DEL_REPOSITORIO` por la URL real del repositorio en GitHub.

Cada aplicación Node.js posee su propio `package.json`; por tanto, `npm install` debe ejecutarse dentro de cada carpeta utilizada.

### Variables de entorno locales

Los servicios requieren archivos `.env` con valores locales equivalentes a los siguientes:

```dotenv
# api-gateway/.env
PORT=3001
CATALOG_SERVICE_URL=http://127.0.0.1:3002
REVIEW_SERVICE_URL=http://127.0.0.1:3003
RECOMMENDATION_LAMBDA_URL=http://127.0.0.1:3004
REDIS_URL=redis://127.0.0.1:6379
```

```dotenv
# catalog-service/.env
PORT=3002
DB_HOST=localhost
DB_PORT=5432
DB_USER=rateia_user
DB_PASSWORD=rateia_password
DB_NAME=rateia_db
```

```dotenv
# review-service/.env
PORT=3003
DB_HOST=localhost
DB_PORT=5432
DB_USER=rateia_user
DB_PASSWORD=rateia_password
DB_NAME=rateia_db
RABBITMQ_URL=amqp://guest:guest@localhost:5672
QUEUE_NAME=review_created
```

```dotenv
# ranking-worker/.env
DB_HOST=localhost
DB_PORT=5432
DB_USER=rateia_user
DB_PASSWORD=rateia_password
DB_NAME=rateia_db
RABBITMQ_URL=amqp://guest:guest@localhost:5672
QUEUE_NAME=review_created
```

Estas credenciales son exclusivamente para desarrollo local. No deben reutilizarse en producción.

## 8. Levantar las capas de datos con Docker

Desde la raíz del proyecto:

```powershell
docker compose up -d
```

El comando inicia:

- PostgreSQL en el puerto `5432`;
- Redis en el puerto `6379`;
- RabbitMQ en el puerto `5672`;
- RabbitMQ Management en el puerto `15672`.

Verificar los contenedores:

```powershell
docker ps
```

RabbitMQ Management está disponible en:

http://127.0.0.1:15672

Credenciales locales predeterminadas:

```text
Usuario: guest
Contraseña: guest
```

## 9. Base de datos

La configuración local de PostgreSQL es:

| Campo | Valor local |
|---|---|
| Base de datos | `rateia_db` |
| Usuario | `rateia_user` |
| Contraseña | `rateia_password` |
| Puerto | `5432` |

Las tablas principales son `users`, `app_services`, `reviews` y `system_logs`.

El `docker-compose.yml` crea la base y el usuario, pero el proyecto no dispone actualmente de un sistema de migraciones. En una instalación nueva, se pueden crear las tablas ejecutando:

```powershell
docker exec -it rateia-postgres psql -U rateia_user -d rateia_db
```

Después, pegar el siguiente SQL en `psql`:

```sql
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  role VARCHAR(30) DEFAULT 'USER',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS app_services (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  category VARCHAR(100) NOT NULL,
  description TEXT NOT NULL,
  url VARCHAR(255),
  average_rating NUMERIC(3,2) DEFAULT 0,
  total_reviews INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS reviews (
  id SERIAL PRIMARY KEY,
  service_id INTEGER REFERENCES app_services(id),
  user_name VARCHAR(100) NOT NULL,
  rating INTEGER CHECK (rating >= 1 AND rating <= 5),
  comment TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS system_logs (
  id SERIAL PRIMARY KEY,
  service_name VARCHAR(100),
  action VARCHAR(150),
  description TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

Para salir de `psql`, ejecutar `\q`.

Opcionalmente, se pueden cargar servicios de prueba:

```sql
INSERT INTO app_services (name, category, description, url) VALUES
  ('Trello', 'Productividad', 'Herramienta para organizar tareas con tableros Kanban.', 'https://trello.com'),
  ('Notion', 'Productividad', 'Plataforma para notas, bases de datos, tareas y documentación.', 'https://notion.so'),
  ('Asana', 'Gestión de proyectos', 'Sistema para organizar proyectos, tareas y equipos.', 'https://asana.com'),
  ('Canva', 'Diseño', 'Herramienta para crear diseños, presentaciones y contenido visual.', 'https://canva.com'),
  ('Slack', 'Comunicación', 'Aplicación de mensajería para equipos de trabajo.', 'https://slack.com');
```

Las contraseñas mostradas son credenciales locales de desarrollo y no representan secretos de producción.

## 10. Ejecutar servicios backend

Cada proceso debe mantenerse en una terminal separada. Desde la raíz del repositorio:

### Catalog Service

```powershell
cd catalog-service
npm install
npm run dev
```

### Review Service

```powershell
cd review-service
npm install
npm run dev
```

### Ranking Worker

```powershell
cd ranking-worker
npm install
npm run dev
```

### Recommendation Lambda

```powershell
cd recommendation-lambda
npm install
npm run dev
```

Serverless Offline expone HTTP en `3004` y utiliza `3005` para la invocación interna de la Lambda.

### API Gateway

```powershell
cd api-gateway
npm install
npm run dev
```

Si PowerShell bloquea `npm.ps1` debido a la política de ejecución, utilizar los ejecutables `.cmd`:

```powershell
npm.cmd install
npm.cmd run dev
```

Antes de cambiar a otro servicio desde la misma terminal se debe volver a la raíz con `cd ..`. Para mantener todos los procesos activos simultáneamente, se recomienda abrir una terminal por servicio.

## 11. Ejecutar frontends

### Frontend de usuario

```powershell
cd frontend-user
npm install
npm run dev
```

### Frontend administrativo

```powershell
cd frontend-admin
npm install
npm run dev
```

En la configuración local actual, Vite utiliza normalmente:

- Frontend User: http://127.0.0.1:5173
- Frontend Admin: http://127.0.0.1:5174

El puerto mostrado por Vite puede variar si el puerto esperado está ocupado.

## 12. Puertos del sistema

| Componente | Puerto | URL o dirección |
|---|---:|---|
| API Gateway | 3001 | http://127.0.0.1:3001 |
| Swagger | 3001 | http://127.0.0.1:3001/docs |
| Catalog Service | 3002 | http://127.0.0.1:3002 |
| Review Service | 3003 | http://127.0.0.1:3003 |
| Recommendation Lambda | 3004 | http://127.0.0.1:3004 |
| Lambda interna | 3005 | Uso interno de Serverless Offline |
| PostgreSQL | 5432 | `localhost:5432` |
| Redis | 6379 | `localhost:6379` |
| RabbitMQ | 5672 | `localhost:5672` |
| RabbitMQ Management | 15672 | http://127.0.0.1:15672 |
| Frontend User | Vite | Depende de Vite; normalmente 5173 |
| Frontend Admin | Vite | Depende de Vite; actualmente 5174 |

Para las llamadas internas HTTP se utiliza preferentemente `127.0.0.1`, con el fin de evitar diferencias de resolución IPv4/IPv6 de `localhost` en Windows.

## 13. Endpoints principales

Todos los endpoints de negocio se consumen mediante el API Gateway:

| Método | Endpoint | Descripción |
|---|---|---|
| `GET` | `/health` | Estado del API Gateway. |
| `GET` | `/api/services` | Lista del catálogo. |
| `GET` | `/api/services/{id}` | Detalle de un servicio. |
| `POST` | `/api/services` | Registro de una app o servicio. |
| `POST` | `/api/reviews` | Creación de una reseña. |
| `GET` | `/api/reviews/service/{serviceId}` | Reseñas de un servicio. |
| `GET` | `/api/rankings/top` | Ranking general. |
| `POST` | `/api/recommendations/search` | Búsqueda de recomendaciones. |

## 14. Swagger

La documentación OpenAPI está disponible cuando el API Gateway se encuentra activo:

http://127.0.0.1:3001/docs

Swagger UI muestra esquemas, parámetros, ejemplos y respuestas. Desde su interfaz se pueden ejecutar tanto endpoints `GET` como `POST` mediante el botón **Try it out**.

## 15. Pruebas rápidas con PowerShell

### Estado del Gateway

```powershell
Invoke-RestMethod -Uri "http://127.0.0.1:3001/health"
```

### Listar servicios

```powershell
Invoke-RestMethod -Uri "http://127.0.0.1:3001/api/services"
```

### Buscar recomendaciones

```powershell
Invoke-RestMethod `
  -Method Post `
  -Uri "http://127.0.0.1:3001/api/recommendations/search" `
  -ContentType "application/json" `
  -Body '{"problem":"necesito organizar tareas de mi equipo"}'
```

### Crear una reseña

```powershell
Invoke-RestMethod `
  -Method Post `
  -Uri "http://127.0.0.1:3001/api/reviews" `
  -ContentType "application/json" `
  -Body '{"serviceId":1,"userName":"Diego","rating":5,"comment":"Muy buena app"}'
```

Las operaciones `POST` modifican los datos locales. El identificador enviado debe corresponder a un servicio existente.

## 16. Patrones y estilos arquitectónicos aplicados

- **API Gateway:** proporciona un punto de entrada único para los clientes.
- **Microservicios:** separa catálogo y reseñas en aplicaciones con responsabilidades concretas.
- **Serverless/Lambda:** encapsula la recomendación en una función ejecutada localmente con Serverless Offline.
- **Event-Driven Architecture:** la creación de una reseña genera un evento para actualizar el ranking.
- **Worker Pattern:** un proceso independiente consume eventos y ejecuta trabajo asíncrono.
- **Cache-Aside:** el Gateway consulta Redis antes del microservicio y almacena el resultado si no existe.
- **Separación por capas:** rutas, controladores y conexiones de infraestructura se organizan por responsabilidad.
- **Acceso a datos separado:** las conexiones `pg.Pool` se aíslan en módulos `db.js`; no se implementa actualmente una capa Repository completa.
- **REST:** las capacidades principales se exponen mediante recursos y métodos HTTP.

## 17. Caché con Redis

El API Gateway implementa caché para:

- `GET /api/services`;
- `GET /api/rankings/top`.

Las entradas tienen un TTL de 60 segundos. Cuando se crea una reseña o un servicio, se invalidan ambas claves para evitar datos obsoletos. Si Redis falla, el cliente de caché captura el error y el Gateway intenta continuar consultando directamente los microservicios.

Los logs `CACHE MISS` y `CACHE HIT` permiten comprobar el comportamiento durante el desarrollo.

## 18. Cola con RabbitMQ

Cuando `review-service` crea una reseña, publica un evento `review.created` en la cola durable `review_created`. `ranking-worker` consume el evento, consulta las reseñas del servicio y actualiza en PostgreSQL:

- `average_rating`;
- `total_reviews`.

Este flujo desacopla el cálculo del ranking de la respuesta principal al usuario y permite procesarlo de forma asíncrona.

## 19. Lambda de recomendaciones

`recommendation-lambda` recibe un texto en el campo `problem`, normaliza su contenido y analiza palabras clave. Luego asigna puntajes a una colección de apps o servicios y devuelve las coincidencias más relevantes. Si no encuentra coincidencias, utiliza recomendaciones generales.

La función se ejecuta localmente mediante Serverless Framework y Serverless Offline. La implementación actual utiliza reglas y palabras clave; no consume todavía un modelo externo de inteligencia artificial.

## 20. Logs y monitoreo básico

El proyecto dispone actualmente de:

- endpoints `/health` en API Gateway, Catalog Service y Review Service;
- logs de consola en los procesos Node.js;
- Morgan para solicitudes HTTP del API Gateway;
- logs `CACHE HIT` y `CACHE MISS`;
- registros en `system_logs` cuando `ranking-worker` actualiza un ranking;
- RabbitMQ Management para observar conexiones, colas y mensajes;
- Swagger UI para validar manualmente la API.

No existe todavía una plataforma centralizada de métricas, trazas y alertas. Esa capacidad se plantea como evolución futura en la documentación arquitectónica.

## 21. Documentación adicional

La carpeta [`docs/`](docs/) contiene:

- [`01-contexto-c4.md`](docs/01-contexto-c4.md): contexto C4 y actores.
- [`02-contenedores-c4.md`](docs/02-contenedores-c4.md): aplicaciones, servicios e infraestructura.
- [`03-componentes-backend.md`](docs/03-componentes-backend.md): componentes internos del backend.
- [`04-infraestructura-despliegue.md`](docs/04-infraestructura-despliegue.md): ejecución local, Docker y puertos.
- [`05-analisis-arquitectura.md`](docs/05-analisis-arquitectura.md): caché, disponibilidad, concurrencia, costo, escalabilidad y seguridad.

## 22. Buenas prácticas aplicadas

- separación de responsabilidades por servicio y componente;
- configuración mediante variables de entorno;
- manejo básico de errores con `try/catch`;
- validación básica de entradas;
- consultas parametrizadas hacia PostgreSQL;
- centralización de rutas mediante el API Gateway;
- documentación OpenAPI con Swagger;
- documentación arquitectónica C4;
- control de versiones con Git y publicación prevista en GitHub.

Los directorios `node_modules` no deben subirse al repositorio. En el estado actual del proyecto no existe un `.gitignore` raíz, por lo que **debe crearse antes de publicar en GitHub**. Este README no lo crea porque esta fase autoriza únicamente la modificación de `README.md`.

## 23. Notas para GitHub

- No subir carpetas `node_modules` ni archivos generados innecesarios.
- Ejecutar `npm install` dentro de cada aplicación después de clonar.
- Comprobar que Docker Desktop se encuentre activo antes de iniciar los servicios.
- Crear y versionar archivos `.env.example` sin secretos si se desea distribuir plantillas de configuración.
- No subir archivos `.env` que contengan credenciales reales de producción.
- Agregar un `.gitignore` raíz que cubra, como mínimo, `node_modules/`, `.env`, logs y carpetas `dist/`.
- Revisar `git status` antes de cada commit.

## 24. Implementación actual y evolución futura

La versión actual funciona como entorno local de instancia única. Implementa REST, caché, mensajería, worker, recomendación por reglas, Swagger y dos interfaces web.

La autenticación, roles efectivos, HTTPS, rate limiting, balanceo, réplicas, monitoreo centralizado y recomendación mediante un modelo de IA externo son posibles mejoras futuras; no forman parte de la implementación actual.

## 25. Autor

**Autor:** Diego Villalba  
**Materia:** Diseño y Arquitectura de Software  
**Facultad:** Facultad de Ingeniería y Ciencias Aplicadas  
**Carrera:** Ingeniería de Software
