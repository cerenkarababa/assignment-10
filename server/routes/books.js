import mongoose from "mongoose";
import Book from "../models/Book.js";
import Author from "../models/Author.js";

const genres = [
  "fiction",
  "non-fiction",
  "science",
  "history",
  "fantasy",
  "other",
];

const allowedQueryParams = [
  "genre",
  "read",
  "author",
  "tag",
  "q",
  "sort",
  "order",
  "limit",
  "page",
];

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export async function listBooks(req, res, next) {
  try {
    const queryParams = Object.keys(req.query);
    const unknownParams = queryParams.filter(
      (param) => !allowedQueryParams.includes(param)
    );

    if (unknownParams.length > 0) {
      return res.status(400).json({
        error: `Unknown query parameter: ${unknownParams[0]}`,
      });
    }

    for (const param of queryParams) {
      if (Array.isArray(req.query[param])) {
        return res.status(400).json({
          error: `Query parameter "${param}" must not be repeated`,
        });
      }
    }

    const {
      genre,
      read,
      author,
      tag,
      q,
      sort = "createdAt",
      order = "desc",
      limit = "10",
      page = "1",
    } = req.query;

    const filter = { owner: req.user.id };

    if (genre !== undefined) {
      if (!genres.includes(genre)) {
        return res.status(400).json({ error: "Invalid genre" });
      }
      filter.genre = genre;
    }

    if (read !== undefined) {
      if (read !== "true" && read !== "false") {
        return res.status(400).json({
          error: 'Read must be "true" or "false"',
        });
      }
      filter.read = read === "true";
    }

    if (author !== undefined) {
      if (!mongoose.isValidObjectId(author)) {
        return res.status(400).json({ error: "Invalid author ID" });
      }
      filter.author = author;
    }

    if (tag !== undefined) {
      filter.tags = {
        $regex: escapeRegex(tag),
        $options: "i",
      };
    }

    if (q !== undefined) {
      const searchRegex = new RegExp(escapeRegex(q), "i");

      const matchingAuthors = await Author.find({
        name: searchRegex,
      }).select("_id");

      filter.$or = [
        { title: searchRegex },
        { tags: searchRegex },
        { author: { $in: matchingAuthors.map((item) => item._id) } },
      ];
    }

    const allowedSortFields = ["title", "year", "rating", "createdAt"];

    if (!allowedSortFields.includes(sort)) {
      return res.status(400).json({ error: "Invalid sort field" });
    }

    if (order !== "asc" && order !== "desc") {
      return res.status(400).json({
        error: 'Order must be "asc" or "desc"',
      });
    }

    const parsedLimit = Number(limit);
    const parsedPage = Number(page);

    if (
      !Number.isInteger(parsedLimit) ||
      parsedLimit < 1 ||
      parsedLimit > 50
    ) {
      return res.status(400).json({
        error: "Limit must be between 1 and 50",
      });
    }

    if (!Number.isInteger(parsedPage) || parsedPage < 1) {
      return res.status(400).json({
        error: "Page must be a positive integer",
      });
    }

    const sortDirection = order === "asc" ? 1 : -1;
    const sortOptions = { [sort]: sortDirection };
    const skip = (parsedPage - 1) * parsedLimit;

    const [books, totalCount] = await Promise.all([
      Book.find(filter)
        .populate("author", "name born")
        .sort(sortOptions)
        .skip(skip)
        .limit(parsedLimit),
      Book.countDocuments(filter),
    ]);

    res.set("X-Total-Count", totalCount.toString());
    return res.status(200).json(books);
  } catch (error) {
    next(error);
  }
}

export async function getBookStats(req, res, next) {
  try {
    const ownerId = new mongoose.Types.ObjectId(req.user.id);

    const [
      totalBooks,
      readBooks,
      unreadBooks,
      averageRating,
      genreStats,
    ] = await Promise.all([
      Book.countDocuments({ owner: req.user.id }),
      Book.countDocuments({ owner: req.user.id, read: true }),
      Book.countDocuments({ owner: req.user.id, read: false }),
      Book.aggregate([
        {
          $match: {
            owner: ownerId,
            rating: { $ne: null },
          },
        },
        {
          $group: {
            _id: null,
            average: { $avg: "$rating" },
          },
        },
      ]),
      Book.aggregate([
        { $match: { owner: ownerId } },
        {
          $group: {
            _id: "$genre",
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
    ]);

    const average =
      averageRating.length > 0 ? averageRating[0].average : 0;

    const byGenre = {};

    for (const genre of genreStats) {
      byGenre[genre._id] = genre.count;
    }

    return res.status(200).json({
      totalBooks,
      readBooks,
      unreadBooks,
      averageRating: Number(average.toFixed(2)),
      byGenre,
    });
  } catch (error) {
    next(error);
  }
}

export async function getBook(req, res, next) {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ error: "Invalid book ID" });
    }

    const book = await Book.findOne({
      _id: id,
      owner: req.user.id,
    }).populate("author", "name born");

    if (!book) {
      return res.status(404).json({ error: "Book not found" });
    }

    return res.status(200).json(book);
  } catch (error) {
    next(error);
  }
}

export async function createBook(req, res, next) {
  try {
    const { author } = req.body;

    if (!author || !mongoose.isValidObjectId(author)) {
      return res.status(400).json({
        error: "A valid author ID is required",
      });
    }

    const existingAuthor = await Author.findById(author);

    if (!existingAuthor) {
      return res.status(400).json({ error: "Author not found" });
    }

    const bookData = {
      title: req.body.title,
      author,
      year: req.body.year,
      genre: req.body.genre ?? "other",
      read: req.body.read ?? false,
      rating: req.body.rating ?? null,
      tags: req.body.tags ?? [],
      owner: req.user.id,
    };

    const book = await Book.create(bookData);
    await book.populate("author", "name born");

    res.location(`/api/books/${book.id}`);
    return res.status(201).json(book);
  } catch (error) {
    next(error);
  }
}

export async function updateBook(req, res, next) {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ error: "Invalid book ID" });
    }

    const book = await Book.findOne({
      _id: id,
      owner: req.user.id,
    });

    if (!book) {
      return res.status(404).json({ error: "Book not found" });
    }

    const {
      title,
      author,
      year,
      genre,
      read,
      rating,
      tags,
    } = req.body;

    if (!author || !mongoose.isValidObjectId(author)) {
      return res.status(400).json({
        error: "A valid author ID is required",
      });
    }

    const existingAuthor = await Author.findById(author);

    if (!existingAuthor) {
      return res.status(400).json({ error: "Author not found" });
    }

    book.title = title;
    book.author = author;
    book.year = year;
    book.genre = genre ?? "other";
    book.read = read ?? false;
    book.rating = read === false ? null : rating ?? null;
    book.tags = tags ?? [];

    await book.save();
    await book.populate("author", "name born");

    return res.status(200).json(book);
  } catch (error) {
    next(error);
  }
}

export async function patchBook(req, res, next) {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ error: "Invalid book ID" });
    }

    const book = await Book.findOne({
      _id: id,
      owner: req.user.id,
    });

    if (!book) {
      return res.status(404).json({ error: "Book not found" });
    }

    const allowedFields = [
      "title",
      "author",
      "year",
      "genre",
      "read",
      "rating",
      "tags",
    ];

    for (const field of allowedFields) {
      if (field in req.body) {
        book[field] = req.body[field];
      }
    }

    if (book.read === false) {
      book.rating = null;
    }

    if (req.body.author !== undefined) {
      if (!mongoose.isValidObjectId(req.body.author)) {
        return res.status(400).json({ error: "Invalid author ID" });
      }

      const existingAuthor = await Author.findById(req.body.author);

      if (!existingAuthor) {
        return res.status(400).json({ error: "Author not found" });
      }
    }

    await book.save();
    await book.populate("author", "name born");

    return res.status(200).json(book);
  } catch (error) {
    next(error);
  }
}

export async function deleteBook(req, res, next) {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ error: "Invalid book ID" });
    }

    const book = await Book.findOne({
      _id: id,
      owner: req.user.id,
    });

    if (!book) {
      return res.status(404).json({ error: "Book not found" });
    }

    await book.deleteOne();
    return res.status(204).send();
  } catch (error) {
    next(error);
  }
}