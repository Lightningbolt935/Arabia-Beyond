import { Request, Response } from "express";
import { analyzeImageWithAI } from "../services/aiService";

export const analyzeImage = async (req: Request, res: Response) => {
  try {
    const { imageBase64, mimeType } = req.body;

    if (!imageBase64) {
      return res.status(400).json({ error: "imageBase64 is required" });
    }

    const aiResponse = await analyzeImageWithAI(imageBase64, mimeType || "image/jpeg");
    console.log('[Vision AI] Analyzed result:', aiResponse);
    
    res.json(aiResponse);
  } catch (error: any) {
    console.error("[Vision AI] Error:", error?.message || error);
    res.status(500).json({ error: "Internal Server Error analyzing image" });
  }
};
