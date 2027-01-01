import express from "express";
import dotenv from "dotenv";
import cors from "cors";

import notesRoutes from "./routes/notesRoutes.js";
import { connectDB } from "./config/db.js";
import rateLimiter from "./middleware/rateLimiter.js";
import requireAuth from "./middleware/requireAuth.js";

dotenv.config({ quiet: true });

const app = express();
const PORT = process.env.PORT || 5001;

const defaultOrigins = [
  "http://localhost:5173",
  "https://note-nest-eight-zeta.vercel.app",
];
const allowedOrigins = (process.env.CORS_ORIGIN || defaultOrigins.join(","))
  .split(",")
  .map((origin) => origin.trim().replace(/\/$/, ""))
  .filter(Boolean);

app.disable("x-powered-by");
app.use((req, res, next) => {
  res.set({
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "X-Frame-Options": "DENY",
    "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
    "Cache-Control": "no-store",
  });
  next();
});

app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin.replace(/\/$/, ""))) {
      return callback(null, true);
    }
    const error = new Error("Origin is not allowed by CORS.");
    error.status = 403;
    return callback(error);
  },
}));

app.use(express.json({ limit: "512kb" }));

if (process.env.NODE_ENV === "production") {
  app.set("trust proxy", 1);
}

app.get("/health", (_req, res) => {
  res.status(200).json({ status: "ok", service: "notenest-api" });
});

app.use("/api", rateLimiter);
app.use("/api/notes", requireAuth, notesRoutes);

app.use("/api", (_req, res) => {
  res.status(404).json({ message: "API endpoint not found." });
});

app.use((error, _req, res, _next) => {
  if (res.headersSent) return;
  if (error.type === "entity.too.large") {
    return res.status(413).json({ message: "Request body is too large." });
  }
  const status = Number.isInteger(error.status) ? error.status : 500;
  if (status >= 500) console.error("Unhandled API error:", error);
  return res.status(status).json({
    message: status === 403 ? "This origin is not allowed." : "Something went wrong. Please try again.",
  });
});

connectDB()
  .then(() => {
    app.listen(PORT, () => {
      console.log("NoteNest API listening on port " + PORT);
    });
  })
  .catch((error) => {
    console.error("Failed to start NoteNest API:", error);
    process.exit(1);
  });
