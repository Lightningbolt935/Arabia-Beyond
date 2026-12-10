import * as dotenv from 'dotenv';
import * as path from 'path';
dotenv.config({ path: path.join(__dirname, '../../.env') });

import { searchHotelsSoap } from './amadeusSoap.service';

async function test() {
  console.log('Testing Amadeus SOAP Hotel API for DXB...');
  try {
    const res = await searchHotelsSoap({
      cityCode: 'DXB',
      checkInDate: '2024-10-10',
      checkOutDate: '2024-10-15',
      adults: 2
    });
    console.log('Response:', JSON.stringify(res, null, 2));
  } catch (err) {
    console.error('Error:', err);
  }
}

test();
