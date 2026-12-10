import { Request, Response } from "express";
import { generateAIResponse } from "../services/aiService";

export const chatController = async (req: Request, res: Response) => {
  try {
    const { message, history } = req.body;

    if (!message) {
      return res.status(400).json({ error: "Message is required" });
    }
    const aiResponse = await generateAIResponse(message, history || []);
    res.json(aiResponse);

  } catch (error) {
    res.status(500).json({ error: "Internal Server Error" });
  }
};