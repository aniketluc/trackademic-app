import cors from "cors";
import { config } from "dotenv";
import express from "express";
import helmet from "helmet";
import { createServer } from "http";
import { Server } from "socket.io";
import apiRoutes from "./api/index.js";
import { initializeSocketIO } from "./api/messages/socket.js";

config();

process.on("uncaughtException", (err) => {
  console.error("UNCAUGHT EXCEPTION! 💥 Shutting down...");
  console.error(err.name, err.message, err.stack);
  process.exit(1);
});

process.on("unhandledRejection", (err: any) => {
  console.error("UNHANDLED REJECTION! 💥 Shutting down...");
  console.error(err?.name, err?.message, err?.stack);
  process.exit(1);
});

const allowedOrigins = ["http://localhost:5173", "http://localhost:5174", "http://localhost:5175"];

const app = express();

// Set security HTTP headers
app.use(helmet());

const server = createServer(app);
const io = new Server(server, {
  cors: {
    origin: allowedOrigins,
    credentials: true,
  },
});

const PORT = process.env.PORT || 5000;

app.use(
  cors({
    origin: allowedOrigins,
    credentials: true, // allow cookies
  })
);

app.use(express.json());

// Request logger
app.use((req, res, next) => {
  console.log(`${req.method} ${req.url}`);
  next();
});

app.use("/api", apiRoutes);

// Initialize Socket.IO
initializeSocketIO(io);

server.listen(PORT, () => {
  console.log(`Server running on PORT:${PORT}`);
  console.log(`Socket.IO server initialized`);
});
