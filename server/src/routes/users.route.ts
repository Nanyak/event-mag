import { Router } from "express";
import { getUserByIdHandler, getAllUsersHandler, createUserHandler, updateUserHandler, deleteUserHandler } from "../controllers/users.controller";

const usersRoutes = Router();

// prefix: /users
usersRoutes.get("/", getAllUsersHandler);
usersRoutes.get("/:id", getUserByIdHandler);
usersRoutes.post("/", createUserHandler);
usersRoutes.put("/:id", updateUserHandler);
usersRoutes.delete("/:id", deleteUserHandler);

export default usersRoutes;
