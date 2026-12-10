import { Router } from "express";
import { extractBookingFromReceipt } from "../services/aiService";

const router = Router();

router.post("/extract", async (req, res) => {
  try {
    const { base64Data, mimeType } = req.body;

    if (!base64Data || !mimeType) {
      return res.status(400).json({ error: "Missing file data or mime type." });
    }

    const bookingData = await extractBookingFromReceipt(base64Data, mimeType);
    res.json(bookingData);
  } catch (error: any) {
    console.error("[Receipt Extract] Error:", error.message);
    res.status(500).json({ error: error.message || "Failed to extract booking details." });
  }
});

export default router;
