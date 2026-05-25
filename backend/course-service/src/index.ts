import cors from "cors";
import "dotenv/config";
import express from "express";
import helmet from "helmet";
import { createHealthResponse, readPort } from "@ephramed/utilities";

const app = express();
const port = readPort(process.env.COURSE_SERVICE_PORT, 4003);

app.use(helmet());
app.use(cors());
app.use(express.json());

app.get("/health", (_request, response) => {
  response.json(createHealthResponse("course-service"));
});

app.get("/courses", (_request, response) => {
  response.json({ courses: [] });
});

app.post("/upload", (_request, response) => {
  response.status(501).json({ message: "Course upload implementation pending" });
});

app.listen(port, () => {
  console.log(`course-service listening on ${port}`);
});
