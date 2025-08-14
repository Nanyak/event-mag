import { Request, Response } from "express";
import CategoryModel from "../models/category.model";
import catchErrors from "../utils/catchErrors";

export const createCategory = catchErrors(async (req: Request, res: Response) => {
  const { name, slug, description } = req.body;
  if (!name || !slug) {
    return res.status(400).json({ error: "Name and slug are required" });
  }
  const category = await CategoryModel.create({ name, slug, description });
  res.status(201).json(category);
});

export const getCategories = catchErrors(async (req: Request, res: Response) => {
  const categories = await CategoryModel.find().sort({ name: 1 });
  res.json(categories);
});

export const updateCategory = catchErrors(async (req: Request, res: Response) => {
  const { id } = req.params;
  const { name, slug, description } = req.body;
  const category = await CategoryModel.findByIdAndUpdate(id, { name, slug, description }, { new: true });
  if (!category) return res.status(404).json({ error: "Category not found" });
  res.json(category);
});

export const deleteCategory = catchErrors(async (req: Request, res: Response) => {
  const { id } = req.params;
  const category = await CategoryModel.findByIdAndDelete(id);
  if (!category) return res.status(404).json({ error: "Category not found" });
  res.json({ success: true });
}); 