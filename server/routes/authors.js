
import mongoose from "mongoose";
import Author from "../models/Author.js";
import Book from "../models/Book.js";

export async function listAuthors(req, res, next) {
  try {
    const authors = await Author.find().sort({ name: 1 });
    return res.status(200).json(authors);
  } catch (error) {
    next(error);
  }
}

export async function getAuthor(req, res, next) {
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
}

export async function createAuthor(req, res, next) {
  try {
    const author = await Author.create({
      name: req.body.name,
      born: req.body.born,
    });

    res.location(`/api/authors/${author.id}`);
    return res.status(201).json(author);
  } catch (error) {
    next(error);
  }
}

export async function updateAuthor(req, res, next) {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ error: "Invalid author ID" });
    }

    const author = await Author.findById(id);

    if (!author) {
      return res.status(404).json({ error: "Author not found" });
    }

    if (req.body.name !== undefined) {
      author.name = req.body.name;
    }

    if (req.body.born !== undefined) {
      author.born = req.body.born;
    }

    await author.save();

    return res.status(200).json(author);
  } catch (error) {
    next(error);
  }
}

export async function deleteAuthor(req, res, next) {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ error: "Invalid author ID" });
    }

    const author = await Author.findById(id);

    if (!author) {
      return res.status(404).json({ error: "Author not found" });
    }

    const linkedBooks = await Book.exists({ author: id });

    if (linkedBooks) {
      return res.status(409).json({
        error: "Cannot delete author because books are linked to this author",
      });
    }

    await author.deleteOne();

    return res.status(204).send();
  } catch (error) {
    next(error);
  }
}
