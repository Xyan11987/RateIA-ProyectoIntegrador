const jwt = require("jsonwebtoken");
require("dotenv").config();

const JWT_SECRET = process.env.JWT_SECRET || "rateia_super_secret_jwt_key";

const authenticateToken = (req, res, next) => {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1];

  if (!token) {
    return res.status(401).json({
      message: "Acceso denegado. No se proporcionó un token de autenticación.",
    });
  }

  try {
    const verified = jwt.verify(token, JWT_SECRET);
    req.user = verified;
    next();
  } catch (error) {
    return res.status(403).json({
      message: "Token inválido o expirado.",
    });
  }
};

const authorizeRole = (requiredRole) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        message: "No autenticado.",
      });
    }

    if (req.user.role !== requiredRole) {
      return res.status(403).json({
        message: `Acceso prohibido. Se requiere el rol: ${requiredRole}`,
      });
    }

    next();
  };
};

module.exports = {
  authenticateToken,
  authorizeRole,
};
