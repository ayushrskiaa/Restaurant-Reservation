import "dotenv/config";
import mongoose from "mongoose";
import Product from "../models/product.js";
const dishes = [
  [
    "Smoky BBQ Burger",
    325,
    "hero2.png",
    1,
    "Slow-roasted pulled pork, red cabbage slaw and smoky barbecue sauce.",
    4.9,
  ],
  [
    "Truffle Pomodoro",
    289,
    "dinner5.png",
    3,
    "Spaghetti tossed with basil, slow-cooked tomatoes and truffle oil.",
    4.8,
    true,
  ],
  [
    "Grilled Chicken Bowl",
    349,
    "about.png",
    2,
    "Charred chicken, sweet corn, cucumber, red cabbage and a lemon herb dressing.",
    4.9,
  ],
  [
    "Berry Cloud Cake",
    225,
    "dinner3.png",
    5,
    "Vanilla sponge, whipped mascarpone and fresh summer berries.",
    4.7,
    true,
  ],
  [
    "Peppercorn Steak",
    565,
    "dinner1.jpeg",
    3,
    "Flame-grilled steak with roasted baby potatoes and peppercorn jus.",
    4.9,
  ],
  [
    "Garden Vegetable Soup",
    195,
    "dinner4.png",
    4,
    "Seasonal vegetables simmered with herbs and olive oil.",
    4.6,
    true,
  ],
  [
    "Maple Pancakes",
    245,
    "hero1.png",
    5,
    "Fluffy pancakes with maple syrup and a pat of salted butter.",
    4.8,
  ],
  [
    "Chilli Butter Chicken",
    369,
    "whoweare.png",
    2,
    "Tandoori chicken in a velvety tomato and fenugreek gravy.",
    4.9,
  ],
];
export async function seed() {
  if (await Product.exists({})) return;
  await Product.insertMany(
    dishes.map(([title, price, file, index, description, , veg]) => ({
      title,
      price,
      image: "/" + file,
      category: ["", "Burgers", "Bowls", "Mains", "Soups", "Desserts"][index],
      description,
      veg: !!veg,
      featured: file === "about.png",
    })),
  );
}
if (process.argv.includes("--local-seed")) {
  if (
    !/^mongodb:\/\/(127\.0\.0\.1|localhost):\d+\/?$/.test(
      process.env.MONGO_URI || "",
    ) ||
    process.env.MONGO_DB !== "orderlytics_dev"
  )
    throw new Error(
      "Use a local MongoDB URI and orderlytics_dev database only.",
    );
  await mongoose.connect(process.env.MONGO_URI, {
    dbName: process.env.MONGO_DB,
  });
  try {
    await seed();
  } finally {
    await mongoose.disconnect();
  }
}
