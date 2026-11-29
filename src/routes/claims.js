const router = require("express").Router();
const Claim = require("../models/Claim");
const Item = require("../models/Item");
const { protect, adminOnly } = require("../middleware/auth");
const asyncHandler = require("../utils/asyncHandler");

router.post("/", protect, asyncHandler(async (req, res) => {
  const { itemId, message, proof } = req.body;
  if (!itemId || !message) return res.status(400).json({ message: "Item and claim explanation are required." });
  const item = await Item.findById(itemId);
  if (!item) return res.status(404).json({ message: "Item not found." });
  if (String(item.owner) === String(req.user._id)) return res.status(400).json({ message: "You cannot claim your own report." });
  if (item.status !== "open") return res.status(400).json({ message: "This item is no longer open for claims." });
  const claim = await Claim.create({ item: itemId, claimant: req.user._id, message, proof });
  res.status(201).json({ message: "Claim submitted for review.", claim });
}));

router.get("/mine", protect, asyncHandler(async (req, res) => {
  const claims = await Claim.find({ claimant: req.user._id }).populate({ path: "item", select: "title type category location building status" }).sort({ createdAt: -1 });
  res.json({ claims });
}));

router.get("/", protect, adminOnly, asyncHandler(async (req, res) => {
  const claims = await Claim.find().populate("claimant", "name email").populate("item", "title type location building owner").sort({ createdAt: -1 });
  res.json({ claims });
}));

router.patch("/:id/review", protect, adminOnly, asyncHandler(async (req, res) => {
  const { status } = req.body;
  if (!["approved", "rejected"].includes(status)) return res.status(400).json({ message: "Status must be approved or rejected." });
  const claim = await Claim.findById(req.params.id).populate("item");
  if (!claim) return res.status(404).json({ message: "Claim not found." });
  claim.status = status; claim.reviewedBy = req.user._id; claim.reviewedAt = new Date();
  await claim.save();
  if (status === "approved" && claim.item) {
    claim.item.status = "claimed";
    await claim.item.save();
    await Claim.updateMany({ item: claim.item._id, _id: { $ne: claim._id }, status: "pending" }, { status: "rejected", reviewedBy: req.user._id, reviewedAt: new Date() });
  }
  res.json({ message: `Claim ${status}.`, claim });
}));

module.exports = router;
