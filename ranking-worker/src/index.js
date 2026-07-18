const amqp = require("amqplib");
const pool = require("./db");
const logger = require("./logger");
require("dotenv").config();

const queueName = process.env.QUEUE_NAME || "review_created";
const CATALOG_SERVICE_URL = process.env.CATALOG_SERVICE_URL || "http://127.0.0.1:3002";

const updateServiceRanking = async (serviceId) => {
  const result = await pool.query(
    `SELECT 
        COALESCE(AVG(rating), 0) AS average_rating,
        COUNT(*) AS total_reviews
     FROM reviews
     WHERE service_id = $1`,
    [serviceId]
  );

  const averageRating = Number(result.rows[0].average_rating).toFixed(2);
  const totalReviews = Number(result.rows[0].total_reviews);

  // Desacoplamiento: Actualizar catálogo por HTTP PATCH en lugar de SQL directo
  const catalogUrl = `${CATALOG_SERVICE_URL}/services/${serviceId}/stats`;
  try {
    const patchRes = await fetch(catalogUrl, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        averageRating: Number(averageRating),
        totalReviews: Number(totalReviews),
      }),
    });

    if (!patchRes.ok) {
      throw new Error(`Catalog-service devolvió código de error: ${patchRes.status}`);
    }
  } catch (err) {
    logger.error(`Error al actualizar el catálogo del servicio ${serviceId}:`, err);
    throw err;
  }

  logger.info(
    `Ranking actualizado para serviceId=${serviceId}. Promedio=${averageRating}, total=${totalReviews}`
  );
};

const startWorker = async () => {
  try {
    const connection = await amqp.connect(process.env.RABBITMQ_URL);
    const channel = await connection.createChannel();

    await channel.assertQueue(queueName, {
      durable: true,
    });

    logger.info(`Ranking Worker escuchando cola: ${queueName}`);

    channel.consume(
      queueName,
      async (message) => {
        if (message !== null) {
          try {
            const content = JSON.parse(message.content.toString());

            logger.info("Mensaje recibido: " + JSON.stringify(content));

            if (content.event === "review.created" && content.serviceId) {
              await updateServiceRanking(content.serviceId);
            }

            channel.ack(message);
          } catch (error) {
            logger.error("Error procesando mensaje:", error);

            // Reencolar el mensaje temporalmente si es un fallo transitorio
            channel.nack(message, false, true);
          }
        }
      },
      {
        noAck: false,
      }
    );
  } catch (error) {
    logger.error("Error iniciando worker:", error);
  }
};

startWorker();