import cors from "cors";
import "dotenv/config";
import express from "express";
import helmet from "helmet";
import { createHealthResponse, readPort } from "@ephramed/utilities";

const app = express();
const port = readPort(process.env.NOTIFICATION_SERVICE_PORT, 4005);

app.use(helmet());
app.use(cors());
app.use(express.json());

app.get("/health", (_request, response) => {
  response.json(createHealthResponse("notification-service"));
});

app.post("/send", (_request, response) => {
  response.status(501).json({ message: "Notification sending implementation pending" });
});

app.listen(port, () => {
  console.log(`notification-service listening on ${port}`);
});
