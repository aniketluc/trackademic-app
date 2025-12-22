import cors from "cors";
import { config } from "dotenv";
import express from "express";
import apiRoutes from "./api/index.js";

config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(
  cors({
    origin: "http://localhost:5173",
    credentials: true, // allow cookies
  })
);

app.use(express.json());

app.use("/api", apiRoutes);

app.listen(PORT, () => {
  console.log(`Server running on PORT:${PORT}`);
});
