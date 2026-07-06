const pool = require("../db");
const { publishReviewCreated } = require("../queue");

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

    const serviceResult = await pool.query(
      "SELECT id, name FROM app_services WHERE id = $1",
      [serviceId]
    );

    if (serviceResult.rows.length === 0) {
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
    console.error("Error creating review:", error);
    res.status(500).json({
      message: "Error al crear reseña",
    });
  }
};

const getReviewsByService = async (req, res) => {
  try {
    const { serviceId } = req.params;

    const result = await pool.query(
      `SELECT 
          r.id,
          r.service_id,
          s.name AS service_name,
          r.user_name,
          r.rating,
          r.comment,
          r.created_at
       FROM reviews r
       INNER JOIN app_services s ON s.id = r.service_id
       WHERE r.service_id = $1
       ORDER BY r.created_at DESC`,
      [serviceId]
    );

    res.json(result.rows);
  } catch (error) {
    console.error("Error getting reviews:", error);
    res.status(500).json({
      message: "Error al obtener reseñas",
    });
  }
};

const getTopRankings = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT 
          id,
          name,
          category,
          description,
          url,
          average_rating,
          total_reviews
       FROM app_services
       ORDER BY average_rating DESC, total_reviews DESC, name ASC
       LIMIT 10`
    );

    res.json(result.rows);
  } catch (error) {
    console.error("Error getting rankings:", error);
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