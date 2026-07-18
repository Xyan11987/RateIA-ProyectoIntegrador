const axios = require("axios");
require("dotenv").config();

const {
  CACHE_KEYS,
  getCachedValue,
  setCachedValue,
  invalidateCache,
} = require("../config/redis");

const CATALOG_SERVICE_URL = process.env.CATALOG_SERVICE_URL;
const REVIEW_SERVICE_URL = process.env.REVIEW_SERVICE_URL;
const RECOMMENDATION_LAMBDA_URL = process.env.RECOMMENDATION_LAMBDA_URL;
const AUTH_SERVICE_URL = process.env.AUTH_SERVICE_URL || "http://127.0.0.1:3006";

const handleError = (error, res, serviceName) => {
  console.error(`Error en ${serviceName}:`, error.message);

  if (error.response) {
    return res.status(error.response.status).json(error.response.data);
  }

  return res.status(500).json({
    message: `Error al comunicarse con ${serviceName}`,
  });
};

// ==========================
// Catalog Service
// ==========================

const getServices = async (req, res) => {
  try {
    const cachedServices = await getCachedValue(CACHE_KEYS.services);

    if (cachedServices) {
      console.log("CACHE HIT /api/services");
      return res.json(cachedServices);
    }

    console.log("CACHE MISS /api/services");
    const response = await axios.get(`${CATALOG_SERVICE_URL}/services`);

    await setCachedValue(CACHE_KEYS.services, response.data);
    res.json(response.data);
  } catch (error) {
    handleError(error, res, "catalog-service");
  }
};

const getServiceById = async (req, res) => {
  try {
    const { id } = req.params;

    const response = await axios.get(`${CATALOG_SERVICE_URL}/services/${id}`);
    res.json(response.data);
  } catch (error) {
    handleError(error, res, "catalog-service");
  }
};

const createService = async (req, res) => {
  try {
    const response = await axios.post(
      `${CATALOG_SERVICE_URL}/services`,
      req.body
    );

    await invalidateCache(CACHE_KEYS.services, CACHE_KEYS.rankings);
    res.status(201).json(response.data);
  } catch (error) {
    handleError(error, res, "catalog-service");
  }
};

// ==========================
// Review Service
// ==========================

const createReview = async (req, res) => {
  try {
    const response = await axios.post(
      `${REVIEW_SERVICE_URL}/reviews`,
      req.body
    );

    await invalidateCache(CACHE_KEYS.rankings, CACHE_KEYS.services);
    res.status(201).json(response.data);
  } catch (error) {
    handleError(error, res, "review-service");
  }
};

const getReviewsByService = async (req, res) => {
  try {
    const { serviceId } = req.params;

    const response = await axios.get(
      `${REVIEW_SERVICE_URL}/reviews/service/${serviceId}`
    );

    res.json(response.data);
  } catch (error) {
    handleError(error, res, "review-service");
  }
};

const getTopRankings = async (req, res) => {
  try {
    const cachedRankings = await getCachedValue(CACHE_KEYS.rankings);

    if (cachedRankings) {
      console.log("CACHE HIT /api/rankings/top");
      return res.json(cachedRankings);
    }

    console.log("CACHE MISS /api/rankings/top");
    const response = await axios.get(
      `${REVIEW_SERVICE_URL}/reviews/rankings/top`
    );

    await setCachedValue(CACHE_KEYS.rankings, response.data);
    res.json(response.data);
  } catch (error) {
    handleError(error, res, "review-service");
  }
};

// ==========================
// Recommendation Lambda
// ==========================

const searchRecommendations = async (req, res) => {
  try {
    const response = await axios.post(
      `${RECOMMENDATION_LAMBDA_URL}/recommendations/search`,
      req.body
    );

    res.json(response.data);
  } catch (error) {
    handleError(error, res, "recommendation-lambda");
  }
};

// ==========================
// Auth Service
// ==========================

const register = async (req, res) => {
  try {
    const response = await axios.post(`${AUTH_SERVICE_URL}/auth/register`, req.body);
    res.status(201).json(response.data);
  } catch (error) {
    handleError(error, res, "auth-service");
  }
};

const login = async (req, res) => {
  try {
    const response = await axios.post(`${AUTH_SERVICE_URL}/auth/login`, req.body);
    res.json(response.data);
  } catch (error) {
    handleError(error, res, "auth-service");
  }
};

module.exports = {
  register,
  login,
  getServices,
  getServiceById,
  createService,
  createReview,
  getReviewsByService,
  getTopRankings,
  searchRecommendations,
};
