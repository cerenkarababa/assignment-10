
import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import { pathToFileURL } from "node:url";

import connectDB from "./config/db.js";
import Author from "./models/Author.js";
import Book from "./models/Book.js";

import { register, login, me } from "./routes/auth.js";

import {
  listAuthors,
  getAuthor,
  createAuthor,
  updateAuthor,
  deleteAuthor,
} from "./routes/authors.js";

import {
  listBooks,
  getBookStats,
  getBook,
  createBook,
  updateBook,
  patchBook,
  deleteBook,
} from "./routes/books.js";

import requireAuth from "./middleware/requireAuth.js";
import requireRole from "./middleware/requireRole.js";

const app = express();

export { app };

const PORT = process.env.PORT || 3000;
const CLIENT_ORIGIN =
  process.env.CLIENT_ORIGIN || "http://localhost:5173";

if (
  !process.env.JWT_SECRET ||
  Buffer.byteLength(process.env.JWT_SECRET, "utf8") < 32
) {
  console.error("JWT_SECRET must be at least 32 bytes long.");
  process.exit(1);
}

// Middleware
app.use(cors({ origin: CLIENT_ORIGIN }));
app.use(express.json());

// Health check
app.get("/api/health", (req, res) => {
  return res.status(200).json({ status: "ok" });
});

// Authentication
app.post("/api/auth/register", register);
app.post("/api/auth/login", login);
app.get("/api/auth/me", requireAuth, me);

// Authors
app.get("/api/authors", requireAuth, listAuthors);
app.get("/api/authors/:id", requireAuth, getAuthor);
app.post("/api/authors", requireAuth, createAuthor);

app.put(
  "/api/authors/:id",
  requireAuth,
  requireRole("admin"),
  updateAuthor
);

app.patch(
  "/api/authors/:id",
  requireAuth,
  requireRole("admin"),
  updateAuthor
);

app.delete(
  "/api/authors/:id",
  requireAuth,
  requireRole("admin"),
  deleteAuthor
);

// Books - all endpoints require authentication
app.get("/api/books", requireAuth, listBooks);
app.get("/api/books/stats", requireAuth, getBookStats);
app.get("/api/books/:id", requireAuth, getBook);

app.post("/api/books", requireAuth, createBook);

app.put("/api/books/:id", requireAuth, updateBook);
app.patch("/api/books/:id", requireAuth, patchBook);

app.delete("/api/books/:id", requireAuth, deleteBook);

// API 404
app.use("/api", (req, res) => {
  return res.status(404).json({ error: "Not found" });
});

// Error handler
app.use((err, req, res, next) => {
  console.error(err);

  if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
    return res.status(400).json({ error: "Invalid JSON body" });
  }

  if (err instanceof mongoose.Error.ValidationError) {
    return res.status(400).json({ error: err.message });
  }

  if (err instanceof mongoose.Error.CastError) {
    return res.status(400).json({ error: "Invalid ID" });
  }

  if (err.code === 11000) {
    return res.status(409).json({ error: "Duplicate value" });
  }

  return res.status(500).json({ error: "Internal server error" });
});

// Start server
const startServer = async () => {
  try {
    await connectDB();

    await Promise.all([Author.init(), Book.init()]);

    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Failed to start server:", error);
    process.exit(1);
  }
};

// Start only when executed directly
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  startServer();
}
