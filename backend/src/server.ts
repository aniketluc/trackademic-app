import cors from "cors";
import { config } from "dotenv";
import express from "express";
import { createServer } from "http";
import apiRoutes from "./api/index.js";
import { initSocket } from "./utils/socket.js";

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

const app = express();
const PORT = process.env.PORT || 5000;

app.use(
  cors({
    origin: "http://localhost:5173",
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

const httpServer = createServer(app);
initSocket(httpServer);

httpServer.on("error", (err) => {
  console.error("HTTP Server Error:", err);
});

httpServer.listen(PORT, () => {
  console.log(`Server running on PORT:${PORT}`);
});
