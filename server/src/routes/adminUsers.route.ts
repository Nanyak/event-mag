import { Router } from "express";
import {
  getAllUsersHandler,
  getUserByIdHandler,
  createUserHandler,
  updateUserHandler,
  deleteUserHandler,
} from "../controllers/users.controller";

const adminUsersRoutes = Router();

adminUsersRoutes.get("/", getAllUsersHandler);
adminUsersRoutes.get("/:id", getUserByIdHandler);
adminUsersRoutes.post("/", createUserHandler);
adminUsersRoutes.put("/:id", updateUserHandler);
adminUsersRoutes.delete("/:id", deleteUserHandler);

export default adminUsersRoutes; 