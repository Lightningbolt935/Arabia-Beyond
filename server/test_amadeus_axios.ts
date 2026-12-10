import dotenv from "dotenv";
import axios from "axios";
import * as fs from "fs";

dotenv.config();

async function getAmadeusToken(): Promise<string> {
    const clientId = process.env.AMADEUS_CLIENT_ID;
    const clientSecret = process.env.AMADEUS_CLIENT_SECRET;
    const resp = await axios.post(
        'https://test.api.amadeus.com/v1/security/oauth2/token',
        `grant_type=client_credentials&client_id=${clientId}&client_secret=${clientSecret}`,
        { headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, timeout: 15000 }
    );
    return resp.data.access_token;
}

async function run() {
    try {
        const token = await getAmadeusToken();
        console.log("Got token", token.substring(0, 10) + "...");
        const res = await axios.get("https://test.api.amadeus.com/v2/shopping/flight-offers", {
            headers: { Authorization: `Bearer ${token}` },
            params: {
                originLocationCode: "MAA",
                destinationLocationCode: "DXB",
                departureDate: "2026-11-05",
                returnDate: "2026-11-10",
                adults: 1,
                max: 10
            }
        });
        console.log("Success! Got flights:", res.data.data.length);
        fs.writeFileSync("amadeus_axios_output.json", JSON.stringify(res.data, null, 2));
    } catch (err: any) {
        console.error("Axios test failed:", err.message);
        if (err.response) {
            console.error(err.response.data);
        }
    }
}

run();
