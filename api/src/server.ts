import { config } from "dotenv";
import express, { type Request, type Response } from "express";

config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(express.json());

app.get("/", (req: Request, res: Response) => {
  res.json({ name: "Divyansh" });
});

app.get("/test", (req, res) => {
  res.send("Test route created in express api");
});

app.listen(PORT, () => {
  console.log(`Server running on PORT:${PORT}`);
});
