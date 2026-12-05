import express from "express";
import cors from "cors";
import { pathToFileURL } from "node:url";

import connectDB from "./config/db.js";
import Book from "./models/Book.js";
import Author from "./models/Author.js";

import authorRoutes from "./routes/authors.js";
import bookRoutes from "./routes/books.js";
import { register, login, me } from "./routes/auth.js";
import requireAuth from "./middleware/requireAuth.js";

const app = express();
export { app };

const PORT = process.env.PORT || 3000;
// Validate JWT secret
if (
  !process.env.JWT_SECRET ||
  Buffer.byteLength(process.env.JWT_SECRET, "utf8") < 32
) {
  console.error("JWT_SECRET must be at least 32 bytes long.");
  process.exit(1);
}

const CLIENT_ORIGIN =
  process.env.CLIENT_ORIGIN || "http://localhost:5173";

// Middleware
app.use(cors({ origin: CLIENT_ORIGIN }));
app.use(express.json());

// Health check
app.get("/api/health", (req, res) => {
  return res.status(200).json({
    message: "Reading List API is running",
  });
});
// Authentication routes
app.post("/api/auth/register", register);
app.post("/api/auth/login", login);
app.get("/api/auth/me", requireAuth, me);

// API routes
app.use("/api/authors", authorRoutes);
app.use("/api/books", bookRoutes);

// Unknown API routes
app.use("/api", (req, res) => {
  return res.status(404).json({
    error: "Not found",
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err);

  // Invalid JSON
  if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
    return res.status(400).json({
      error: "Invalid JSON body",
    });
  }

  // Mongoose validation errors
  if (err.name === "ValidationError") {
    return res.status(400).json({
      error: err.message,
    });
  }

  // Mongoose cast errors
  if (err.name === "CastError") {
    return res.status(400).json({
      error: err.message,
    });
  }

  // Duplicate key errors
  if (err.code === 11000) {
    return res.status(409).json({
      error: "Duplicate value already exists",
    });
  }

  return res.status(500).json({
    error: "Something went wrong",
  });
});

// Start server
const startServer = async () => {
  try {
    await connectDB();

    // Ensure database indexes are created before server starts
    await Promise.all([
      Author.init(),
      Book.init(),
    ]);

    app.listen(PORT, () => {
      console.log(`Reading List API running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Server startup failed:", error.message);
    process.exit(1);
  }
};

// Run server only when this file is executed directly
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  startServer();
}