require("dotenv").config();
const amqp = require("amqplib");
const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const cors = require("cors");

const app = express();
app.use(cors());

const server = http.createServer(app);
const io = new Server(server, {
    cors: {
        origin: "*",
        methods: ["GET", "POST"],
    },
});

const QUEUE_NAME = "event_messages";
const RABBITMQ_URL = process.env.RABBITMQ_URL || "amqp://localhost";

async function startConsumer() {
    try {
        const connection = await amqp.connect(RABBITMQ_URL);
        const channel = await connection.createChannel();

        await channel.assertQueue(QUEUE_NAME, {
            durable: true,
        });

        console.log(`Waiting for messages in queue: ${QUEUE_NAME}`);

        channel.consume(QUEUE_NAME, (msg) => {
            if (msg !== null) {
                const content = JSON.parse(msg.content.toString());
                console.log("Received:", content);

                io.emit("speaker_live_message", content);

                channel.ack(msg);
            }
        });
    } catch (error) {
        console.error("Error connecting to RabbitMQ:", error);
        setTimeout(startConsumer, 5000);
    }
}

io.on("connection", (socket) => {
    console.log("a user connected");

    socket.on("disconnect", () => {
        console.log("user disconnected");
    });
});

startConsumer();

const PORT = 3000;
server.listen(PORT, () => {
    console.log(`listening on *:${PORT}`);
});
