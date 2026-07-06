const amqp = require("amqplib");
require("dotenv").config();

const publishReviewCreated = async (message) => {
  let connection;

  try {
    connection = await amqp.connect(process.env.RABBITMQ_URL);
    const channel = await connection.createChannel();

    const queueName = process.env.QUEUE_NAME || "review_created";

    await channel.assertQueue(queueName, {
      durable: true,
    });

    channel.sendToQueue(
      queueName,
      Buffer.from(JSON.stringify(message)),
      {
        persistent: true,
      }
    );

    console.log("Mensaje enviado a RabbitMQ:", message);

    await channel.close();
  } catch (error) {
    console.error("Error enviando mensaje a RabbitMQ:", error.message);
  } finally {
    if (connection) {
      await connection.close();
    }
  }
};

module.exports = {
  publishReviewCreated,
};