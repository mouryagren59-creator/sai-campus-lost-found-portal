require("dotenv").config();
const mongoose = require("mongoose");
const connectDB = require("./config/db");
const User = require("./models/User");
const Item = require("./models/Item");

const samples = [
  ["Black wireless earbuds", "lost", "Electronics", "Small black earbuds in a charging case. Brand sticker on the lid.", "Central Library, Reading Hall", "Central Library", 1],
  ["Blue water bottle", "found", "Accessories", "Reusable blue bottle with a silver cap.", "Cafeteria, ground floor", "Cafeteria", 0],
  ["Student ID card", "found", "ID Card", "ID card found near the main entrance. Owner name is visible to claimant.", "Main Block entrance", "Main Block", 1],
  ["Engineering mathematics textbook", "lost", "Books", "Hardbound mathematics textbook with handwritten notes.", "Academic Block, Room 204", "Academic Block", 0],
  ["Silver keychain with two keys", "found", "Keys", "Two silver keys attached to a round green keychain.", "Sports Complex reception", "Sports Complex", 2],
  ["Grey laptop sleeve", "lost", "Bags", "Grey 14-inch laptop sleeve, no laptop inside.", "Innovation Centre", "Innovation Centre", 1],
  ["Black umbrella", "found", "Accessories", "Foldable black umbrella left after afternoon rain.", "Auditorium lobby", "Auditorium", 2],
  ["USB-C charger", "lost", "Electronics", "White 65W USB-C laptop charger with cable.", "Computer Lab 3", "Computer Science Block", 0],
  ["Blue checked shirt", "found", "Clothing", "Blue checked shirt found on a classroom chair.", "Academic Block, Room 112", "Academic Block", 1],
  ["Brown leather wallet", "lost", "Accessories", "Brown wallet with cards. Please verify ownership by describing contents.", "Parking area near Gate 2", "Parking Area", 2],
  ["Paperback novel", "found", "Books", "Paperback novel found on a bench.", "Student Activity Centre", "Student Activity Centre", 0],
  ["Black backpack", "lost", "Bags", "Black backpack with a small orange tag.", "Bus pickup point", "Transport Bay", 1]
];

async function seed() {
  const adminEmail = String(process.env.ADMIN_EMAIL || "").trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD || "";
  if (!adminEmail) throw new Error("Set ADMIN_EMAIL before running the seed script.");
  if (adminPassword.length < 12) throw new Error("Set ADMIN_PASSWORD to a unique password with at least 12 characters.");

  await connectDB();
  let admin = await User.findOne({ email: adminEmail });
  if (!admin) {
    admin = await User.create({
      name: process.env.ADMIN_NAME || "Portal Administrator",
      email: adminEmail,
      password: adminPassword,
      role: "admin"
    });
  }

  for (const [index, sample] of samples.entries()) {
    const [title, type, category, description, location, building, daysAgo] = sample;
    const seedKey = "sample-item-" + String(index + 1).padStart(2, "0");
    const values = {
      title, type, category, description, location, building,
      date: new Date(Date.now() - daysAgo * 86400000),
      owner: admin._id,
      seedKey
    };

    let item = await Item.findOne({ seedKey });
    if (!item) item = await Item.findOne({ title, type, category, building });
    if (item) {
      Object.assign(item, values);
      await item.save();
    } else {
      await Item.create(values);
    }
  }

  console.log("Seed complete: " + samples.length + " sample items are present. Existing listings and claims were preserved.");
}

seed()
  .catch(error => {
    console.error("Seed failed:", error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect().catch(() => {});
  });
