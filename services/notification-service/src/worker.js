const amqp = require('amqplib');

async function startWorker() {
  try {
    const connection = await amqp.connect(process.env.RABBITMQ_URL);
    const channel = await connection.createChannel();
    await channel.assertExchange('ead_events', 'topic', { durable: true });
    const queue = await channel.assertQueue('notifications_all_events', { durable: true });

    for (const event of ['PagamentoAprovado', 'VideoEnviado', 'AulaConcluida']) {
      await channel.bindQueue(queue.queue, 'ead_events', event);
    }

    channel.consume(queue.queue, (message) => {
      if (!message) return;
      console.log(`[EVENTO ${message.fields.routingKey}]`, message.content.toString());
      channel.ack(message);
    });
  } catch (error) {
    console.error('Worker não conseguiu conectar ao RabbitMQ:', error.message);
    setTimeout(startWorker, 5000);
  }
}

startWorker();
