const express = require("express");
const router = express.Router();

const {
  register,
  login,
  getServices,
  getServiceById,
  createService,
  createReview,
  getReviewsByService,
  getTopRankings,
  searchRecommendations,
} = require("../controllers/gateway.controller");

const { authenticateToken, authorizeRole } = require("../middleware/auth");

// Rutas de Autenticación
router.post("/auth/register", register);
router.post("/auth/login", login);

// Rutas de Catálogo (servicios)
router.get("/services", getServices);
router.get("/services/:id", getServiceById);
router.post("/services", authenticateToken, authorizeRole("ADMIN"), createService);

// Rutas de Reseñas
router.post("/reviews", authenticateToken, createReview);
router.get("/reviews/service/:serviceId", getReviewsByService);
router.get("/rankings/top", getTopRankings);

// Rutas de Recomendaciones
router.post("/recommendations/search", searchRecommendations);

module.exports = router;