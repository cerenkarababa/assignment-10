import express from "express";
import mongoose from "mongoose";
import Book from "../models/Book.js";
import Author from "../models/Author.js";

const router = express.Router();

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

// GET /api/books
router.get("/", async (req, res, next) => {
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

    const filter = {};

    // Genre filter
    if (genre !== undefined) {
      if (!genres.includes(genre)) {
        return res.status(400).json({
          error: "Invalid genre",
        });
      }

      filter.genre = genre;
    }

    // Read filter
    if (read !== undefined) {
      if (read !== "true" && read !== "false") {
        return res.status(400).json({
          error: 'Read must be "true" or "false"',
        });
      }

      filter.read = read === "true";
    }

    // Author filter
    if (author !== undefined) {
      if (!mongoose.isValidObjectId(author)) {
        return res.status(400).json({
          error: "Invalid author ID",
        });
      }

      filter.author = author;
    }

    // Tag filter
    if (tag !== undefined) {
      filter.tags = {
        $regex: escapeRegex(tag),
        $options: "i",
      };
    }

   // Search filter: title, author name, and tags
if (q !== undefined) {
  const searchRegex = new RegExp(escapeRegex(q), "i");

  const matchingAuthors = await Author.find({
    name: searchRegex,
  }).select("_id");

  filter.$or = [
    { title: searchRegex },
    { tags: searchRegex },
    { author: { $in: matchingAuthors.map((author) => author._id) } },
  ];
}

    // Sorting
    const allowedSortFields = [
      "title",
      "year",
      "rating",
      "createdAt",
    ];

    if (!allowedSortFields.includes(sort)) {
      return res.status(400).json({
        error: "Invalid sort field",
      });
    }

    if (order !== "asc" && order !== "desc") {
      return res.status(400).json({
        error: 'Order must be "asc" or "desc"',
      });
    }

    // Pagination validation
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

    if (
      !Number.isInteger(parsedPage) ||
      parsedPage < 1
    ) {
      return res.status(400).json({
        error: "Page must be a positive integer",
      });
    }

    const sortDirection = order === "asc" ? 1 : -1;

    const sortOptions = {
      [sort]: sortDirection,
    };

    const skip = (parsedPage - 1) * parsedLimit;

    // Get books and total count concurrently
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
});

// GET /api/books/stats
router.get("/stats", async (req, res, next) => {
  try {
    const [
      totalBooks,
      readBooks,
      unreadBooks,
      averageRating,
      genreStats,
    ] = await Promise.all([
      Book.countDocuments(),

      Book.countDocuments({
        read: true,
      }),

      Book.countDocuments({
        read: false,
      }),

      Book.aggregate([
        {
          $match: {
            rating: {
              $ne: null,
            },
          },
        },
        {
          $group: {
            _id: null,
            average: {
              $avg: "$rating",
            },
          },
        },
      ]),

      Book.aggregate([
        {
          $group: {
            _id: "$genre",
            count: {
              $sum: 1,
            },
          },
        },
        {
          $sort: {
            _id: 1,
          },
        },
      ]),
    ]);

    const average =
      averageRating.length > 0
        ? averageRating[0].average
        : 0;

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
});

// GET /api/books/:id
router.get("/:id", async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        error: "Invalid book ID",
      });
    }

    const book = await Book.findById(id).populate(
      "author",
      "name born"
    );

    if (!book) {
      return res.status(404).json({
        error: "Book not found",
      });
    }

    return res.status(200).json(book);
  } catch (error) {
    next(error);
  }
});

// POST /api/books
router.post("/", async (req, res, next) => {
  try {
    const { author } = req.body;

    if (!author || !mongoose.isValidObjectId(author)) {
      return res.status(400).json({
        error: "A valid author ID is required",
      });
    }

    const existingAuthor = await Author.findById(author);

    if (!existingAuthor) {
      return res.status(400).json({
        error: "Author not found",
      });
    }

    const book = await Book.create(req.body);

    await book.populate("author", "name born");

    res.location(`/api/books/${book.id}`);

    return res.status(201).json(book);
  } catch (error) {
    next(error);
  }
});

// PUT /api/books/:id
router.put("/:id", async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        error: "Invalid book ID",
      });
    }

    const book = await Book.findById(id);

    if (!book) {
      return res.status(404).json({
        error: "Book not found",
      });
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

    // Validate author ID
    if (!author || !mongoose.isValidObjectId(author)) {
      return res.status(400).json({
        error: "A valid author ID is required",
      });
    }

    // Check author existence
    const existingAuthor = await Author.findById(author);

    if (!existingAuthor) {
      return res.status(400).json({
        error: "Author not found",
      });
    }

    // Replace all book fields
    book.title = title;
    book.author = author;
    book.year = year;
    book.genre = genre ?? "other";
    book.read = read ?? false;
    book.rating = rating ?? null;
    book.tags = tags ?? [];

    await book.save();

    await book.populate("author", "name born");

    return res.status(200).json(book);
  } catch (error) {
    next(error);
  }
});

// PATCH /api/books/:id
router.patch("/:id", async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        error: "Invalid book ID",
      });
    }

    const book = await Book.findById(id);

    if (!book) {
      return res.status(404).json({
        error: "Book not found",
      });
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

    // Update only the provided fields
    for (const field of allowedFields) {
      if (field in req.body) {
        book[field] = req.body[field];
      }
    }

    // Clear rating if book is unread
    if (book.read === false) {
      book.rating = null;
    }

    // Validate author if changed
    if (req.body.author !== undefined) {
      if (!mongoose.isValidObjectId(req.body.author)) {
        return res.status(400).json({
          error: "Invalid author ID",
        });
      }

      const existingAuthor = await Author.findById(
        req.body.author
      );

      if (!existingAuthor) {
        return res.status(400).json({
          error: "Author not found",
        });
      }
    }

    await book.save();

    await book.populate("author", "name born");

    return res.status(200).json(book);
  } catch (error) {
    next(error);
  }
});

// DELETE /api/books/:id
router.delete("/:id", async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        error: "Invalid book ID",
      });
    }

    const book = await Book.findById(id);

    if (!book) {
      return res.status(404).json({
        error: "Book not found",
      });
    }

    await book.deleteOne();

    return res.status(204).send();
  } catch (error) {
    next(error);
  }
});

export default router;