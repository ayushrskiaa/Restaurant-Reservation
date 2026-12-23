import { Router } from "express";
import multer from "multer";
import { v2 as cloud } from "cloudinary";
import Product from "../../models/product.js";
import { requireStaff } from "../auth.js";
const router = Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
});
router.get("/", async (req, res) => {
  const products = await Product.find({ available: { $ne: false } })
    .select("-public_id")
    .sort({ featured: -1, _id: 1 })
    .lean();
  res.json({ success: true, products });
});
router.use(requireStaff);
router.get("/manage", async (req, res) =>
  res.json({ products: await Product.find().lean() }),
);
router.post("/upload", upload.single("image"), async (req, res) => {
  if (
    !req.file ||
    !["image/png", "image/jpeg", "image/webp"].includes(req.file.mimetype)
  )
    return res
      .status(400)
      .json({ message: "Choose a PNG, JPEG or WebP image." });
  cloud.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  });
  const result = await new Promise((resolve, reject) =>
    cloud.uploader
      .upload_stream(
        {
          folder: "restaurant_products",
          resource_type: "image",
          allowed_formats: ["jpg", "png", "webp"],
        },
        (err, data) => (err ? reject(err) : resolve(data)),
      )
      .end(req.file.buffer),
  );
  res.json({ url: result.secure_url, public_id: result.public_id });
});
function fields(body) {
  return Object.fromEntries(
    [
      "title",
      "price",
      "image",
      "category",
      "offer",
      "public_id",
      "description",
      "veg",
      "available",
      "featured",
    ]
      .filter((k) => body?.[k] !== undefined)
      .map((k) => [k, body[k]]),
  );
}
router.post("/", async (req, res) =>
  res.status(201).json({ product: await Product.create(fields(req.body)) }),
);
router.put("/:id", async (req, res) => {
  const product = await Product.findByIdAndUpdate(
    req.params.id,
    { $set: fields(req.body) },
    { new: true, runValidators: true },
  );
  if (!product) return res.status(404).json({ message: "Dish not found." });
  res.json({ product });
});
router.delete("/:id", async (req, res) => {
  const product = await Product.findByIdAndUpdate(req.params.id, {
    available: false,
  });
  if (!product) return res.status(404).json({ message: "Dish not found." });
  res.json({ success: true });
});
export default router;
