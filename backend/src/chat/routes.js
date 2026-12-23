import { Router } from "express";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { rateLimit } from "express-rate-limit";
const router = Router();
router.post(
  "/chat",
  rateLimit({ windowMs: 60000, limit: 10 }),
  async (req, res) => {
    const message = req.body?.message;
    if (typeof message !== "string" || !message.trim() || message.length > 500)
      return res
        .status(400)
        .json({ message: "Enter a question under 500 characters." });
    if (!process.env.GEMINI_API_KEY || !process.env.GEMINI_MODEL)
      return res
        .status(503)
        .json({ message: "Chat is currently unavailable." });
    const model = new GoogleGenerativeAI(
      process.env.GEMINI_API_KEY,
    ).getGenerativeModel({
      model: process.env.GEMINI_MODEL,
      systemInstruction:
        "Help Orderlytics customers use Menu, Cart, Book a table and My orders. Be concise. You cannot view orders or confirm actions. Never invent prices, allergens, ingredients or availability. Do not ask for personal information.",
      generationConfig: { maxOutputTokens: 350 },
    });
    const result = await model.generateContent(message, { timeout: 10000 });
    res.json({ message: result.response.text() });
  },
);
export default router;
