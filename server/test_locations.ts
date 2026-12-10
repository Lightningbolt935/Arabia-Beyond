import axios from 'axios';
import dotenv from 'dotenv';
dotenv.config();

async function testLocations() {
    const clientId = process.env.AMADEUS_CLIENT_ID;
    const clientSecret = process.env.AMADEUS_CLIENT_SECRET;
    console.log(`Using Client ID: ${clientId ? 'SET' : 'MISSING'}`);

    try {
        const authResp = await axios.post(
            'https://test.api.amadeus.com/v1/security/oauth2/token',
            `grant_type=client_credentials&client_id=${clientId}&client_secret=${clientSecret}`,
            { headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, timeout: 15000 }
        );

        const token = authResp.data.access_token;
        console.log('Got token:', token ? 'YES' : 'NO');

        const res = await axios.get('https://test.api.amadeus.com/v1/reference-data/locations', {
            params: { keyword: 'Lon', subType: 'CITY,AIRPORT' },
            headers: { Authorization: `Bearer ${token}` }
        });

        console.log(`Success! Found ${res.data.data?.length} locations.`);
    } catch (err: any) {
        console.error('API Error:', err?.response?.data || err.message);
    }
}

testLocations();
