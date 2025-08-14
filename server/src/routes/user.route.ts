import { Router } from "express";
import { getUserHandler, setUserHandler } from "../controllers/user.controller";
import authenticate from "../middleware/authenticate";

const userRoutes = Router();

// prefix: /user
userRoutes.get("/", getUserHandler);
userRoutes.put("/update", authenticate, setUserHandler);
export default userRoutes;
