const router = require("express").Router();
const Item = require("../models/Item");
const Claim = require("../models/Claim");
const { protect } = require("../middleware/auth");
const asyncHandler = require("../utils/asyncHandler");
const escapeRegex = value => String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

router.get("/", asyncHandler(async (req, res) => {
  const { q = "", category, location = "", type, building = "", sort = "newest", status = "open" } = req.query;
  const page = Number.parseInt(req.query.page, 10) || 1;
  const limit = Number.parseInt(req.query.limit, 10) || 30;
  if (String(q).length > 120 || String(location).length > 120 || String(building).length > 120)
    return res.status(400).json({ message: "Search filters must be 120 characters or fewer." });
  if (type && !["lost", "found"].includes(type)) return res.status(400).json({ message: "Type must be lost or found." });
  if (category && !Item.schema.path("category").enumValues.includes(category))
    return res.status(400).json({ message: "Choose a valid item category." });
  if (status !== "all" && !["open", "claimed", "returned", "closed"].includes(status))
    return res.status(400).json({ message: "Choose a valid item status." });
  if (!["newest", "oldest", "date-asc"].includes(sort)) return res.status(400).json({ message: "Sort must be newest or oldest." });
  const filter = {};
  if (status !== "all") filter.status = status;
  if (category) filter.category = category;
  if (location) filter.location = { $regex: escapeRegex(location), $options: "i" };
  if (building) filter.building = { $regex: escapeRegex(building), $options: "i" };
  if (type) filter.type = type;
  if (q) filter.$or = ["title", "description", "location", "building"].map(k => ({ [k]: { $regex: escapeRegex(q), $options: "i" } }));
  const sortSpec = sort === "oldest" ? { date: 1 } : sort === "date-asc" ? { date: 1 } : { date: -1, createdAt: -1 };
  const safePage = Math.max(page, 1);
  const safeLimit = Math.min(Math.max(limit, 1), 100);
  const items = await Item.find(filter).populate("owner", "name").sort(sortSpec).skip((safePage - 1) * safeLimit).limit(safeLimit);
  const total = await Item.countDocuments(filter);
  res.json({ items, total, page: safePage, pages: Math.ceil(total / safeLimit) });
}));

router.get("/:id", asyncHandler(async (req, res) => {
  const item = await Item.findById(req.params.id).populate("owner", "name");
  if (!item) return res.status(404).json({ message: "Item not found." });
  res.json({ item });
}));

router.post("/", protect, asyncHandler(async (req, res) => {
  const { title, type, category, description, location, building, date, imageUrl } = req.body;
  if (![title, type, category, description, location, building, date].every(Boolean))
    return res.status(400).json({ message: "Complete all required item fields." });
  const item = await Item.create({ title, type, category, description, location, building, date, imageUrl, owner: req.user._id });
  res.status(201).json({ message: "Report published.", item });
}));

router.patch("/:id", protect, asyncHandler(async (req, res) => {
  const item = await Item.findById(req.params.id);
  if (!item) return res.status(404).json({ message: "Item not found." });
  if (String(item.owner) !== String(req.user._id) && req.user.role !== "admin") return res.status(403).json({ message: "You can edit only your own reports." });
  const allowed = ["title", "type", "category", "description", "location", "building", "date", "imageUrl", "status"];
  allowed.forEach(key => { if (req.body[key] !== undefined) item[key] = req.body[key]; });
  await item.save();
  res.json({ message: "Report updated.", item });
}));

router.delete("/:id", protect, asyncHandler(async (req, res) => {
  const item = await Item.findById(req.params.id);
  if (!item) return res.status(404).json({ message: "Item not found." });
  if (String(item.owner) !== String(req.user._id) && req.user.role !== "admin") return res.status(403).json({ message: "You can delete only your own reports." });
  await Claim.deleteMany({ item: item._id });
  await item.deleteOne();
  res.json({ message: "Report deleted." });
}));

module.exports = router;
