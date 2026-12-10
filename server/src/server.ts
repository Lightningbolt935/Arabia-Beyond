import "./env"; // ← MUST be first: loads .env before any service reads process.env
import express from "express";
import fs from "fs";
import helmet from "helmet";
import cors from "cors";
import aiRoutes from "./routes/aiRoutes";
import amadeusRoutes from "./routes/amadeusRoutes";
import flightAlertRoutes from "./routes/flightAlertRoutes";
import loyaltyRoutes from "./routes/loyaltyRoutes";
import otpRoutes from "./routes/otpRoutes";
import authRoutes from "./routes/authRoutes";
import adminRoutes from "./routes/adminRoutes";
import paymentRoutes from "./routes/paymentRoutes";
import visionRoutes from "./routes/visionRoutes";
import receiptRoutes from "./routes/receiptRoutes";
import galileoRoutes from "./routes/galileoRoutes";
import searchRoutes from "./routes/searchRoutes";
import hotelRoutes from "./routes/hotelRoutes";
import ticketQueueRoutes from "./routes/ticketQueueRoutes";
import { startQueueScheduler } from "./services/ticketQueueService";
import { errorHandler } from "./middleware/errorHandler";
import path from 'path';

const app = express();
const PORT = process.env.PORT || 3000;

app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "https://accounts.google.com", "https://appleid.cdn-apple.com"],
        imgSrc: ["'self'", "data:", "https://images.unsplash.com", "https://www.transparenttextures.com", "https://images.kiwi.com"],
        connectSrc: ["'self'", "https://open.er-api.com", "http://localhost:3000", "https://*.azurewebsites.net"],
        frameSrc: ["'self'", "https://accounts.google.com", "https://appleid.cdn-apple.com"],
        objectSrc: ["'none'"],
      },
    },
  })
);
app.use(cors());
app.use(express.json());

// Heartbeat logging for debugging hangs
app.use((req, res, next) => {
  console.log(`[Server] 📡 Incoming: ${req.method} ${req.path}`);
  next();
});

// Routes
app.use("/api/ai", aiRoutes);
app.use("/api/amadeus", amadeusRoutes);
app.use("/api/alerts", flightAlertRoutes);
app.use("/api/loyalty", loyaltyRoutes);
app.use("/api/otp", otpRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/payment", paymentRoutes);
app.use("/api/vision", visionRoutes);
app.use("/api/receipts", receiptRoutes);
app.use("/api/galileo", galileoRoutes);
app.use("/api/search", searchRoutes);
app.use("/api/hotels", hotelRoutes);
app.use("/api/queue", ticketQueueRoutes);

// serve client production build if present
const clientDistLocal = path.join(__dirname, '..', '..', 'client', 'dist');
const clientDistDeploy = path.join(__dirname, '..', 'public');
const clientDist = fs.existsSync(clientDistDeploy) ? clientDistDeploy : clientDistLocal;

try {
  if (fs.existsSync(path.join(clientDist, 'index.html'))) {
    app.use(express.static(clientDist));
    // SPA fallback (avoid Express 5 path-to-regexp error on bare '*')
    app.use((req, res, next) => {
      if (req.method !== 'GET' || req.path.startsWith('/api/')) return next();
      res.sendFile(path.join(clientDist, 'index.html'));
    });
    console.log('Static client serving from', clientDist);
  } else {
    console.warn('Client dist not found; skipping static serve');
  }
} catch (err) {
  console.warn('Client dist not found; skipping static serve');
}

    app.get('/api/amadeus/__test', (req, res) => res.send('amadeus-mount-ok'));

    app.get("/", (req, res) => {
      res.send("API is Running");
    });

    app.use(errorHandler);

    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
      // Start 96-hour ticket issuance queue scheduler
      startQueueScheduler();
    });