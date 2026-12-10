import { GoogleGenerativeAI } from "@google/generative-ai";
import dotenv from "dotenv";

dotenv.config();

// Support multiple API keys for round-robin load balancing
// Set GEMINI_API_KEY for one key, or GEMINI_API_KEY_1, GEMINI_API_KEY_2, etc. for multiple
const apiKeys: string[] = [];

// Check numbered keys first (GEMINI_API_KEY_1, GEMINI_API_KEY_2, ...)
for (let i = 1; i <= 10; i++) {
  const key = process.env[`GEMINI_API_KEY_${i}`];
  if (key) apiKeys.push(key);
}

// Fall back to single GEMINI_API_KEY
if (apiKeys.length === 0 && process.env.GEMINI_API_KEY) {
  apiKeys.push(process.env.GEMINI_API_KEY);
}

if (apiKeys.length === 0) {
  console.error("❌ CRITICAL: No GEMINI_API_KEY found. AI features will fail. Set GEMINI_API_KEY in Azure Environment Variables.");
}

console.log(`✅ Loaded ${apiKeys.length} Gemini API key(s) for round-robin rotation`);

// Create a GenAI instance for each key
const genAIInstances = apiKeys.map(key => new GoogleGenerativeAI(key));

// Round-robin counter
let currentIndex = 0;

/**
 * Get the next GenAI instance (round-robin across all keys)
 */
export function getGenAI(): GoogleGenerativeAI {
  if (genAIInstances.length === 0) {
    throw new Error("No GEMINI_API_KEY available to initialize GoogleGenerativeAI.");
  }
  const instance = genAIInstances[currentIndex];
  currentIndex = (currentIndex + 1) % genAIInstances.length;
  return instance;
}

// Default export for backward compatibility
export const genAI = genAIInstances.length > 0 ? genAIInstances[0] : null as any;