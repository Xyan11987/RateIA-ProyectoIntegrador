const request = require("supertest");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const app = require("../app");
const pool = require("../db");

// Mock de la base de datos para evitar depender de PostgreSQL activo en los tests
jest.mock("../db", () => ({
  query: jest.fn(),
}));

describe("Auth Service - Login Endpoints (Specs)", () => {
  const loginUrl = "/auth/login";
  const JWT_SECRET = process.env.JWT_SECRET || "rateia_super_secret_jwt_key";

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("debería iniciar sesión correctamente con credenciales válidas", async () => {
    // 1. Crear un hash de contraseña válido para mockear
    const plainPassword = "password123";
    const hashedPassword = await bcrypt.hash(plainPassword, 10);

    const mockUser = {
      id: 1,
      name: "Juan Perez",
      email: "juan@example.com",
      password: hashedPassword,
      role: "USER",
    };

    // 2. Mockear la consulta a la BD (debe encontrar el usuario)
    pool.query.mockResolvedValueOnce({
      rows: [mockUser],
    });

    // 3. Realizar la petición
    const response = await request(app)
      .post(loginUrl)
      .send({
        email: "juan@example.com",
        password: plainPassword,
      });

    // 4. Verificaciones
    expect(response.status).toBe(200);
    expect(response.body).toHaveProperty("token");
    expect(response.body.message).toBe("Inicio de sesión exitoso.");
    expect(response.body.user).toEqual({
      id: 1,
      name: "Juan Perez",
      email: "juan@example.com",
      role: "USER",
    });

    // Verificar que el token es decodificable y correcto
    const decoded = jwt.verify(response.body.token, JWT_SECRET);
    expect(decoded.email).toBe("juan@example.com");
    expect(decoded.role).toBe("USER");
  });

  it("debería fallar si falta el email o la contraseña", async () => {
    const response = await request(app)
      .post(loginUrl)
      .send({
        email: "juan@example.com",
        // falta contraseña
      });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe("Email y contraseña son obligatorios.");
  });

  it("debería fallar si el correo electrónico no existe en la base de datos", async () => {
    // Mockear la consulta a la BD para que devuelva que el usuario no existe (0 filas)
    pool.query.mockResolvedValueOnce({
      rows: [],
    });

    const response = await request(app)
      .post(loginUrl)
      .send({
        email: "noexiste@example.com",
        password: "password123",
      });

    expect(response.status).toBe(401);
    expect(response.body.message).toBe("Credenciales incorrectas (usuario no encontrado).");
  });

  it("debería fallar si la contraseña es incorrecta", async () => {
    const plainPassword = "password_correcta";
    const hashedPassword = await bcrypt.hash(plainPassword, 10);

    const mockUser = {
      id: 2,
      name: "Maria Gomez",
      email: "maria@example.com",
      password: hashedPassword,
      role: "ADMIN",
    };

    // Mockear la consulta a la BD (devuelve el usuario de prueba)
    pool.query.mockResolvedValueOnce({
      rows: [mockUser],
    });

    // Enviar contraseña incorrecta
    const response = await request(app)
      .post(loginUrl)
      .send({
        email: "maria@example.com",
        password: "password_incorrecta_enviada",
      });

    expect(response.status).toBe(401);
    expect(response.body.message).toBe("Credenciales incorrectas (contraseña incorrecta).");
  });
});
