import mongoose from "mongoose";
import connectDB from "./config/db.js";
import Author from "./models/Author.js";
import Book from "./models/Book.js";

const authorsData = [
  { name: "George Orwell", born: 1903 },
  { name: "Jane Austen", born: 1775 },
  { name: "J.K. Rowling", born: 1965 },
  { name: "Isaac Asimov", born: 1920 },
];

const booksData = [
  {
    title: "1984",
    authorName: "George Orwell",
    year: 1949,
    genre: "fiction",
    read: true,
    rating: 5,
    tags: ["classic", "dystopian"],
  },
  {
    title: "Animal Farm",
    authorName: "George Orwell",
    year: 1945,
    genre: "fiction",
    read: true,
    rating: 4,
    tags: ["political", "classic"],
  },
  {
    title: "Pride and Prejudice",
    authorName: "Jane Austen",
    year: 1813,
    genre: "fiction",
    read: true,
    rating: 5,
    tags: ["romance", "classic"],
  },
  {
    title: "Emma",
    authorName: "Jane Austen",
    year: 1815,
    genre: "fiction",
    read: false,
    rating: null,
    tags: ["romance"],
  },
  {
    title: "Harry Potter and the Philosopher's Stone",
    authorName: "J.K. Rowling",
    year: 1997,
    genre: "fantasy",
    read: true,
    rating: 5,
    tags: ["magic", "fantasy"],
  },
  {
    title: "Harry Potter and the Chamber of Secrets",
    authorName: "J.K. Rowling",
    year: 1998,
    genre: "fantasy",
    read: false,
    rating: null,
    tags: ["magic"],
  },
  {
    title: "Foundation",
    authorName: "Isaac Asimov",
    year: 1951,
    genre: "science",
    read: true,
    rating: 4,
    tags: ["space", "science-fiction"],
  },
  {
    title: "I, Robot",
    authorName: "Isaac Asimov",
    year: 1950,
    genre: "science",
    read: false,
    rating: null,
    tags: ["robots", "science-fiction"],
  },
];

const seedDatabase = async () => {
  try {
    await connectDB();

    const authors = {};

    for (const authorData of authorsData) {
      const author = await Author.findOneAndUpdate(
        { name: authorData.name },
        { $set: authorData },
        { upsert: true, returnDocument: "after", runValidators: true }
      );

      authors[authorData.name] = author;
    }

    for (const bookData of booksData) {
      const author = authors[bookData.authorName];

      await Book.findOneAndUpdate(
        { title: bookData.title, author: author._id },
        {
          $set: {
            title: bookData.title,
            author: author._id,
            year: bookData.year,
            genre: bookData.genre,
            read: bookData.read,
            rating: bookData.rating,
            tags: bookData.tags,
          },
        },
        {
          upsert: true,
          returnDocument: "after",
          runValidators: true,
          collation: { locale: "en", strength: 2 },
        }
      );
    }

    console.log("Seed completed successfully.");
    console.log(`Authors processed: ${authorsData.length}`);
    console.log(`Books processed: ${booksData.length}`);
  } catch (error) {
    console.error("Seed failed:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
    console.log("MongoDB connection closed.");
  }
};

seedDatabase();
