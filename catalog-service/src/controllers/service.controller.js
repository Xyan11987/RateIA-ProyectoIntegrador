const pool = require("../db");

const getServices = async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT * FROM app_services ORDER BY average_rating DESC, name ASC"
    );

    res.json(result.rows);
  } catch (error) {
    console.error("Error getting services:", error);
    res.status(500).json({ message: "Error al obtener servicios" });
  }
};

const getServiceById = async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      "SELECT * FROM app_services WHERE id = $1",
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: "Servicio no encontrado" });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error("Error getting service:", error);
    res.status(500).json({ message: "Error al obtener servicio" });
  }
};

const createService = async (req, res) => {
  try {
    const { name, category, description, url } = req.body;

    if (!name || !category || !description) {
      return res.status(400).json({
        message: "Nombre, categoría y descripción son obligatorios",
      });
    }

    const result = await pool.query(
      `INSERT INTO app_services (name, category, description, url)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [name, category, description, url || null]
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error("Error creating service:", error);
    res.status(500).json({ message: "Error al crear servicio" });
  }
};

module.exports = {
  getServices,
  getServiceById,
  createService,
};