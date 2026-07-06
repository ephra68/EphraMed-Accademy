import cors from "cors";
import "dotenv/config";
import express from "express";
import rateLimit from "express-rate-limit";
import helmet from "helmet";
import { createProxyMiddleware } from "http-proxy-middleware";
import { createHealthResponse, readPort } from "@ephramed/utilities";

const app = express();
const port = readPort(process.env.API_GATEWAY_PORT, 4000);

app.use(helmet());
app.use(cors());
app.use(express.json({ limit: "1mb" }));
app.use(
  rateLimit({
    windowMs: 60_000,
    limit: 120
  })
);

app.get("/health", (_request, response) => {
  response.json(createHealthResponse("api-gateway"));
});

const routes = [
  { path: "/auth", target: process.env.AUTH_SERVICE_URL },
  { path: "/quiz", target: process.env.QUIZ_SERVICE_URL },
  { path: "/courses", target: process.env.COURSE_SERVICE_URL },
  { path: "/ai", target: process.env.AI_SERVICE_URL },
  { path: "/notifications", target: process.env.NOTIFICATION_SERVICE_URL },
  { path: "/admin", target: process.env.ADMIN_SERVICE_URL }
];

for (const route of routes) {
  if (!route.target) {
    continue;
  }

  app.use(
    route.path,
    createProxyMiddleware({
      target: route.target,
      changeOrigin: true,
      pathRewrite: { [`^${route.path}`]: "" }
    })
  );
}

app.listen(port, () => {
  console.log(`api-gateway listening on ${port}`);
});
