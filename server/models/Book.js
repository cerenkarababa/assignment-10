import mongoose from "mongoose";
import modelOptions from "./modelOptions.js";

const bookSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Book title is required."],
      trim: true,
      minlength: [1, "Book title cannot be empty."],
      maxlength: [100, "Book title cannot exceed 100 characters."],
    },
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Author",
      required: [true, "Author is required."],
    },

    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    year: {
      type: Number,
      min: [1000, "Year must be 1000 or later."],
      max: [new Date().getFullYear(), "Year cannot be in the future."],
      validate: {
        validator: Number.isInteger,
        message: "Year must be an integer.",
      },
    },
    genre: {
      type: String,
      enum: ["fiction", "non-fiction", "science", "history", "fantasy", "other"],
      default: "other",
    },
    read: {
      type: Boolean,
      default: false,
    },
    rating: {
      type: Number,
      default: null,
      validate: {
        validator(value) {
          if (value === null) return true;

          return (
            this.read &&
            Number.isInteger(value) &&
            value >= 1 &&
            value <= 5
          );
        },
        message: "Rating must be an integer from 1 to 5 and can only be set for read books.",
      },
    },
    tags: {
      type: [
        {
          type: String,
          trim: true,
          lowercase: true,
          minlength: [1, "Tags cannot be empty."],
          maxlength: [20, "Tags cannot exceed 20 characters."],
        },
      ],
      default: [],
      validate: {
        validator(tags) {
          return tags.length <= 5;
        },
        message: "A book cannot have more than 5 tags.",
      },
    },
  },
  modelOptions
);

bookSchema.index(
  { owner: 1, title: 1, author: 1 },
  { unique: true, collation: { locale: "en", strength: 2 } }
);
const Book = mongoose.model("Book", bookSchema);

export default Book;
