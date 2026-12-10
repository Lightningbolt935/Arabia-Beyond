import dotenv from 'dotenv';
import axios from 'axios';

dotenv.config({ path: './.env' });

async function run() {
    const clientId = process.env.AMADEUS_CLIENT_ID;
    const clientSecret = process.env.AMADEUS_CLIENT_SECRET;

    if (!clientId || !clientSecret) {
        console.log('No credentials');
        return;
    }

    const { default: axios } = await import('axios');
    const resp = await axios.post(
        'https://test.api.amadeus.com/v1/security/oauth2/token',
        `grant_type=client_credentials&client_id=${clientId}&client_secret=${clientSecret}`,
        { headers: { 'Content-Type': 'application/x-www-form-urlencoded' } }
    );

    const token = resp.data.access_token;
    console.log('Token acquired');

    try {
        // 1. search a flight via REST
        const offersResp = await axios.get('https://test.api.amadeus.com/v2/shopping/flight-offers', {
            params: {
                originLocationCode: 'LHR',
                destinationLocationCode: 'JFK',
                departureDate: '2026-06-05',
                adults: 1,
                max: 1
            },
            headers: { Authorization: `Bearer ${token}` }
        });

        const offer = offersResp.data.data[0];
        console.log('Got offer:', offer.id);

        // 2. get seatmap
        const smResp = await axios.post('https://test.api.amadeus.com/v1/shopping/seatmaps', {
            data: [offer]
        }, {
            headers: { Authorization: `Bearer ${token}` }
        });

        console.log('Got SeatMap:', smResp.data?.data?.[0]?.aircraftCabinAmenities);
        console.log('First deck:', smResp.data?.data?.[0]?.decks?.[0]?.deckConfiguration);

        // Also save to a file to examine the structure
        const fs = require('fs');
        fs.writeFileSync('seatmap_response.json', JSON.stringify(smResp.data, null, 2));

    } catch (err) {
        console.error(err.response?.data || err.message);
    }
}

run();
