-- Inicialización de Bases de Datos separadas para Microservicios RateIA

-- Crear las bases de datos individuales
CREATE DATABASE rateia_auth_db;
CREATE DATABASE rateia_catalog_db;
CREATE DATABASE rateia_review_db;

-- 1. Base de datos para el Servicio de Autenticación
\c rateia_auth_db;

CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  role VARCHAR(30) DEFAULT 'USER',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. Base de datos para el Servicio de Catálogo
\c rateia_catalog_db;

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

INSERT INTO app_services (name, category, description, url) VALUES
  ('Trello', 'Productividad', 'Herramienta para organizar tareas con tableros Kanban.', 'https://trello.com'),
  ('Notion', 'Productividad', 'Plataforma para notas, bases de datos, tareas y documentación.', 'https://notion.so'),
  ('Asana', 'Gestión de proyectos', 'Sistema para organizar proyectos, tareas y equipos.', 'https://asana.com'),
  ('Canva', 'Diseño', 'Herramienta para crear diseños, presentaciones y contenido visual.', 'https://canva.com'),
  ('Slack', 'Comunicación', 'Aplicación de mensajería para equipos de trabajo.', 'https://slack.com');

-- 3. Base de datos para el Servicio de Reseñas (Reviews)
\c rateia_review_db;

CREATE TABLE IF NOT EXISTS reviews (
  id SERIAL PRIMARY KEY,
  service_id INTEGER NOT NULL, -- Lógica relacional a nivel de microservicio (sin FK física entre DBs)
  user_name VARCHAR(100) NOT NULL,
  rating INTEGER CHECK (rating >= 1 AND rating <= 5),
  comment TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
