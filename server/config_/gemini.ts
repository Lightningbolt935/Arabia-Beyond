import { GoogleGenerativeAI } from "@google/generative-ai";
import dotenv from "dotenv";

dotenv.config();

// Ensure API key exists
if (!process.env.GEMINI_API_KEY) {
  console.error("❌ FATAL: GEMINI_API_KEY is missing in .env file");
  process.exit(1);
}

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

export const aiModel = genAI.getGenerativeModel({
  model: "gemini-2.0-flash", // Use the fastest model for chat
  generationConfig: {
    responseMimeType: "application/json", // Force JSON output for easy frontend handling
  },
});