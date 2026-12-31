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
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
    return callback(new Error("Origin is not allowed by CORS"));
  },
}));

app.use(express.json());

if (process.env.NODE_ENV === "production") {
  app.set("trust proxy", 1);
}

app.get("/health", (_req, res) => {
  res.status(200).json({ status: "ok", service: "notenest-api" });
});

app.use("/api", rateLimiter);
app.use("/api/notes", requireAuth, notesRoutes);

connectDB()
  .then(() => {
    app.listen(PORT, () => {
      console.log("NoteNest API listening on port " + PORT);
    });
  })
  .catch((error) => {
    console.error("Failed to connect to MongoDB:", error);
    process.exit(1);
  });
