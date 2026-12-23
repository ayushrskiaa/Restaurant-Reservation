import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import { login, loginLimit, logout } from "./src/auth.js";
import { connect } from "./src/db.js";
import orders from "./src/orders/routes.js";
import catalog from "./src/catalog/routes.js";
import reservations from "./src/reservations/routes.js";
import chat from "./src/chat/routes.js";

const app = express();
if (process.env.TRUST_PROXY_HOPS)
  app.set("trust proxy", Number(process.env.TRUST_PROXY_HOPS));
const origins = [
  process.env.FRONTEND_URL_LOCAL,
  process.env.FRONTEND_URL_PROD,
  process.env.FRONTEND_URL_VERCEL,
  process.env.FRONTEND_URL_RENDER,
].filter(Boolean);
app.use(
  helmet(),
  cors({ origin: origins }),
  express.json({
    limit: "128kb",
    verify(req, res, buf) {
      if (req.path === "/api/v1/orders/webhook") req.rawBody = buf;
    },
  }),
);
app.get("/", (_req, res) =>
  res.json({ success: true, service: "Orderlytics" }),
);
app.use(
  "/api/v1",
  rateLimit({
    windowMs: 60000,
    limit: 120,
    message: { message: "Please try again in one minute." },
  }),
  async (req, res, next) => {
    res.set("Cache-Control", "no-store");
    try {
      await connect();
    } catch {
      return res
        .status(503)
        .json({ message: "Database unavailable. Please retry shortly." });
    }
    next();
  },
);
app.post("/api/v1/staff/login", loginLimit, login);
app.post("/api/v1/staff/logout", logout);
app.use("/api/v1/products", catalog);
app.use("/api/v1/orders", orders);
app.use(["/api/v1/reservations", "/api/v1/reservation"], reservations);
app.use("/api/v1/chatbot", chat);
app.use((_req, res) =>
  res.status(404).json({ message: "Endpoint not found." }),
);
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  if (
    err.name === "ValidationError" ||
    err.name === "CastError" ||
    err.name === "MulterError"
  )
    return res
      .status(400)
      .json({ message: "Check the submitted fields or file size." });
  if (err.type === "entity.parse.failed")
    return res.status(400).json({ message: "Invalid JSON." });
  const status = err.status || err.statusCode;
  if (Number.isInteger(status) && status >= 400 && status < 500)
    return res.status(status).json({ message: err.message });
  console.error("API failure", req.method, err.name, err.code);
  res
    .status([502, 503].includes(status) ? status : 500)
    .json({ message: "Service unavailable. Please try again." });
});
export default app;
