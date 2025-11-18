import express from "express";
import {
  register,
  login,
  refreshToken,
  getAllUsers,
} from "../controller/userController.js";
import { allowRoles, auth } from "../middleware/auth.js";
const userRoute = express.Router();
userRoute.post("/register", register);
userRoute.post("/login", login);
userRoute.post("/refresh-token", refreshToken);
userRoute.get("/getAll", auth, allowRoles("Admin"), getAllUsers);
export default userRoute;
