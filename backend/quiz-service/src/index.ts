import cors from "cors";
import "dotenv/config";
import express from "express";
import helmet from "helmet";
import { createHealthResponse, readPort } from "@ephramed/utilities";

const app = express();
const port = readPort(process.env.QUIZ_SERVICE_PORT, 4002);

app.use(helmet());
app.use(cors());
app.use(express.json());

app.get("/health", (_request, response) => {
  response.json(createHealthResponse("quiz-service"));
});

app.get("/quizzes", (_request, response) => {
  response.json({ quizzes: [] });
});

app.post("/submit-quiz", (_request, response) => {
  response.status(501).json({ message: "Quiz submission implementation pending" });
});

app.listen(port, () => {
  console.log(`quiz-service listening on ${port}`);
});
