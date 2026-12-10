import { AmadeusSession } from './src/services/amadeusSoap.service';

async function testSession() {
  const session = new AmadeusSession();
  
  try {
    console.log("=== 1. Starting Session & Retrieving PNR ===");
    // Using a dummy PNR or one from the environment if available
    const pnr = process.env.TEST_PNR || "6W5PQR"; // A typical Amadeus PNR format
    const pnrResult = await session.retrievePnr(pnr);
    console.log("PNR Retrieved successfully (or failed gracefully).");
    
    console.log("\n=== 2. Retrieving E-Ticket in same Session ===");
    const ticketResult = await session.retrieveETicket();
    console.log("E-Ticket Retrieved successfully.");
    
  } catch (err: any) {
    console.error("Error during session flow:");
    console.error(err.message || err);
  } finally {
    console.log("\n=== 3. Closing Session ===");
    try {
      await session.closeSession();
      console.log("Session closed.");
    } catch (err: any) {
      console.error("Error closing session:", err.message);
    }
  }
}

testSession();
