import mongoose from "mongoose";
const productSchema = new mongoose.Schema(
  {
    title: { type: String, trim: true, required: true, maxLength: 100 },
    price: {
      type: Number,
      required: true,
      min: 0.01,
      max: 100000,
      validate: (v) => Math.round(v * 100) / 100 === v,
    },
    category: { type: String, required: true, trim: true, maxLength: 40 },
    description: { type: String, maxLength: 600 },
    veg: Boolean,
    available: { type: Boolean, default: true },
    featured: Boolean,
    image: { type: String, match: /^(https:\/\/|\/[\w.-]+$)/ },
    offer: String,
    public_id: String,
  },
  { timestamps: true },
);
export default mongoose.model("Product", productSchema);
