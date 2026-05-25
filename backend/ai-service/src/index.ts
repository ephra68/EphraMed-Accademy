import cors from "cors";
import "dotenv/config";
import express from "express";
import helmet from "helmet";
import { createHealthResponse, readPort } from "@ephramed/utilities";

const app = express();
const port = readPort(process.env.AI_SERVICE_PORT, 4004);

app.use(helmet());
app.use(cors());
app.use(express.json({ limit: "2mb" }));

app.get("/health", (_request, response) => {
  response.json(createHealthResponse("ai-service"));
});

app.post("/chat", (_request, response) => {
  response.status(501).json({ message: "AI chat implementation pending" });
});

app.post("/generate-quiz", (_request, response) => {
  response.status(501).json({ message: "AI quiz generation implementation pending" });
});

app.listen(port, () => {
  console.log(`ai-service listening on ${port}`);
});
