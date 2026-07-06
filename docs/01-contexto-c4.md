# Diagrama C4 - Nivel 1: Contexto

## Descripción general

RateIA es una plataforma orientada a la búsqueda, recomendación y calificación de aplicaciones y servicios digitales. El sistema permite consultar un catálogo, describir una necesidad para obtener recomendaciones y publicar reseñas. Asimismo, ofrece un panel administrativo para registrar nuevas aplicaciones y consultar el estado general de la solución.

Este diagrama presenta a RateIA como una única unidad y muestra su relación con las personas que lo utilizan y con las herramientas operativas disponibles. En este nivel no se detallan los microservicios ni las tecnologías internas.

## Actores y sistemas relacionados

- **Usuario visitante:** explora el catálogo, consulta el ranking y solicita recomendaciones.
- **Usuario registrado:** representa al usuario que, además de consultar información, puede aportar calificaciones y reseñas. La autenticación todavía no está implementada; por tanto, esta distinción expresa un rol conceptual de evolución del sistema.
- **Administrador:** registra nuevas aplicaciones o servicios, consulta el ranking y supervisa los accesos operativos.
- **RateIA:** sistema principal que concentra la experiencia de usuario y las capacidades de catálogo, reseñas, ranking y recomendación.
- **Swagger UI:** herramienta de documentación y prueba de la API REST centralizada.
- **RabbitMQ Management:** herramienta de supervisión de RabbitMQ y de la mensajería utilizada para actualizar rankings.

## Diagrama de contexto

```mermaid
flowchart LR
    visitor["Persona: Usuario visitante"]
    registered["Persona: Usuario registrado"]
    admin["Persona: Administrador"]

    subgraph rateiaBoundary["Sistema RateIA"]
        rateia["RateIA<br/>Plataforma de búsqueda, recomendación y calificación"]
        gateway["API Gateway<br/>Entrada REST centralizada"]
        recommendations["Sistema de recomendaciones"]
        ratings["Sistema de calificaciones y ranking"]
    end

    swagger["Herramienta: Swagger UI"]
    rabbitAdmin["Herramienta: RabbitMQ Management"]

    visitor -->|"Busca y compara servicios"| rateia
    registered -->|"Consulta y publica reseñas"| rateia
    admin -->|"Administra el catálogo"| rateia
    rateia -->|"Realiza solicitudes HTTP"| gateway
    rateia -->|"Solicita sugerencias"| recommendations
    rateia -->|"Consulta y registra calificaciones"| ratings
    admin -->|"Consulta y prueba la API"| swagger
    admin -->|"Supervisa colas y mensajes"| rabbitAdmin
    swagger -->|"Consume endpoints"| gateway
    rabbitAdmin -.->|"Supervisa mensajería"| ratings
```

## Explicación del contexto

Los usuarios acceden a RateIA mediante la aplicación web destinada al público, mientras que el administrador utiliza una interfaz separada. Toda interacción de negocio se canaliza mediante el API Gateway. Las recomendaciones y las calificaciones aparecen como capacidades del sistema que colaboran con la experiencia principal.

Swagger UI y RabbitMQ Management no implementan reglas de negocio. Son herramientas de apoyo: la primera documenta y permite ejecutar peticiones contra la API; la segunda permite observar el estado del intermediario de mensajes.
