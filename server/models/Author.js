import mongoose from "mongoose";
import modelOptions from "./modelOptions.js";

const authorSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Author name is required."],
      trim: true,
      minlength: [1, "Author name cannot be empty."],
      maxlength: [100, "Author name cannot exceed 100 characters."],
      unique: true,
    },
    born: {
      type: Number,
      min: [1000, "Birth year must be 1000 or later."],
      max: [new Date().getFullYear(), "Birth year cannot be in the future."],
      validate: {
        validator: Number.isInteger,
        message: "Birth year must be an integer.",
      },
    },
  },
  modelOptions
);

const Author = mongoose.model("Author", authorSchema);

export default Author;
