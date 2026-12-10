import { searchFlights } from "./src/services/amadeusService";
import * as fs from "fs";

async function run() {
    try {
        const flights = await searchFlights({
            originLocationCode: "MAA",
            destinationLocationCode: "DXB",
            departureDate: "2026-11-05",
            returnDate: "2026-11-10",
            adults: 1,
            max: 10
        });
        console.log("Search Success!");
        fs.writeFileSync("amadeus_output.json", JSON.stringify(flights, null, 2));
    } catch (err: any) {
        console.error("Search Failed:", err.message);
        const errorLog = {
            message: err.message,
            description: err.description,
            code: err.code,
            responseBody: err.response ? err.response.body : null,
            statusCode: err.response ? err.response.statusCode : null,
        };
        fs.writeFileSync("amadeus_error.json", JSON.stringify(errorLog, null, 2));
        console.log("Wrote error to amadeus_error.json");
    }
}

run();
