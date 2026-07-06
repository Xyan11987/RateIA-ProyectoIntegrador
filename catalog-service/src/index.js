const express = require("express");
const cors = require("cors");
require("dotenv").config();

const serviceRoutes = require("./routes/service.routes");

const app = express();

app.use(cors());
app.use(express.json());

app.get("/health", (req, res) => {
  res.json({
    status: "ok",
    service: "catalog-service",
  });
});

app.use("/services", serviceRoutes);

const PORT = process.env.PORT || 3002;

app.listen(PORT, () => {
  console.log(`Catalog Service running on port ${PORT}`);
});