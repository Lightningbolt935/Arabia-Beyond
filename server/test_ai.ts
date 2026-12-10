import { generateAIResponse } from "./src/services/aiService";
import * as fs from "fs";

async function run() {
    const response = await generateAIResponse("I've found a round-trip flight for 2 adults from London to New York, departing on October 12th and returning on October 20th. I'm ready to search for flights with these details.", []);
    fs.writeFileSync("ai_output.json", JSON.stringify(response, null, 2), "utf8");
}
run();
