import { Router } from "express";
import { analyzeImage } from "../controllers/visionController";

const router = Router();

// POST http://localhost:3000/api/vision/analyze
router.post("/analyze", analyzeImage);

export default router;
