import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import aiRoutes from "./src/routes/aiRoutes";
import amadeusRoutes from "./src/routes/amadeusRoutes";
import paymentRoutes from "./src/routes/paymentRoutes";
import stubaRoutes from "./src/routes/stubaRoutes";
import otpRoutes from "./src/routes/otpRoutes";
import authRoutes from "./src/routes/authRoutes";
import galileoRoutes from "./src/routes/galileoRoutes";
import searchRoutes from "./src/routes/searchRoutes";
import loyaltyRoutes from "./src/routes/loyaltyRoutes";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
const allowedOrigins = [
  "http://localhost:5173",
  "http://localhost:5174",
  process.env.FRONTEND_URL
].filter(Boolean) as string[];

app.use(cors({
  origin: allowedOrigins.length > 0 ? allowedOrigins : true,
  credentials: true
}));
app.use(express.json());

// Routes
app.use("/api/ai", aiRoutes);
app.use("/api/amadeus", amadeusRoutes);
app.use("/api/payment", paymentRoutes);
app.use("/api/stuba", stubaRoutes);
app.use("/api/otp", otpRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/galileo", galileoRoutes);
app.use("/api/search", searchRoutes);
app.use("/api/loyalty", loyaltyRoutes);

// sanity test route for Amadeus mount
app.get('/api/amadeus/__test', (req, res) => res.send('amadeus-mount-ok'));

// Health Check
app.get("/", (req, res) => {
  res.send("Carlton Leisures API is Running ✈️");
});

// Keep process alive — catch unhandled errors
process.on('uncaughtException', (err) => {
  console.error('Uncaught Exception:', err);
});
process.on('unhandledRejection', (reason) => {
  console.error('Unhandled Rejection:', reason);
});

const server = app.listen(PORT, () => {
  console.log(`\n🚀 Server API:  http://localhost:${PORT}`);
  console.log(`🌐 Client UI:   http://localhost:5173\n`);
});

server.on('error', (err: any) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`❌ Port ${PORT} is already in use! Run: npx kill-port ${PORT}`);
  } else {
    console.error('Server error:', err);
  }
});

// Keep the process alive
process.stdin.resume();