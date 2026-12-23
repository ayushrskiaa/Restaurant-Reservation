import { randomBytes, createHash, timingSafeEqual } from "node:crypto";
import mongoose from "mongoose";
import { rateLimit } from "express-rate-limit";
const Session = mongoose.model(
  "StaffSession",
  new mongoose.Schema({
    digest: { type: String, unique: true },
    expiresAt: { type: Date, expires: 0 },
  }),
);
const hash = (value) => createHash("sha256").update(value).digest();
const token = (req) =>
  req.headers.authorization?.match(/^Bearer ([a-f0-9]{64})$/)?.[1];
export const loginLimit = rateLimit({
  windowMs: 900000,
  limit: 10,
  skipSuccessfulRequests: true,
  message: { message: "Too many attempts. Try again in 15 minutes." },
});
export async function login(req, res) {
  const password = process.env.STAFF_PASSWORD;
  if (!password || password.length < 16)
    return res.status(503).json({ message: "Staff access is not configured." });
  if (
    typeof req.body?.password !== "string" ||
    !timingSafeEqual(hash(req.body.password), hash(password))
  )
    return res.status(401).json({ message: "Invalid staff credentials." });
  const value = randomBytes(32).toString("hex");
  await Session.create({
    digest: hash(value).toString("hex"),
    expiresAt: new Date(Date.now() + 8 * 3600000),
  });
  res.json({ token: value });
}
export async function requireStaff(req, res, next) {
  const value = token(req);
  if (
    !value ||
    !(await Session.exists({
      digest: hash(value).toString("hex"),
      expiresAt: { $gt: new Date() },
    }))
  )
    return res
      .status(401)
      .json({ message: "Sign in to access the staff dashboard." });
  next();
}
export async function logout(req, res) {
  if (token(req))
    await Session.deleteOne({ digest: hash(token(req)).toString("hex") });
  res.sendStatus(204);
}
