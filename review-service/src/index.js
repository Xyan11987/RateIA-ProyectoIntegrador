const express = require("express");
const cors = require("cors");
require("dotenv").config();

const reviewRoutes = require("./routes/review.routes");

const app = express();

app.use(cors());
app.use(express.json());

app.get("/health", (req, res) => {
  res.json({
    status: "ok",
    service: "review-service",
  });
});

app.use("/reviews", reviewRoutes);

const PORT = process.env.PORT || 3003;

app.listen(PORT, () => {
  console.log(`Review Service running on port ${PORT}`);
});