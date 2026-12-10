import { Request, Response } from 'express';
import { searchAmadeusHotels } from '../services/amadeusHotelService';

export const getHotels = async (req: Request, res: Response) => {
    try {
        const { destination, checkIn, checkOut, rooms, adults, page, hotelName } = req.query;

        // Call the Amadeus service
        const hotelsResult = await searchAmadeusHotels({
            destination: destination as string,
            checkIn: checkIn as string,
            checkOut: checkOut as string,
            rooms: rooms ? parseInt(rooms as string) : 1,
            adults: adults ? parseInt(adults as string) : 1,
            page: page ? parseInt(page as string) : 1,
            hotelName: hotelName as string
        });

        res.json({
            success: true,
            data: hotelsResult.data,
            total: hotelsResult.total,
            page: hotelsResult.page,
            source: 'Amadeus REST API'
        });

    } catch (error: any) {
        console.error('Error fetching Amadeus Hotels:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to search hotels via Amadeus'
        });
    }
};
