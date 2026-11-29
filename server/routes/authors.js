import express from "express";
import mongoose from "mongoose";
import Author from "../models/Author.js";
import Book from "../models/Book.js";

const router = express.Router();

// GET /api/authors
router.get("/", async (req, res, next) => {
  try {
    const authors = await Author.find().sort({ name: 1 });

    return res.status(200).json(authors);
  } catch (error) {
    next(error);
  }
});

// GET /api/authors/:id
router.get("/:id", async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ error: "Invalid author ID" });
    }

    const author = await Author.findById(id);

    if (!author) {
      return res.status(404).json({ error: "Author not found" });
    }

    return res.status(200).json(author);
  } catch (error) {
    next(error);
  }
});

// POST /api/authors
router.post("/", async (req, res, next) => {
  try {
    const author = await Author.create(req.body);

    return res
      .status(201)
      .location(`/api/authors/${author.id}`)
      .json(author);
  } catch (error) {
    next(error);
  }
});

// PUT /api/authors/:id
router.put("/:id", async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ error: "Invalid author ID" });
    }

    const author = await Author.findById(id);

    if (!author) {
      return res.status(404).json({ error: "Author not found" });
    }

    author.name = req.body.name;
    author.born = req.body.born;

    await author.save();

    return res.status(200).json(author);
  } catch (error) {
    next(error);
  }
});

// DELETE /api/authors/:id
router.delete("/:id", async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ error: "Invalid author ID" });
    }

    const author = await Author.findById(id);

    if (!author) {
      return res.status(404).json({ error: "Author not found" });
    }

    const booksByAuthor = await Book.exists({ author: id });

    if (booksByAuthor) {
      return res.status(409).json({
        error: "Cannot delete author because they have books",
      });
    }

    await author.deleteOne();

    return res.status(204).send();
  } catch (error) {
    next(error);
  }
});

export default router;
