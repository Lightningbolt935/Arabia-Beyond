import { genAI } from "./src/config/gemini";
import dotenv from "dotenv";
import * as fs from "fs";
dotenv.config();

async function run() {
    const apiKey = process.env.GEMINI_API_KEY;
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`);
    const data = await res.json();
    fs.writeFileSync("models.json", JSON.stringify(data.models.map((m: any) => m.name), null, 2), "utf8");
}
run();
