const mongoose = require("mongoose");

const itemSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 100 },
  type: { type: String, enum: ["lost", "found"], required: true },
  category: { type: String, required: true, enum: ["Electronics", "ID Card", "Books", "Accessories", "Clothing", "Keys", "Bags", "Other"] },
  description: { type: String, required: true, trim: true, maxlength: 1500 },
  location: { type: String, required: true, trim: true },
  building: { type: String, required: true, trim: true },
  date: { type: Date, required: true },
  imageUrl: { type: String, default: "" },
  seedKey: { type: String, select: false },
  status: { type: String, enum: ["open", "claimed", "returned", "closed"], default: "open" },
  owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true }
}, { timestamps: true });

itemSchema.index({ title: "text", description: "text", location: "text", building: "text" });
itemSchema.index({ seedKey: 1 }, { unique: true, sparse: true });
module.exports = mongoose.model("Item", itemSchema);
