const router = require("express").Router();
const Item = require("../models/Item");
const Claim = require("../models/Claim");
const { protect, adminOnly } = require("../middleware/auth");
const asyncHandler = require("../utils/asyncHandler");

router.get("/mine", protect, asyncHandler(async (req, res) => {
  const [items, claims] = await Promise.all([
    Item.find({ owner: req.user._id }).sort({ createdAt: -1 }),
    Claim.find({ claimant: req.user._id }).populate("item", "title type status").sort({ createdAt: -1 })
  ]);
  res.json({ items, claims });
}));

router.get("/admin", protect, adminOnly, asyncHandler(async (req, res) => {
  const [users, items, claims, openItems, pendingClaims, returnedItems] = await Promise.all([
    require("../models/User").countDocuments(),
    Item.countDocuments(), Claim.countDocuments(),
    Item.countDocuments({ status: "open" }),
    Claim.countDocuments({ status: "pending" }),
    Item.countDocuments({ status: "returned" })
  ]);
  res.json({ stats: { users, items, claims, openItems, pendingClaims, returnedItems } });
}));

module.exports = router;
