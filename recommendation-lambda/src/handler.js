const { getRecommendations } = require("./recommender");

const buildResponse = (statusCode, body) => {
  return {
    statusCode,
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Headers": "Content-Type",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
    },
    body: JSON.stringify(body),
  };
};

module.exports.recommend = async (event) => {
  try {
    const body = typeof event.body === "string"
      ? JSON.parse(event.body)
      : event.body || {};
    const { problem } = body;

    if (typeof problem !== "string" || problem.trim().length < 5) {
      return buildResponse(400, {
        message: "Debe enviar un problema con al menos 5 caracteres.",
      });
    }

    const normalizedProblem = problem.trim();
    const recommendations = getRecommendations(normalizedProblem);

    return buildResponse(200, {
      source: "recommendation-lambda",
      problem: normalizedProblem,
      recommendations,
    });
  } catch (error) {
    console.error("Error in recommendation lambda:", error);

    return buildResponse(500, {
      message: "Error al generar recomendaciones.",
    });
  }
};
