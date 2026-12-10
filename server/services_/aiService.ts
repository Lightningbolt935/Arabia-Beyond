import { aiModel } from "../config/gemini";

export const generateAIResponse = async (userMessage: string, history: any[]) => {
  try {
    const chat = aiModel.startChat({
      history: history || [],
    });

    const result = await chat.sendMessage(userMessage);
    const text = result.response.text();
    return JSON.parse(text);

  } catch (error) {
    console.error("AI Service Error:", error);
    return {
      message: "I'm having trouble connecting to the travel network.",
      search_triggered: false
    };
  }
};