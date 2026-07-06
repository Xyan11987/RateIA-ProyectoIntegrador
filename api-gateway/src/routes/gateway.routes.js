const express = require("express");
const router = express.Router();

const {
  getServices,
  getServiceById,
  createService,
  createReview,
  getReviewsByService,
  getTopRankings,
  searchRecommendations,
} = require("../controllers/gateway.controller");

router.get("/services", getServices);
router.get("/services/:id", getServiceById);
router.post("/services", createService);

router.post("/reviews", createReview);
router.get("/reviews/service/:serviceId", getReviewsByService);
router.get("/rankings/top", getTopRankings);

router.post("/recommendations/search", searchRecommendations);

module.exports = router;