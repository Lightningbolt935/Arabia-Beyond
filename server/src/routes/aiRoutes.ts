import { Router } from "express";
import { chatController } from "../controllers/aiController";

const router = Router();

// POST http://localhost:3000/api/ai/chat
router.post("/chat", chatController);

export default router;