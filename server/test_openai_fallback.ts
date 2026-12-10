import { generateAIResponse } from './src/services/aiService';

async function testAIFallback() {
    console.log("Starting test for OpenAI Fallback...");
    console.log("This should exhaust 4 requests to Gemini quickly due to rate limits...");
    console.log("Then seamlessly trigger the OpenAI fallback code.\n");

    const history = [
        {
            role: "user",
            parts: [{ text: "Hello! I would like to book a flight." }]
        },
        {
            role: "model",
            parts: [{ text: JSON.stringify({ message: "Hello there! Looking to fly today? Please let me know where you'd like to travel from and to.", search_triggered: false, booking_stage: "preferences" }) }]
        }
    ];

    try {
        const response = await generateAIResponse("I'm flying from LHR to JFK next week", history);

        console.log("\n------------------------------------------------");
        console.log("FINAL PARSED JSON RESPONSE:");
        console.log(JSON.stringify(response, null, 2));
        console.log("------------------------------------------------");

        if (response && response.message && !response.message.includes("high demand")) {
            console.log("\n✅ Test Passed! A valid response string was received instead of the rate limit blocker.");
        } else {
            console.log("\n❌ Test Failed! Rate limiter fallback hit, or JSON parse failed.");
        }

    } catch (e) {
        console.error("Test execution threw a major error:", e);
    }
}

testAIFallback();
