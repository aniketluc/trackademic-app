import cors from "cors";
import { config } from "dotenv";
import express from "express";
import helmet from "helmet";
import { createServer } from "http";
import { Server } from "socket.io";
import apiRoutes from "./api/index.js";
import { initializeSocketIO } from "./api/messages/socket.js";
import { connectRedis } from "./utils/redis.js";
config();

process.on("uncaughtException", (err) => {
  console.error("UNCAUGHT EXCEPTION! Shutting down...");
  console.error(err.name, err.message, err.stack);
  process.exit(1);
});

process.on("unhandledRejection", (err: any) => {
  console.error("UNHANDLED REJECTION! Shutting down...");
  console.error(err?.name, err?.message, err?.stack);
  process.exit(1);
});

const allowedOrigins = [
  "https://web-536945476468.us-central1.run.app",
  "https://admin-536945476468.us-central1.run.app",
  "http://localhost:5173",
  "http://localhost:5174",
];

const app = express();

app.use(helmet());

const server = createServer(app);
const io = new Server(server, {
  cors: {
    origin: allowedOrigins,
    credentials: true,
  },
});

app.use(
  cors({
    origin: allowedOrigins,
    credentials: true, // allow cookies
  }),
);

const PORT = process.env.PORT || 5000;

app.use(express.json());

// Request logger
app.use((req, res, next) => {
  console.log(`${req.method} ${req.url}`);
  next();
});

// Block common bot probes (WordPress etc.)
app.use((req, res, next) => {
  if (
    req.url.match(
      /\/(wp-includes|xmlrpc\.php|wp-admin|wp-content|wp-login\.php)/i,
    )
  ) {
    console.log(`[BOT BLOCKED] ${req.method} ${req.url}`);
    return res.status(404).json({
      status: "fail",
      message: "Not Found",
    });
  }
  next();
});

app.use("/api", apiRoutes);
app.use((req, res) => {
  console.log(`404 - Not Found: ${req.method} ${req.url}`);
  res.status(404).json({
    status: "fail",
    message: `Can't find ${req.originalUrl} on this server!`,
  });
});

// Global Error Handler
app.use((err: any, req: any, res: any, next: any) => {
  console.error("Global Error Handler:", err);

  if (err.name === "MulterError") {
    if (err.code === "LIMIT_FILE_SIZE") {
      return res.status(400).json({
        message: "File size is too large. Max limit is 10MB.",
        error: err.code,
      });
    }
    return res.status(400).json({
      message: `Upload error: ${err.message}`,
      error: err.code,
    });
  }

  res.status(err.status || 500).json({
    message: err.message || "Internal Server Error",
    error: process.env.NODE_ENV === "development" ? err : {},
  });
});

// Initialize Socket.IO
initializeSocketIO(io);

// Initialize Redis
connectRedis().catch((err) => {
  console.error("Failed to connect to Redis", err);
});

server.listen(PORT, () => {
  console.log(`Server running on PORT:${PORT}`);
  console.log(`Socket.IO server initialized`);
});
