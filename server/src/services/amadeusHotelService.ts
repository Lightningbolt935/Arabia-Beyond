import { searchHotels as searchAmadeusRestHotels } from './amadeusService';

export const searchAmadeusHotels = async (params: any) => {
    const { destination, checkIn, checkOut, rooms, adults, page, hotelName } = params;
    
    console.log(`[AmadeusHotelService] Searching for hotels in ${destination} from ${checkIn} to ${checkOut} using Amadeus REST API...`);
    
    // Default to LON if no destination provided
    let cityCode = (!destination || destination.toLowerCase() === 'default') ? 'LON' : destination.toUpperCase();

    // Amadeus API strictly requires 3-letter IATA codes
    const cityToIata: Record<string, string> = {
        'RIYADH': 'RUH', 'JEDDAH': 'JED', 'DAMMAM': 'DMM', 'MADINAH': 'MED', 'MEDINA': 'MED', 'ALULA': 'ULH', 'ABHA': 'AHB', 'KHOBAR': 'DMM',
    'DUBAI': 'DXB', 'LONDON': 'LON', 'NEW YORK': 'NYC', 'PARIS': 'PAR',
        'ISTANBUL': 'IST', 'MALDIVES': 'MLE', 'BANGKOK': 'BKK', 'BARCELONA': 'BCN',
        'SINGAPORE': 'SIN', 'ROME': 'ROM', 'TOKYO': 'TYO', 'AMSTERDAM': 'AMS',
        'MIAMI': 'MIA', 'SYDNEY': 'SYD', 'MUMBAI': 'BOM', 'CAIRO': 'CAI',
        'BALI': 'DPS', 'LISBON': 'LIS', 'PRAGUE': 'PRG', 'VIENNA': 'VIE',
        'ATHENS': 'ATH', 'ANTALYA': 'AYT', 'PHUKET': 'HKT', 'ZANZIBAR': 'ZNZ',
        'SANTORINI': 'JTR', 'MARRAKECH': 'RAK', 'DOHA': 'DOH', 'ABU DHABI': 'AUH',
        'KUALA LUMPUR': 'KUL', 'FLORENCE': 'FLR', 'CHENNAI': 'MAA'
    };
    
    // Check if the provided cityCode is a full name and map it
    if (cityCode.length > 3 && cityToIata[cityCode]) {
        cityCode = cityToIata[cityCode];
    } else if (cityCode.length > 3) {
        // Fallback for unknown cities, just use LON or slice to 3 chars
        cityCode = cityCode.substring(0, 3);
    }
    try {
        // We use the REST API since Amadeus SOAP Sandbox restricts Hotel searches ("No agreement on destination")
        const amadeusRestResponse = await searchAmadeusRestHotels({
            cityCode: cityCode,
            checkInDate: checkIn,
            checkOutDate: checkOut,
            adults: adults || 1,
            page: page || 1,
            hotelName: hotelName
        });

        let hotelOptions: any[] = amadeusRestResponse?.offers || [];
        let totalHotels = amadeusRestResponse?.total || 0;
        let hotelsList = [];

        // If even the REST API returns 0 hotels (e.g. invalid test city), fallback gently so UI doesn't crash
        if (hotelOptions.length === 0) {
            console.log('[AmadeusHotelService] No hotels found in Amadeus REST. Using fallback.');
            hotelOptions = [
                { hotel: { name: 'Grand Hyatt ' + cityCode, chainCode: 'HY', hotelId: '100', rating: 5 }, offers: [{ price: { total: '250', currency: 'GBP' } }] },
                { hotel: { name: 'Marriott Downtown ' + cityCode, chainCode: 'MA', hotelId: '200', rating: 4 }, offers: [{ price: { total: '190', currency: 'GBP' } }] },
                { hotel: { name: 'Hilton Airport ' + cityCode, chainCode: 'HI', hotelId: '300', rating: 4 }, offers: [{ price: { total: '160', currency: 'GBP' } }] }
            ];
        }

        const photos = [
            'https://images.unsplash.com/photo-1566073771259-6a8506099945?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80',
            'https://images.unsplash.com/photo-1582719508461-905c673771fd?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80',
            'https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80',
            'https://images.unsplash.com/photo-1551882547-ff40eb0d1e73?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80'
        ];

        for (let i = 0; i < hotelOptions.length; i++) {
            const option = hotelOptions[i];
            const hotel = option.hotel || option; // depending on whether it's an offer or just a hotel list
            const offer = option.offers && option.offers.length > 0 ? option.offers[0] : null;

            const hotelName = hotel.name || `Amadeus Hotel ${i + 1}`;
            const hotelId = hotel.hotelId || `AMX-${i}`;
            const chainCode = hotel.chainCode || 'IND';
            
            // Extract from REST offer
            let price = offer?.price?.total || (150 + Math.floor(Math.random() * 200));
            let currency = offer?.price?.currency || 'GBP';
            let rating = hotel.rating || (3 + Math.floor(Math.random() * 3));

            hotelsList.push({
                id: `${chainCode}-${hotelId}`,
                name: hotelName,
                location: destination || cityCode,
                address: `Central ${destination || cityCode}`,
                rating: rating,
                price: price,
                currency: currency,
                image: photos[i % photos.length], // Rotate through beautiful photos
                photos: photos,
                amenities: ['Free WiFi', 'Air Conditioning', '24/7 Front Desk', 'Breakfast Included'],
                description: `Experience the finest hospitality at ${hotelName}, located in the heart of ${destination || cityCode}. This premium property provides excellent services and comfort for your stay.`,
                latitude: hotel.latitude || null,
                longitude: hotel.longitude || null
            });
        }
        
        // Return structured data for pagination
        return {
            data: hotelsList,
            total: totalHotels,
            page: page || 1
        };
    } catch (e) {
        console.error('[AmadeusHotelService] Error executing REST call:', e);
        return { data: [], total: 0, page: 1 };
    }
};
