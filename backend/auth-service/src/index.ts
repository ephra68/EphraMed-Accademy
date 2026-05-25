import cors from "cors";
import "dotenv/config";
import express from "express";
import helmet from "helmet";
import { z } from "zod";
import { createHealthResponse, readPort } from "@ephramed/utilities";

const app = express();
const port = readPort(process.env.AUTH_SERVICE_PORT, 4001);

app.use(helmet());
app.use(cors());
app.use(express.json());

app.get("/health", (_request, response) => {
  response.json(createHealthResponse("auth-service"));
});

const registerSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(8),
  role: z.enum(["student", "teacher"]).default("student")
});

app.post("/register", (request, response) => {
  const parsed = registerSchema.safeParse(request.body);

  if (!parsed.success) {
    return response.status(400).json({ errors: parsed.error.flatten() });
  }

  return response.status(201).json({
    message: "Registration endpoint scaffolded",
    user: {
      name: parsed.data.name,
      email: parsed.data.email,
      role: parsed.data.role
    }
  });
});

app.post("/login", (_request, response) => {
  response.status(501).json({ message: "Login implementation pending" });
});

app.listen(port, () => {
  console.log(`auth-service listening on ${port}`);
});
