const swaggerJsdoc = require("swagger-jsdoc");

const serviceExample = {
  id: 1,
  name: "Trello",
  category: "Productividad",
  description: "Herramienta para organizar tareas con tableros Kanban.",
  url: "https://trello.com",
  average_rating: "4.67",
  total_reviews: 3,
};

const errorResponse = (description) => ({
  description,
  content: {
    "application/json": {
      schema: { $ref: "#/components/schemas/Error" },
      example: { message: description },
    },
  },
});

const swaggerSpec = swaggerJsdoc({
  definition: {
    openapi: "3.0.3",
    info: {
      title: "RateIA API Gateway",
      version: "1.0.0",
      description:
        "API REST centralizada de RateIA, una plataforma para buscar, recomendar y calificar aplicaciones y servicios.",
    },
    servers: [
      {
        url: "http://127.0.0.1:3001",
        description: "Entorno local",
      },
    ],
    tags: [
      { name: "Gateway", description: "Estado del API Gateway" },
      { name: "Auth", description: "Autenticación de usuarios" },
      { name: "Services", description: "Catálogo de aplicaciones y servicios" },
      { name: "Reviews", description: "Reseñas de usuarios" },
      { name: "Rankings", description: "Clasificación por calificación" },
      { name: "Recommendations", description: "Recomendaciones según un problema" },
    ],
    components: {
      schemas: {
        Service: {
          type: "object",
          properties: {
            id: { type: "integer", example: 1 },
            name: { type: "string", example: "Trello" },
            category: { type: "string", example: "Productividad" },
            description: {
              type: "string",
              example: "Herramienta para organizar tareas con tableros Kanban.",
            },
            url: { type: "string", format: "uri", nullable: true, example: "https://trello.com" },
            average_rating: { type: "string", example: "4.67" },
            total_reviews: { type: "integer", example: 3 },
          },
        },
        CreateService: {
          type: "object",
          required: ["name", "category", "description"],
          properties: {
            name: { type: "string", example: "Monday.com" },
            category: { type: "string", example: "Productividad" },
            description: { type: "string", example: "Plataforma para gestionar proyectos y equipos." },
            url: { type: "string", format: "uri", example: "https://monday.com" },
          },
        },
        Review: {
          type: "object",
          properties: {
            id: { type: "integer", example: 4 },
            service_id: { type: "integer", example: 1 },
            user_name: { type: "string", example: "Diego" },
            rating: { type: "integer", minimum: 1, maximum: 5, example: 5 },
            comment: { type: "string", example: "Excelente para organizar el equipo." },
            created_at: { type: "string", format: "date-time" },
          },
        },
        CreateReview: {
          type: "object",
          required: ["serviceId", "userName", "rating"],
          properties: {
            serviceId: { type: "integer", example: 1 },
            userName: { type: "string", example: "Diego" },
            rating: { type: "integer", minimum: 1, maximum: 5, example: 5 },
            comment: { type: "string", example: "Prueba desde API Gateway" },
          },
        },
        Recommendation: {
          type: "object",
          properties: {
            name: { type: "string", example: "Trello" },
            category: { type: "string", example: "Productividad" },
            reason: { type: "string", example: "Útil para organizar tareas y tableros Kanban." },
          },
        },
        Error: {
          type: "object",
          properties: {
            message: { type: "string", example: "Error al procesar la solicitud" },
          },
        },
        UserRegister: {
          type: "object",
          required: ["name", "email", "password"],
          properties: {
            name: { type: "string", example: "Juan Perez" },
            email: { type: "string", format: "email", example: "juan@example.com" },
            password: { type: "string", minLength: 6, example: "password123" },
            role: { type: "string", example: "USER", default: "USER" },
          },
        },
        UserLogin: {
          type: "object",
          required: ["email", "password"],
          properties: {
            email: { type: "string", format: "email", example: "juan@example.com" },
            password: { type: "string", example: "password123" },
          },
        },
        AuthResponse: {
          type: "object",
          properties: {
            message: { type: "string", example: "Inicio de sesión exitoso." },
            token: { type: "string", example: "eyJhbGciOiJIUzI1NiIsIn..." },
            user: {
              type: "object",
              properties: {
                id: { type: "integer", example: 1 },
                name: { type: "string", example: "Juan Perez" },
                email: { type: "string", example: "juan@example.com" },
                role: { type: "string", example: "USER" },
              },
            },
          },
        },
      },
      securitySchemes: {
        bearerAuth: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "JWT",
        },
      },
    },
    paths: {
      "/health": {
        get: {
          tags: ["Gateway"],
          summary: "Consultar el estado del API Gateway",
          responses: {
            200: {
              description: "Gateway disponible",
              content: {
                "application/json": {
                  example: {
                    status: "ok",
                    service: "api-gateway",
                    message: "API Gateway funcionando correctamente",
                  },
                },
              },
            },
            500: errorResponse("Error interno del API Gateway"),
          },
        },
      },
      "/api/auth/register": {
        post: {
          tags: ["Auth"],
          summary: "Registrar un nuevo usuario",
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/UserRegister" },
              },
            },
          },
          responses: {
            201: {
              description: "Usuario creado exitosamente",
              content: {
                "application/json": {
                  example: {
                    message: "Usuario registrado con éxito.",
                    user: {
                      id: 1,
                      name: "Juan Perez",
                      email: "juan@example.com",
                      role: "USER",
                      created_at: "2026-07-17T23:49:13.000Z"
                    }
                  }
                }
              }
            },
            400: errorResponse("Faltan datos obligatorios o formato de contraseña/email no válido"),
            409: errorResponse("El correo electrónico ya está registrado"),
            500: errorResponse("Error al comunicarse con auth-service")
          }
        }
      },
      "/api/auth/login": {
        post: {
          tags: ["Auth"],
          summary: "Iniciar sesión de usuario y obtener token JWT",
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/UserLogin" },
              },
            },
          },
          responses: {
            200: {
              description: "Autenticación exitosa",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/AuthResponse" }
                }
              }
            },
            400: errorResponse("Email y contraseña obligatorios"),
            401: errorResponse("Credenciales incorrectas"),
            500: errorResponse("Error al comunicarse con auth-service")
          }
        }
      },
      "/api/services": {
        get: {
          tags: ["Services"],
          summary: "Listar aplicaciones y servicios",
          responses: {
            200: {
              description: "Lista obtenida correctamente",
              content: {
                "application/json": {
                  schema: { type: "array", items: { $ref: "#/components/schemas/Service" } },
                  example: [serviceExample],
                },
              },
            },
            500: errorResponse("Error al comunicarse con catalog-service"),
          },
        },
        post: {
          tags: ["Services"],
          summary: "Crear una aplicación o servicio (Requiere rol ADMIN)",
          security: [
            {
              bearerAuth: [],
            },
          ],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/CreateService" },
                example: {
                  name: "Monday.com",
                  category: "Productividad",
                  description: "Plataforma para gestionar proyectos y equipos.",
                  url: "https://monday.com",
                },
              },
            },
          },
          responses: {
            201: {
              description: "Servicio creado correctamente",
              content: { "application/json": { schema: { $ref: "#/components/schemas/Service" } } },
            },
            400: errorResponse("Datos del servicio inválidos"),
            401: errorResponse("No autorizado (Falta token)"),
            403: errorResponse("Prohibido (Se requiere rol ADMIN o token inválido)"),
            500: errorResponse("Error al comunicarse con catalog-service"),
          },
        },
      },
      "/api/services/{id}": {
        get: {
          tags: ["Services"],
          summary: "Obtener un servicio por ID",
          parameters: [
            {
              in: "path",
              name: "id",
              required: true,
              schema: { type: "integer" },
              example: 1,
            },
          ],
          responses: {
            200: {
              description: "Servicio encontrado",
              content: { "application/json": { schema: { $ref: "#/components/schemas/Service" }, example: serviceExample } },
            },
            404: errorResponse("Servicio no encontrado"),
            500: errorResponse("Error al comunicarse con catalog-service"),
          },
        },
      },
      "/api/reviews": {
        post: {
          tags: ["Reviews"],
          summary: "Crear una reseña (Requiere autenticación)",
          security: [
            {
              bearerAuth: [],
            },
          ],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/CreateReview" },
                example: {
                  serviceId: 1,
                  userName: "Diego",
                  rating: 5,
                  comment: "Prueba desde API Gateway",
                },
              },
            },
          },
          responses: {
            201: {
              description: "Reseña creada correctamente",
              content: {
                "application/json": {
                  example: {
                    message: "Reseña creada correctamente",
                    review: {
                      id: 4,
                      service_id: 1,
                      user_name: "Diego",
                      rating: 5,
                      comment: "Prueba desde API Gateway",
                    },
                  },
                },
              },
            },
            400: errorResponse("Datos de la reseña inválidos"),
            401: errorResponse("No autorizado (Falta token)"),
            404: errorResponse("Servicio no encontrado"),
            500: errorResponse("Error al comunicarse con review-service"),
          },
        },
      },
      "/api/reviews/service/{serviceId}": {
        get: {
          tags: ["Reviews"],
          summary: "Listar reseñas de un servicio",
          parameters: [
            {
              in: "path",
              name: "serviceId",
              required: true,
              schema: { type: "integer" },
              example: 1,
            },
          ],
          responses: {
            200: {
              description: "Reseñas obtenidas correctamente",
              content: {
                "application/json": {
                  schema: { type: "array", items: { $ref: "#/components/schemas/Review" } },
                  example: [
                    {
                      id: 1,
                      service_id: 1,
                      user_name: "Ana",
                      rating: 5,
                      comment: "Muy útil para organizar tareas.",
                    },
                  ],
                },
              },
            },
            400: errorResponse("ID de servicio inválido"),
            404: errorResponse("No se encontraron reseñas"),
            500: errorResponse("Error al comunicarse con review-service"),
          },
        },
      },
      "/api/rankings/top": {
        get: {
          tags: ["Rankings"],
          summary: "Obtener los servicios mejor calificados",
          responses: {
            200: {
              description: "Ranking obtenido correctamente",
              content: {
                "application/json": {
                  schema: { type: "array", items: { $ref: "#/components/schemas/Service" } },
                  example: [serviceExample],
                },
              },
            },
            500: errorResponse("Error al comunicarse con review-service"),
          },
        },
      },
      "/api/recommendations/search": {
        post: {
          tags: ["Recommendations"],
          summary: "Buscar recomendaciones según un problema",
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["problem"],
                  properties: {
                    problem: { type: "string", minLength: 5 },
                  },
                },
                example: { problem: "necesito organizar tareas de mi equipo" },
              },
            },
          },
          responses: {
            200: {
              description: "Recomendaciones generadas correctamente",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    properties: {
                      source: { type: "string" },
                      problem: { type: "string" },
                      recommendations: {
                        type: "array",
                        items: { $ref: "#/components/schemas/Recommendation" },
                      },
                    },
                  },
                  example: {
                    source: "recommendation-lambda",
                    problem: "necesito organizar tareas de mi equipo",
                    recommendations: [
                      {
                        name: "Trello",
                        category: "Productividad",
                        reason: "Útil para organizar tareas y tableros Kanban.",
                      },
                    ],
                  },
                },
              },
            },
            400: errorResponse("Debe enviar un problema con al menos 5 caracteres"),
            500: errorResponse("Error al comunicarse con recommendation-lambda"),
          },
        },
      },
    },
  },
  apis: [],
});

module.exports = swaggerSpec;
