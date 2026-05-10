import express from "express";
import { getUser, loginUser, verifyUserToken } from "../controller/userController.js";
import { authenticateToken } from "../middleware/auth.js";

const router = express.Router();

router.get("/:user/:pass", getUser);
router.post("/login", loginUser);
router.get("/verify", authenticateToken, verifyUserToken);

export default router;