const router = require("express").Router();
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const { protect } = require("../middleware/auth");
const asyncHandler = require("../utils/asyncHandler");

const cookieOptions = () => ({
  httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production",
  maxAge: 7 * 24 * 60 * 60 * 1000
});
const makeToken = id => jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: "7d" });

router.post("/register", asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password) return res.status(400).json({ message: "Name, email and password are required." });
  if (String(password).length < 8) return res.status(400).json({ message: "Password must contain at least 8 characters." });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ message: "Enter a valid email address." });
  if (await User.findOne({ email: String(email).toLowerCase() })) return res.status(409).json({ message: "An account with this email already exists." });
  const user = await User.create({ name, email, password });
  res.cookie("token", makeToken(user._id), cookieOptions()).status(201).json({
    message: "Account created successfully.", user: { id: user._id, name: user.name, email: user.email, role: user.role }
  });
}));

router.post("/login", asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email: String(email || "").toLowerCase() }).select("+password");
  if (!user || !(await user.comparePassword(password || ""))) return res.status(401).json({ message: "Invalid email or password." });
  res.cookie("token", makeToken(user._id), cookieOptions()).json({
    message: "Logged in successfully.", user: { id: user._id, name: user.name, email: user.email, role: user.role }
  });
}));

router.post("/logout", (req, res) => res.clearCookie("token", { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production" }).json({ message: "Logged out." }));
router.get("/me", protect, (req, res) => res.json({ user: { id: req.user._id, name: req.user.name, email: req.user.email, role: req.user.role } }));

module.exports = router;
