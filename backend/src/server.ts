import { config } from "dotenv";
import express from "express";
import apiRoutes from "./api/index.js";

config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(express.json());

app.use("/api", apiRoutes);

app.listen(PORT, () => {
  console.log(`Server running on PORT:${PORT}`);
});
