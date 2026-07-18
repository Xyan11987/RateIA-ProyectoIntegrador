const pool = require("../db");
const { publishReviewCreated } = require("../queue");
const logger = require("../config/logger");

const CATALOG_SERVICE_URL = process.env.CATALOG_SERVICE_URL || "http://127.0.0.1:3002";

const createReview = async (req, res) => {
  try {
    const { serviceId, userName, rating, comment } = req.body;

    if (!serviceId || !userName || !rating) {
      return res.status(400).json({
        message: "serviceId, userName y rating son obligatorios",
      });
    }

    if (rating < 1 || rating > 5) {
      return res.status(400).json({
        message: "La calificación debe estar entre 1 y 5",
      });
    }

    // Desacoplamiento: Verificar si el servicio existe mediante HTTP en lugar de consulta directa SQL
    const catalogUrl = `${CATALOG_SERVICE_URL}/services/${serviceId}`;
    let serviceExists = false;
    try {
      const catRes = await fetch(catalogUrl);
      if (catRes.status === 200) {
        serviceExists = true;
      }
    } catch (err) {
      logger.error("Error de conexion con catalog-service:", err);
      return res.status(500).json({
        message: "Error al verificar el servicio en catalog-service",
      });
    }

    if (!serviceExists) {
      return res.status(404).json({
        message: "El servicio o app no existe",
      });
    }

    const result = await pool.query(
      `INSERT INTO reviews (service_id, user_name, rating, comment)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [serviceId, userName, rating, comment || null]
    );

    const review = result.rows[0];

    await publishReviewCreated({
      event: "review.created",
      serviceId: Number(serviceId),
      rating: Number(rating),
      reviewId: review.id,
    });

    res.status(201).json({
      message: "Reseña creada correctamente",
      review,
    });
  } catch (error) {
    logger.error("Error creating review:", error);
    res.status(500).json({
      message: "Error al crear reseña",
    });
  }
};

const getReviewsByService = async (req, res) => {
  try {
    const { serviceId } = req.params;

    // Desacoplamiento: Obtener el nombre del servicio desde catalog-service mediante HTTP
    const catalogUrl = `${CATALOG_SERVICE_URL}/services/${serviceId}`;
    let serviceName = "Servicio";
    try {
      const catRes = await fetch(catalogUrl);
      if (catRes.status === 200) {
        const serviceData = await catRes.json();
        serviceName = serviceData.name;
      }
    } catch (err) {
      logger.error("Error de conexion con catalog-service:", err);
      return res.status(500).json({
        message: "Error al obtener detalles del servicio desde catalog-service",
      });
    }

    // Consulta local a la base de datos de reviews
    const result = await pool.query(
      `SELECT 
          id,
          service_id,
          user_name,
          rating,
          comment,
          created_at
       FROM reviews
       WHERE service_id = $1
       ORDER BY created_at DESC`,
      [serviceId]
    );

    // Formatear respuesta inyectando el nombre del servicio
    const formattedReviews = result.rows.map((row) => ({
      id: row.id,
      service_id: row.service_id,
      service_name: serviceName,
      user_name: row.user_name,
      rating: row.rating,
      comment: row.comment,
      created_at: row.created_at,
    }));

    res.json(formattedReviews);
  } catch (error) {
    logger.error("Error getting reviews:", error);
    res.status(500).json({
      message: "Error al obtener reseñas",
    });
  }
};

const getTopRankings = async (req, res) => {
  try {
    // Desacoplamiento: Obtener el ranking consultando el catálogo mediante HTTP
    const catalogUrl = `${CATALOG_SERVICE_URL}/services`;
    const catRes = await fetch(catalogUrl);

    if (!catRes.ok) {
      throw new Error(`Catalog service responded with status ${catRes.status}`);
    }

    const services = await catRes.json();
    // Las apps ya vienen ordenadas por rating desc, limitamos a las 10 mejores
    const topRankings = services.slice(0, 10);

    res.json(topRankings);
  } catch (error) {
    logger.error("Error getting rankings:", error);
    res.status(500).json({
      message: "Error al obtener ranking",
    });
  }
};

module.exports = {
  createReview,
  getReviewsByService,
  getTopRankings,
};