const mongoose = require("mongoose");
const CategoryModel = require("../models/category.model").default;

const categories = [
  { name: "Live Music", description: "Concerts and live performances" },
  { name: "Stage & Arts", description: "Theater, musicals, and arts" },
  { name: "Sports", description: "Sporting events" },
  { name: "Other", description: "Miscellaneous events" },
];

async function seed() {
  await mongoose.connect("mongodb://localhost:27017/YOUR_DB_NAME"); // update with your DB
  await CategoryModel.deleteMany({});
  await CategoryModel.insertMany(categories);
  console.log("Categories seeded!");
  process.exit();
}

seed();