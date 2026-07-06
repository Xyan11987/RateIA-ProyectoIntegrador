const amqp = require("amqplib");
const pool = require("./db");
require("dotenv").config();

const queueName = process.env.QUEUE_NAME || "review_created";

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

  await pool.query(
    `UPDATE app_services
     SET average_rating = $1,
         total_reviews = $2
     WHERE id = $3`,
    [averageRating, totalReviews, serviceId]
  );

  await pool.query(
    `INSERT INTO system_logs (service_name, action, description)
     VALUES ($1, $2, $3)`,
    [
      "ranking-worker",
      "UPDATE_RANKING",
      `Se actualizó el ranking del servicio ${serviceId}. Promedio: ${averageRating}, total reseñas: ${totalReviews}`,
    ]
  );

  console.log(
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

    console.log(`Ranking Worker escuchando cola: ${queueName}`);

    channel.consume(
      queueName,
      async (message) => {
        if (message !== null) {
          try {
            const content = JSON.parse(message.content.toString());

            console.log("Mensaje recibido:", content);

            if (content.event === "review.created" && content.serviceId) {
              await updateServiceRanking(content.serviceId);
            }

            channel.ack(message);
          } catch (error) {
            console.error("Error procesando mensaje:", error.message);

            channel.nack(message, false, false);
          }
        }
      },
      {
        noAck: false,
      }
    );
  } catch (error) {
    console.error("Error iniciando worker:", error.message);
  }
};

startWorker();