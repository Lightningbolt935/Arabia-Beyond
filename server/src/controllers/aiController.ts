import { Request, Response } from "express";
import { generateAIResponse } from "../services/aiService";
import axios from "axios";

export const chatController = async (req: Request, res: Response) => {
  try {
    const { message, history, savedTravelers } = req.body;

    if (!message) {
      return res.status(400).json({ error: "Message is required" });
    }

    const aiResponse = await generateAIResponse(message, history || [], savedTravelers);
    console.log('[AI Chat] Response:', JSON.stringify({
      stage: aiResponse.booking_stage,
      search: aiResponse.search_triggered,
      redirect: aiResponse.redirect_to_payment,
      selectedFlight: aiResponse.selected_flight_index,
    }));

    // If AI triggers a live flight search, call the internal SOAP endpoint
    // Guard against the AI hallucinating search_triggered=true in later stages
    let searchTriggered = aiResponse?.search_triggered === true || aiResponse?.search_triggered === "true";
    if (["select", "seat_selection", "meal_selection", "contact", "confirm"].includes(aiResponse?.booking_stage)) {
      searchTriggered = false;
    }

    if (searchTriggered && aiResponse.search_params) {
      try {
        const p = aiResponse.search_params as any;
        console.log('[AI Chat] Searching flights:', p);

        // Call the unified flight search endpoint (Galileo + Amadeus + fallback)
        const serverPort = process.env.PORT || 3000;
        const searchRes = await axios.get(`http://localhost:${serverPort}/api/search/flights`, {
          params: {
            origin: p.origin,
            destination: p.destination,
            departureDate: p.departureDate,
            returnDate: p.returnDate || undefined,
            adults: p.adults || 1,
          },
          timeout: 35000,
        });

        const rawFlights = Array.isArray(searchRes.data?.data) ? searchRes.data.data : [];
        const extractHHMM = (iso?: string) => {
          const m = (iso || '').match(/T(\d{2}:\d{2})/);
          return m ? m[1] : iso || '--:--';
        };
        const formatMins = (mins: number) => {
          if (!mins) return '--';
          const h = Math.floor(mins / 60);
          const m = mins % 60;
          return h > 0 ? `${h}h ${m}m` : `${m}m`;
        };
        const flights = rawFlights.slice(0, 8).map((f: any) => ({
          airline: f.airlineCode || 'Airline',
          airlineCode: f.airlineCode,
          price: String(f.price ?? 'N/A'),
          currency: f.currency || 'GBP',
          departureTime: extractHHMM(f.departureTime),
          arrivalTime: extractHHMM(f.arrivalTime),
          departureDate: (f.departureTime || '').slice(0, 10) || p.departureDate,
          arrivalDate: (f.arrivalTime || '').slice(0, 10) || p.departureDate,
          duration: formatMins(f.durationMinutes),
          stops: f.stops || 0,
          origin: f.origin,
          destination: f.destination,
          flightNumbers: f.flightNumber || '',
        }));
        console.log(`[AI Chat] Found ${flights.length} flights`);
        aiResponse.flight_results = flights;

        // If we got flights, tell the AI to present them
        if (flights.length > 0) {
          aiResponse.booking_stage = "select";
          // Build a summary for the AI message
          const flightSummary = flights.slice(0, 5).map((f: any, i: number) =>
            `${i + 1}. ${f.airline} (${f.flightNumbers}) — ${f.departureTime} → ${f.arrivalTime}, ${f.duration}, ${f.stops === 0 ? 'Direct' : f.stops + ' stop(s)'}, ${f.currency} ${f.price}`
          ).join('\n');
          aiResponse.message += `\n\nHere are the available flights:\n${flightSummary}\n\nWhich flight would you like to book? Just tell me the number.`;
          aiResponse.suggested_chips = flights.slice(0, 3).map((_: any, i: number) => `Flight ${i + 1}`);
        } else {
          aiResponse.message += '\n\nI couldn\'t find any flights for those dates. Would you like to try different dates?';
          aiResponse.suggested_chips = ['Try different dates', 'Change destination'];
        }
      } catch (e: any) {
        console.error('[AI Chat] SOAP search failed:', e?.message || e);
        aiResponse.message += '\n\nI had trouble searching for flights. Please try again.';
        aiResponse.flight_results = [];
      }
    }

    res.json(aiResponse);

  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Internal Server Error" });
  }
};
