const express = require("express");
const cors = require("cors");
const morgan = require("morgan");
const swaggerUi = require("swagger-ui-express");
require("dotenv").config();

const gatewayRoutes = require("./routes/gateway.routes");
const swaggerSpec = require("./config/swagger");

const app = express();

app.use(cors());
app.use(express.json());
app.use(morgan("dev"));

app.use("/docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));

app.get("/health", (req, res) => {
  res.json({
    status: "ok",
    service: "api-gateway",
    message: "API Gateway funcionando correctamente",
  });
});

app.use("/api", gatewayRoutes);

app.use((req, res) => {
  res.status(404).json({
    message: "Ruta no encontrada en API Gateway",
  });
});

const PORT = process.env.PORT || 3001;

app.listen(PORT, () => {
  console.log(`API Gateway running on port ${PORT}`);
});
