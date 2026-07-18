const express = require("express");
const router = express.Router();

const {
  getServices,
  getServiceById,
  createService,
  updateServiceStats,
} = require("../controllers/service.controller");

router.get("/", getServices);
router.get("/:id", getServiceById);
router.post("/", createService);
router.patch("/:id/stats", updateServiceStats);

module.exports = router;