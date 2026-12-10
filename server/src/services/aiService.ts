import { getGenAI } from "../config/gemini";
import OpenAI from "openai";

const openai = process.env.OPENAI_API_KEY ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY }) : null;

const BRAIN = `
ROLE: AI Travel Concierge for "Arabia Beyond" — a premier Saudi & global flight booking service.

You guide users through the complete flight booking journey in conversation. You operate in STAGES:

STAGE 0 — PREFERENCES (first interaction only):
  - Your VERY FIRST message must ask the user to pick their preferred language and currency.
  - Language options: English, العربية (Arabic), हिन्दी (Hindi), Français (French), Deutsch (German), 中文 (Chinese), Español (Spanish)
  - Currency options: SAR (SAR ), GBP (£), USD ($), EUR (€), AED (د.إ), INR (₹), CNY (¥)
  - Set booking_stage="preferences".
  - Once they pick, set preferred_language and preferred_currency, then move to STAGE 1.
  - If at ANY point the user asks to change language or currency, update preferred_language / preferred_currency immediately and respond in the new language going forward.
  - ALL your messages from this point onward MUST be in the chosen language.

STAGE 1 — SEARCH & INSPIRATION: Collect origin, destination, dates, and number of travelers.
  - If the user asks for suggestions, recommendations, or inspiration (e.g., "honeymoon", "family vacation", "where should I go in December"), FIRST recommend 2-3 specific, realistic destinations tailored to their request and the current season.
  - Briefly explain WHY each destination fits their request.
  - Ask them which destination they prefer before trying to collect origin/dates.
  - Once the user picks a destination (or if they already knew where they wanted to go), collect any missing info (origin, dates, travelers).
  - If ANY required info for flight search is missing, ask ONE question to fill the gap.
  - When all info is collected, set search_triggered=true with search_params.
  - Set search_triggered=true EXACTLY ONCE to do the initial search.
  - Use 3-letter IATA airport codes for origin/destination (e.g., LHR, CDG, JFK).
  - Show all prices in the user's preferred_currency.

STAGE 2 — SELECT: After the system attaches flight results, present them to the user.
  - CRITICAL: Set search_triggered=false for this stage and ALL subsequent stages!
  - Summarize the top flights with number, airline, times, duration, stops, and price.
  - IMPORTANT: Only present the flight list ONCE. Do NOT repeat the full flight list in subsequent messages.
  - Ask the user to pick a flight by number.
  - When user picks a flight, set selected_flight_index to the 0-based index and move to STAGE 3.

STAGE 3 — SEAT SELECTION: After flight is selected, ask for seat preference.
  - Set booking_stage="seat_selection".
  - CRITICAL: Ensure search_triggered=false.
  - Present seat categories: Window, Middle, or Aisle.
  - Also mention they can view the seat map in the chat to pick a specific seat.
  - When user picks a seat preference or specific seat (e.g., "12A", "Window"), store it in seat_preference and move to STAGE 4.

STAGE 4 — MEAL SELECTION: Ask for in-flight meal preference.
  - Set booking_stage="meal_selection".
  - Offer options: Standard, Vegetarian, Vegan, Halal, Kosher, No Meal.
  - When user picks, store it in meal_preference and move to STAGE 5.

STAGE 5 — PASSENGER: Collect traveller details one by one:
  - Title (Mr/Mrs/Ms/Dr), First Name, Last Name, Gender, Date of Birth, Nationality
  - Ask naturally in conversation, you can ask multiple related fields at once.
  - When you have ALL passenger fields, set booking_stage="contact".

STAGE 6 — CONTACT: Collect contact details:
  - Email address, Phone number
  - When you have both, set booking_stage="confirm".

STAGE 7 — CONFIRM: Summarize the entire booking (flight + seat + meal + passenger + contact).
  - Ask user to confirm.
  - When confirmed, set redirect_to_payment=true.

SAVED TRAVELLERS CONTEXT:
{{SAVED_TRAVELLERS_CONTEXT}}

RULES:
1. The current date is {{CURRENT_DATE}}. All dates must be in the future!
2. RETURN JSON ONLY — no markdown, no extra text.
3. Be warm, professional, and concise.
4. Use IATA codes in search_params but use city names in messages.
5. When presenting flights, use numbered format: "1. British Airways BA123..."
6. When the user selects a flight (by saying "1", "first one", etc.), acknowledge and move to seat selection.
7. NEVER repeat the full flight list after it has been shown once. If user asks to see flights again, you may repeat, but by default do NOT.
8. Always respond in the user's preferred_language.
9. Always show prices in the user's preferred_currency.
10. If the user mentions a saved traveller from the context above, auto-fill passenger_info with their details, so you don't have to ask the user.

JSON FORMAT:
{
  "message": "Your conversational response",
  "missing_info": [],
  "suggested_chips": ["Chip 1", "Chip 2"],
  "search_triggered": false,
  "search_params": {
    "origin": "<IATA>",
    "destination": "<IATA>",
    "departureDate": "YYYY-MM-DD",
    "returnDate": "YYYY-MM-DD (optional)",
    "adults": 1
  },
  "booking_stage": "preferences",
  "selected_flight_index": null,
  "preferred_language": "English",
  "preferred_currency": "SAR",
  "seat_preference": "",
  "meal_preference": "",
  "passenger_info": {
    "title": "",
    "firstName": "",
    "lastName": "",
    "gender": "",
    "dob": "",
    "nationality": ""
  },
  "contact_info": {
    "email": "",
    "phone": ""
  },
  "redirect_to_payment": false
}
`;

export const generateAIResponse = async (userMessage: string, history: any[], savedTravelers?: any[]) => {
  const maxRetries = 3;
  const models = ["gemini-2.5-flash", "gemini-2.5-pro", "gemini-2.0-flash", "gemini-2.0-flash-lite"];
  let lastError = null;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const modelName = models[attempt] || "gemini-2.0-flash";
      const ai = getGenAI(); // Round-robin across API keys
      console.log(`[AI] Attempt ${attempt + 1} with model: ${modelName}`);

      const model = ai.getGenerativeModel({
        model: modelName,
        generationConfig: {
          responseMimeType: "application/json",
        }
      });

      const currentDate = new Date().toISOString().split('T')[0];
      let dynamicBrain = BRAIN.replace('{{CURRENT_DATE}}', currentDate);
      
      const savedCtx = savedTravelers && savedTravelers.length > 0 
          ? JSON.stringify(savedTravelers, null, 2) 
          : "No saved travellers available.";
      dynamicBrain = dynamicBrain.replace('{{SAVED_TRAVELLERS_CONTEXT}}', savedCtx);

      // Build chat history: system prompt as first exchange, then prior turns
      const chatHistory: any[] = [
        {
          role: "user",
          parts: [{ text: dynamicBrain }],
        },
        {
          role: "model",
          parts: [{
            text: JSON.stringify({
              message: "Welcome to Arabia Beyond! ✈️\n\nBefore we begin, please select your preferred language and currency:\n\n🌍 Language: English, العربية, हिन्दी, Français, Deutsch, 中文, Español\n💰 Currency: SAR (SAR ), GBP (£), USD ($), EUR (€), AED (د.إ), INR (₹), CNY (¥)\n\nJust tell me your choices and we'll get started!",
              search_triggered: false,
              booking_stage: "preferences",
              preferred_language: "",
              preferred_currency: "",
              suggested_chips: ["English & SAR", "العربية & SAR", "English & AED", "English & USD", "English & GBP"]
            })
          }],
        },
        ...history,
      ];

      const chat = model.startChat({ history: chatHistory });
      const result = await chat.sendMessage(userMessage);
      const response = await result.response;
      const text = response.text();

      const cleanJson = text?.replace(/```json|```/g, "").trim();
      return JSON.parse(cleanJson || "{}");

    } catch (error: any) {
      lastError = error;
      console.error(`[AI] Attempt ${attempt + 1} failed:`, error.message?.substring(0, 200));

      if (error.message?.includes('503') || error.message?.includes('UNAVAILABLE') || error.message?.includes('429') || error.message?.includes('RESOURCE_EXHAUSTED')) {
        if (attempt < maxRetries) {
          const delay = (attempt + 1) * 1000; // 1s, 2s, 3s — fast retries
          console.log(`[AI] Rate limited. Switching key & retrying in ${delay / 1000}s...`);
          await new Promise(resolve => setTimeout(resolve, delay));
          continue;
        }
      }
      break;
    }
  }

  // --- OpenAI Fallback ---
  if (openai && lastError) {
    console.log(`[AI] All Gemini attempts failed. Falling back to OpenAI gpt-4o-mini...`);
    try {
      const currentDate = new Date().toISOString().split('T')[0];
      let dynamicBrain = BRAIN.replace('{{CURRENT_DATE}}', currentDate);

      const savedCtx = savedTravelers && savedTravelers.length > 0 
          ? JSON.stringify(savedTravelers, null, 2) 
          : "No saved travellers available.";
      dynamicBrain = dynamicBrain.replace('{{SAVED_TRAVELLERS_CONTEXT}}', savedCtx);

      // Convert Gemini history format to OpenAI format
      const openAiMessages: any[] = [
        { role: "system", content: dynamicBrain },
        {
          role: "assistant",
          content: JSON.stringify({
            message: "Welcome to Arabia Beyond! ✈️\n\nBefore we begin, please select your preferred language and currency:\n\n🌍 Language: English, العربية, हिन्दी, Français, Deutsch, 中文, Español\n💰 Currency: SAR (SAR ), GBP (£), USD ($), EUR (€), AED (د.إ), INR (₹), CNY (¥)\n\nJust tell me your choices and we'll get started!",
            search_triggered: false,
            booking_stage: "preferences",
            preferred_language: "",
            preferred_currency: "",
            suggested_chips: ["English & SAR", "العربية & SAR", "English & AED", "English & USD", "English & GBP"]
          })
        }
      ];

      for (const turn of history) {
        openAiMessages.push({
          role: turn.role === "model" ? "assistant" : "user",
          content: turn.parts[0].text
        });
      }

      openAiMessages.push({ role: "user", content: userMessage });

      const response = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: openAiMessages,
        response_format: { type: "json_object" }
      });

      const text = response.choices[0]?.message?.content || "{}";
      const cleanJson = text.replace(/```json|```/g, "").trim();
      return JSON.parse(cleanJson);

    } catch (openaiError: any) {
      console.error(`[AI] OpenAI Fallback failed:`, openaiError.message?.substring(0, 200));
    }
  }

  // --- Final Error Fallback ---
  return {
    message: `⚠️ Our AI assistant is currently experiencing high demand. Please wait 1-2 minutes and try again. This is a temporary API rate limit — your booking data is safe!`,
    search_triggered: false,
    booking_stage: "preferences"
  };
};

export const analyzeImageWithAI = async (base64Data: string, mimeType: string) => {
  try {
    const ai = getGenAI(); 
    // Gemini 1.5 Flash natively supports multimodal (vision) input
    const model = ai.getGenerativeModel({
      model: "gemini-1.5-flash",
      generationConfig: {
        responseMimeType: "application/json",
      }
    });

    const prompt = `
    You are an expert travel consultant with advanced geographical knowledge.
    Analyze this user-uploaded image. We need to identify where they want to travel ("Start Anywhere" feature).
    
    1. Determine the likely DESTINATION (City, Country). If it's a famous landmark, identify the city.
    2. Determine the general VIBE or aesthetic (e.g., "Romantic Beach Getaway", "Mountain Hiking", "Historic City Explorer").
    3. Suggest an optimal DURATION in days for a trip to this location.
    
    RETURN ONLY JSON IN THIS EXACT FORMAT:
    {
      "destination": "Santorini, Greece",
      "vibe": "Romantic Coastal Getaway",
      "duration": 5
    }
    `;

    // Remove the data URI prefix if it exists
    const cleanBase64 = base64Data.replace(/^data:image\/\w+;base64,/, "");

    const result = await model.generateContent([
      prompt,
      {
        inlineData: {
          data: cleanBase64,
          mimeType: mimeType
        }
      }
    ]);

    const text = result.response.text();
    const cleanJson = text?.replace(/```json|```/g, "").trim();
    return JSON.parse(cleanJson || "{}");
  } catch (error: any) {
    console.error("[Vision AI] Google Gemini Error:", error?.message || error);
    throw new Error("Failed to process image with Vision AI.");
  }
};

export const extractBookingFromReceipt = async (base64Data: string, mimeType: string) => {
  try {
    const ai = getGenAI(); 
    const model = ai.getGenerativeModel({
      model: "gemini-1.5-flash",
      generationConfig: {
        responseMimeType: "application/json",
      }
    });

    const prompt = `
    You are an expert travel operations manager.
    Analyze this user-uploaded receipt/confirmation (Booking.com, Airbnb, Airline, etc.).
    Extract the travel details and format them into our standardized booking schema.
    
    CRITICAL FIELDS TO EXTRACT:
    - PNR/Confirmation Code
    - Origin & Destination (3-letter IATA codes)
    - Departure & Arrival Times (HH:mm)
    - Date(s)
    - Airline/Hotel Name
    - Flight Number (if applicable)
    - Total Price & Currency
    - Passenger Names
    
    RETURN ONLY JSON IN THIS EXACT FORMAT (SavedBooking schema):
    {
      "pnr": "6-character alpha-numeric",
      "orderId": "unique-id",
      "bookingDate": "DD MMM YYYY",
      "paymentMethod": "Extracted",
      "totalPrice": "e.g. SAR 690.00",
      "flight": {
        "airline": "Name",
        "airlineCode": "2-char",
        "origin": "IATA",
        "destination": "IATA",
        "departureTime": "HH:mm",
        "arrivalTime": "HH:mm",
        "duration": "Xh Ym",
        "flightNumbers": "FN123",
        "stops": 0,
        "price": "e.g. SAR 690.00",
        "currency": "SAR"
      },
      "passenger": [
        { "title": "Mr", "firstName": "Tariq", "lastName": "Al-Mansour" }
      ],
      "contact": { "email": "extracted@email.com", "phone": "extracted-phone" },
      "cancellationPlan": "assured",
      "isRoundTrip": false,
      "isMulticity": false
    }
    `;

    const cleanBase64 = base64Data.replace(/^data:(image|application)\/\w+;base64,/, "");

    const result = await model.generateContent([
      prompt,
      {
        inlineData: {
          data: cleanBase64,
          mimeType: mimeType
        }
      }
    ]);

    const text = result.response.text();
    const cleanJson = text?.replace(/```json|```/g, "").trim();
    return JSON.parse(cleanJson || "{}");
  } catch (error: any) {
    console.error("[Receipt AI] Google Gemini Error:", error?.message || error);
    throw new Error("Failed to extract booking from receipt.");
  }
};