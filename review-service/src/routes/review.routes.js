const express = require("express");
const router = express.Router();

const {
  createReview,
  getReviewsByService,
  getTopRankings,
} = require("../controllers/review.controller");

router.post("/", createReview);
router.get("/service/:serviceId", getReviewsByService);
router.get("/rankings/top", getTopRankings);

module.exports = router;