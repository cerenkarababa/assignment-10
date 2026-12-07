import { useEffect, useState } from "react";

import {
  getBooks,
  getStats,
  createBook,
  updateBook,
  patchBook,
  deleteBook,
} from "./api/books";

import {
  getAuthors,
  createAuthor,
  updateAuthor,
  deleteAuthor,
} from "./api/authors";

import "./App.css";
import { useAuth } from "./AuthContext.jsx";
import AuthPage from "./AuthPage.jsx";

function ReadingListApp() {
  const { user, logout } = useAuth();
  const [books, setBooks] = useState([]);
  const [authors, setAuthors] = useState([]);

  const [loading, setLoading] = useState(true);
  const [authorsLoading, setAuthorsLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [genre, setGenre] = useState("");
  const [read, setRead] = useState("");
  const [authorFilter, setAuthorFilter] = useState("");
  const [sort, setSort] = useState("createdAt");
  const [order, setOrder] = useState("desc");

  // Pagination
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [totalCount, setTotalCount] = useState(0);

  const totalPages = Math.max(1, Math.ceil(totalCount / limit));

  const [stats, setStats] = useState(null);
  const [statsError, setStatsError] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [expandedBookId, setExpandedBookId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  // Author management
  const [showAuthors, setShowAuthors] = useState(false);
  const [showAuthorForm, setShowAuthorForm] = useState(false);
  const [savingAuthor, setSavingAuthor] = useState(false);
  const [authorError, setAuthorError] = useState("");
  const [editingAuthorId, setEditingAuthorId] = useState(null);

  const [authorForm, setAuthorForm] = useState({
    name: "",
    born: "",
  });

  const [activeBookId, setActiveBookId] = useState(null);
  const [editingBookId, setEditingBookId] = useState(null);

  const [newBook, setNewBook] = useState({
    title: "",
    author: "",
    year: "",
    genre: "fiction",
    tags: "",
  });

  const [editBook, setEditBook] = useState({
    title: "",
    author: "",
    year: "",
    genre: "fiction",
    read: false,
    rating: null,
    tags: "",
  });

  // Load books from the API
  async function loadBooks(signal) {
    try {
      setLoading(true);
      setError("");

      const result = await getBooks(
        {
          q: search,
          genre,
          read,
          author: authorFilter,
          sort,
          order,
          page,
          limit,
        },
        signal
      );

      setBooks(result.books);
      setTotalCount(result.total);
    } catch (err) {
      if (err.name !== "AbortError") {
        setError(err.message);
      }
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
      }
    }
  }

  // Load authors from the API
  async function loadAuthors() {
    try {
      setAuthorsLoading(true);

      const data = await getAuthors();
      setAuthors(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setAuthorsLoading(false);
    }
  }

  // Handle author form changes
  function handleAuthorInputChange(event) {
    const { name, value } = event.target;

    setAuthorForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  // Open the author form for editing
  function handleEditAuthor(author) {
    setEditingAuthorId(author.id);

    setAuthorForm({
      name: author.name,
      born: author.born ?? "",
    });

    setShowAuthorForm(true);
    setAuthorError("");
  }

  // Add or update an author
  async function handleSaveAuthor(event) {
    event.preventDefault();

    try {
      setSavingAuthor(true);
      setAuthorError("");

      const authorData = {
        name: authorForm.name.trim(),
      };

      if (authorForm.born !== "") {
        authorData.born = Number(authorForm.born);
      }

      if (editingAuthorId) {
        await updateAuthor(editingAuthorId, authorData);
      } else {
        await createAuthor(authorData);
      }

      await loadAuthors();

      setAuthorForm({
        name: "",
        born: "",
      });

      setEditingAuthorId(null);
      setShowAuthorForm(false);
    } catch (err) {
      setAuthorError(err.message);
    } finally {
      setSavingAuthor(false);
    }
  }

  // Delete an author
  async function handleDeleteAuthor(author) {
    const confirmed = window.confirm(
      `Are you sure you want to delete ${author.name}?`
    );

    if (!confirmed) return;

    try {
      setAuthorError("");

      await deleteAuthor(author.id);
      await loadAuthors();
    } catch (err) {
      setAuthorError(err.message);
    }
  }

  // Load statistics from the API
  async function loadStats() {
    try {
      setStatsError("");

      const data = await getStats();
      setStats(data);
    } catch (err) {
      setStatsError(err.message);
    }
  }

  // Reload books whenever filters or pagination change
  useEffect(() => {
    const controller = new AbortController();

    loadBooks(controller.signal);

    return () => controller.abort();
  }, [search, genre, read, authorFilter, sort, order, page, limit]);

  // Correct page if deleting the last book on a page
  useEffect(() => {
    if (page > totalPages) {
      setPage(totalPages);
    }
  }, [page, totalPages]);

  // Load authors and statistics when the application starts
  useEffect(() => {
    loadAuthors();
    loadStats();
  }, []);
    // Handle Add Book form changes
  function handleInputChange(event) {
    const { name, value } = event.target;

    setNewBook((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

    // Add a new book
  async function handleAddBook(event) {
    event.preventDefault();

    const tags = newBook.tags
      .split(",")
      .map((tag) => tag.trim())
      .filter(Boolean);

    // Validate maximum tag count
    if (tags.length > 5) {
      setFormError("You can add a maximum of 5 tags.");
      return;
    }

    try {
      setSaving(true);
      setFormError("");

      await createBook({
        title: newBook.title.trim(),
        author: newBook.author,
        year: Number(newBook.year),
        genre: newBook.genre,
        read: false,
        rating: null,
        tags,
      });

      // Reset form
      setNewBook({
        title: "",
        author: "",
        year: "",
        genre: "fiction",
        tags: "",
      });

      setShowForm(false);

      // Reset filters
      setSearch("");
      setGenre("");
      setRead("");
      setAuthorFilter("");
      setSort("createdAt");
      setOrder("desc");
      setPage(1);

      // Refresh statistics
      await loadStats();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSaving(false);
    }
  }
  // Delete a book
  async function handleDeleteBook(book) {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${book.title}"?`
    );

    if (!confirmed) return;

    try {
      setActiveBookId(book.id);
      setError("");

      await deleteBook(book.id);

      await loadBooks();
      await loadStats();
    } catch (err) {
      setError(err.message);
    } finally {
      setActiveBookId(null);
    }
  }

  // Open the Edit form
  function handleEditClick(book) {
    setEditingBookId(book.id);

    setEditBook({
      title: book.title,
      author: book.author?.id || "",
      year: book.year,
      genre: book.genre,
      read: book.read,
      rating: book.rating,
      tags: book.tags?.join(", ") || "",
    });
  }

  // Handle Edit form changes
  function handleEditInputChange(event) {
    const { name, value } = event.target;

    setEditBook((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  // Save edited book
  async function handleUpdateBook(event) {
    event.preventDefault();

    try {
      setActiveBookId(editingBookId);
      setError("");

      await updateBook(editingBookId, {
        title: editBook.title.trim(),
        author: editBook.author,
        year: Number(editBook.year),
        genre: editBook.genre,
        read: editBook.read,
        rating: editBook.read ? editBook.rating : null,
        tags: editBook.tags
          .split(",")
          .map((tag) => tag.trim())
          .filter(Boolean),
      });

      setEditingBookId(null);

      await loadBooks();
      await loadStats();
    } catch (err) {
      setError(err.message);
    } finally {
      setActiveBookId(null);
    }
  }
    // Export books to a CSV file
  function handleExportBooks() {
    const headers = [
      "Title",
      "Author",
      "Year",
      "Genre",
      "Read",
      "Rating",
      "Tags",
    ];

    const rows = books.map((book) => [
      book.title,
      book.author?.name || "No author assigned",
      book.year,
      book.genre,
      book.read ? "Read" : "Unread",
      book.rating ?? "",
      book.tags?.join(", ") || "",
    ]);

    const escapeCsvValue = (value) =>
      `"${String(value ?? "").replace(/"/g, '""')}"`;

    const csvContent = [
      headers.map(escapeCsvValue).join(","),
      ...rows.map((row) => row.map(escapeCsvValue).join(",")),
    ].join("\n");

    const blob = new Blob(["\uFEFF" + csvContent], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `reading-list-${new Date()
      .toISOString()
      .slice(0, 10)}.csv`;

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    URL.revokeObjectURL(url);
  }

  return (
    <main className="app">
      <header className="header">
        <div>
          <p className="eyebrow">YOUR PERSONAL LIBRARY</p>

          <h1>Reading List</h1>

          <p className="subtitle">
            Keep track of the books you love and the stories waiting for you.
          </p>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
          <div>
            <small>{user?.email}</small>
            <button type="button" onClick={logout}>Log Out</button>
          </div>
          <div className="book-count">
            <span>{stats?.totalBooks ?? totalCount}</span>
            <small>Books</small>
          </div>
        </div>
      </header>

            {/* Statistics */}
      <section className="stats-section">
        <div className="section-heading">
          <h2>Reading Statistics</h2>
        </div>

        {statsError && <p className="error">{statsError}</p>}

        {!stats && !statsError && (
          <p className="status">Loading statistics...</p>
        )}

        {stats && (
          <>
            <div className="stats-grid">
              <article className="stat-card">
                <span className="stat-label">Total Books</span>
                <strong>{stats.totalBooks}</strong>
              </article>

              <article className="stat-card">
                <span className="stat-label">Books Read</span>
                <strong>{stats.readBooks}</strong>
              </article>

              <article className="stat-card">
                <span className="stat-label">Unread Books</span>
                <strong>{stats.unreadBooks}</strong>
              </article>

              <article className="stat-card">
                <span className="stat-label">Average Rating</span>
                <strong>
                  {stats.averageRating === null
                    ? "N/A"
                    : `${stats.averageRating} / 5`}
                </strong>
              </article>
            </div>

            {/* Genre Distribution */}
            <div className="genre-stats">
              <h3>Books by Genre</h3>

              {Object.keys(stats.byGenre || {}).length === 0 ? (
                <p className="status">No genre data available.</p>
              ) : (
                Object.entries(stats.byGenre)
                  .sort((a, b) => b[1] - a[1])
                  .map(([genreName, count]) => {
                    const maxCount = Math.max(
                      ...Object.values(stats.byGenre),
                      1
                    );

                    const percentage = (count / maxCount) * 100;

                    return (
                      <div className="genre-stat-item" key={genreName}>
                        <div className="genre-stat-info">
                          <span>
                            {genreName
                              .replace("-", " ")
                              .replace(/\b\w/g, (char) =>
                                char.toUpperCase()
                              )}
                          </span>

                          <strong>{count}</strong>
                        </div>

                        <div className="genre-bar">
                          <div
                            className="genre-bar-fill"
                            style={{ width: `${percentage}%` }}
                          />
                        </div>
                      </div>
                    );
                  })
              )}
            </div>
          </>
        )}
      </section>

      {/* Authors */}
      <section className="book-section authors-section">
        <div className="section-heading">
          <h2>Authors</h2>

          <button
            className="add-button"
            type="button"
            onClick={() => setShowAuthors((previous) => !previous)}
          >
            {showAuthors
              ? "Hide Authors"
              : `Manage Authors (${authors.length})`}
          </button>
        </div>

        {showAuthors && (
          <>
            <div className="section-heading">
              <h3>Author List</h3>

              <button
                type="button"
                className="add-button"
                onClick={() => {
                  setEditingAuthorId(null);
                  setAuthorForm({ name: "", born: "" });
                  setAuthorError("");
                  setShowAuthorForm((previous) => !previous);
                }}
              >
                {showAuthorForm && !editingAuthorId
                  ? "Cancel"
                  : "+ Add Author"}
              </button>
            </div>

            {authorError && <p className="error">{authorError}</p>}

            {showAuthorForm && (
              <form className="book-form" onSubmit={handleSaveAuthor}>
                <h3>
                  {editingAuthorId ? "Edit Author" : "Add a New Author"}
                </h3>

                <input
                  name="name"
                  placeholder="Author name"
                  value={authorForm.name}
                  onChange={handleAuthorInputChange}
                  maxLength={100}
                  required
                />

                <input
                  name="born"
                  type="number"
                  placeholder="Birth year (optional)"
                  value={authorForm.born}
                  onChange={handleAuthorInputChange}
                  min="1000"
                  max={new Date().getFullYear()}
                />

                <button type="submit" disabled={savingAuthor}>
                  {savingAuthor
                    ? "Saving..."
                    : editingAuthorId
                      ? "Save Changes"
                      : "Save Author"}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setShowAuthorForm(false);
                    setEditingAuthorId(null);
                    setAuthorForm({ name: "", born: "" });
                    setAuthorError("");
                  }}
                >
                  Cancel
                </button>
              </form>
            )}

            {authorsLoading ? (
              <p className="status">Loading authors...</p>
            ) : authors.length === 0 ? (
              <p className="status">No authors found.</p>
            ) : (
              <div className="author-list">
                {authors.map((author) => (
                  <article className="author-card" key={author.id}>
                    <div className="author-info">
                      <h3>{author.name}</h3>
                      <p>
                        {author.born
                          ? `Born ${author.born}`
                          : "Birth year unknown"}
                      </p>
                    </div>

                    <div className="author-actions">
                      <button
                        type="button"
                        onClick={() => handleEditAuthor(author)}
                      >
                        Edit
                      </button>

                      <button
                        type="button"
                        className="delete-button"
                        onClick={() => handleDeleteAuthor(author)}
                      >
                        Delete
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </>
        )}
      </section>
            {/* Books */}
      <section className="book-section">
        <div className="section-heading">
          <h2>My Books</h2>

          <button
            className="add-button"
            onClick={() => {
              setShowForm(!showForm);
              setFormError("");
            }}
          >
            {showForm ? "Close" : "+ Add Book"}
          </button>
        </div>

        {/* Add Book Form */}
        {showForm && (
          <form className="book-form" onSubmit={handleAddBook}>
            <h3>Add a New Book</h3>

            <input
              name="title"
              placeholder="Book title"
              value={newBook.title}
              onChange={handleInputChange}
              maxLength={100}
              required
            />

            <select
              name="author"
              value={newBook.author}
              onChange={handleInputChange}
              required
              disabled={authorsLoading}
            >
              <option value="">Select an author</option>

              {authors.map((author) => (
                <option key={author.id} value={author.id}>
                  {author.name}
                </option>
              ))}
            </select>

            <input
              name="year"
              type="number"
              placeholder="Publication year"
              value={newBook.year}
              onChange={handleInputChange}
              min="1000"
              max={new Date().getFullYear()}
              required
            />

            <select
              name="genre"
              value={newBook.genre}
              onChange={handleInputChange}
            >
              <option value="fiction">Fiction</option>
              <option value="non-fiction">Non-Fiction</option>
              <option value="science">Science</option>
              <option value="history">History</option>
              <option value="fantasy">Fantasy</option>
              <option value="other">Other</option>
            </select>

            <input
              name="tags"
              placeholder="Tags (separate with commas)"
              value={newBook.tags}
              onChange={handleInputChange}
            />

            {formError && <p className="error">{formError}</p>}

            <button type="submit" disabled={saving || authorsLoading}>
              {saving ? "Adding..." : "Save Book"}
            </button>
          </form>
        )}

               <div className="section-heading">
          <h2>My Bookshelf</h2>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "12px",
              flexWrap: "wrap",
            }}
          >
            <span>
              {totalCount} books found · {books.length} displayed
            </span>

            <button
              type="button"
              className="add-button"
              onClick={handleExportBooks}
              disabled={books.length === 0}
            >
              Export Books (CSV)
            </button>
          </div>
        </div>

        {/* Filters */}
        <div className="filters">
          <input
            type="search"
            placeholder="Search by title, author or tag..."
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
          />

          {search && (
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setPage(1);
              }}
            >
              Clear Search
            </button>
          )}

          <select
            value={genre}
            onChange={(event) => {
              setGenre(event.target.value);
              setPage(1);
            }}
          >
            <option value="">All genres</option>
            <option value="fiction">Fiction</option>
            <option value="non-fiction">Non-Fiction</option>
            <option value="science">Science</option>
            <option value="history">History</option>
            <option value="fantasy">Fantasy</option>
            <option value="other">Other</option>
          </select>

          <select
            value={read}
            onChange={(event) => {
              setRead(event.target.value);
              setPage(1);
            }}
          >
            <option value="">All books</option>
            <option value="true">Read</option>
            <option value="false">Unread</option>
          </select>

          <select
            value={authorFilter}
            onChange={(event) => {
              setAuthorFilter(event.target.value);
              setPage(1);
            }}
          >
            <option value="">All authors</option>

            {authors.map((author) => (
              <option key={author.id} value={author.id}>
                {author.name}
              </option>
            ))}
          </select>

          <select
            value={sort}
            onChange={(event) => {
              setSort(event.target.value);
              setPage(1);
            }}
          >
            <option value="createdAt">Date Added</option>
            <option value="title">Title</option>
            <option value="year">Year</option>
            <option value="rating">Rating</option>
          </select>

          <select
            value={order}
            onChange={(event) => {
              setOrder(event.target.value);
              setPage(1);
            }}
          >
            <option value="asc">Ascending</option>
            <option value="desc">Descending</option>
          </select>

          <select
            value={limit}
            onChange={(event) => {
              setLimit(Number(event.target.value));
              setPage(1);
            }}
          >
            <option value={10}>10 per page</option>
            <option value={20}>20 per page</option>
            <option value={50}>50 per page</option>
          </select>

          <button
            type="button"
            onClick={() => {
              setSearch("");
              setGenre("");
              setRead("");
              setAuthorFilter("");
              setSort("createdAt");
              setOrder("desc");
              setLimit(10);
              setPage(1);
            }}
          >
            Reset Filters
          </button>
        </div>

        {loading && <p className="status">Loading books...</p>}

        {error && <p className="error">{error}</p>}

        {!loading && !error && books.length === 0 && (
          <p className="status">No books found.</p>
        )}
                {/* Book Cards */}
        {!loading && !error && books.length > 0 && (
          <div className="book-grid">
            {books.map((book) => (
              <article className="book-card" key={book.id}>
                <div className="book-card-top">
                  <span className="genre">{book.genre}</span>

                  <span className={book.read ? "read-badge" : "unread-badge"}>
                    {book.read ? "Read" : "Unread"}
                  </span>
                </div>

                <h3>{book.title}</h3>

                <p className="author">
                  {book.author?.name || "No author assigned"}
                </p>

                <div className="book-details">
                  <span>{book.year}</span>

                  <span>
                    {book.rating === null
                      ? "Not rated"
                      : `★ ${book.rating}/5`}
                  </span>
                </div>
                <button
  type="button"
  className="details-toggle"
  onClick={() =>
    setExpandedBookId(
      expandedBookId === book.id ? null : book.id
    )
  }
>
  {expandedBookId === book.id ? "Hide Details" : "View Details"}
</button>

{expandedBookId === book.id && (
  <div className="expanded-book-details">
    <p><strong>Title:</strong> {book.title}</p>
    <p><strong>Author:</strong> {book.author?.name || "No author assigned"}</p>
    <p><strong>Genre:</strong> {book.genre}</p>
    <p><strong>Publication Year:</strong> {book.year}</p>
    <p><strong>Status:</strong> {book.read ? "Read" : "Unread"}</p>
    <p><strong>Rating:</strong> {book.rating === null ? "Not rated" : `${book.rating}/5`}</p>
    <p><strong>Tags:</strong> {book.tags?.length ? book.tags.join(", ") : "No tags"}</p>
  </div>
)}
                {/* Tags */}
                {book.tags?.length > 0 && (
                  <div className="tags">
                    {book.tags.map((tag) => (
                      <span className="tag" key={tag}>
                        #{tag}
                      </span>
                    ))}
                  </div>
                )}

                {/* Edit Form */}
                {editingBookId === book.id && (
                  <form className="edit-form" onSubmit={handleUpdateBook}>
                    <h4>Edit Book</h4>

                    <input
                      name="title"
                      value={editBook.title}
                      onChange={handleEditInputChange}
                      maxLength={100}
                      required
                    />

                    <select
                      name="author"
                      value={editBook.author}
                      onChange={handleEditInputChange}
                      required
                    >
                      <option value="">Select an author</option>

                      {authors.map((author) => (
                        <option key={author.id} value={author.id}>
                          {author.name}
                        </option>
                      ))}
                    </select>

                    <input
                      name="year"
                      type="number"
                      value={editBook.year}
                      onChange={handleEditInputChange}
                      min="1000"
                      max={new Date().getFullYear()}
                      required
                    />

                    <select
                      name="genre"
                      value={editBook.genre}
                      onChange={handleEditInputChange}
                    >
                      <option value="fiction">Fiction</option>
                      <option value="non-fiction">Non-Fiction</option>
                      <option value="science">Science</option>
                      <option value="history">History</option>
                      <option value="fantasy">Fantasy</option>
                      <option value="other">Other</option>
                    </select>

                    <label>
                      <input
                        type="checkbox"
                        name="read"
                        checked={editBook.read}
                        onChange={(event) =>
                          setEditBook((previous) => ({
                            ...previous,
                            read: event.target.checked,
                            rating: event.target.checked
                              ? previous.rating
                              : null,
                          }))
                        }
                      />
                      Read
                    </label>

                    {editBook.read && (
                      <select
                        name="rating"
                        value={editBook.rating ?? ""}
                        onChange={(event) =>
                          setEditBook((previous) => ({
                            ...previous,
                            rating:
                              event.target.value === ""
                                ? null
                                : Number(event.target.value),
                          }))
                        }
                      >
                        <option value="">No rating</option>

                        {[1, 2, 3, 4, 5].map((rating) => (
                          <option key={rating} value={rating}>
                            {rating} / 5
                          </option>
                        ))}
                      </select>
                    )}

                    <input
                      name="tags"
                      placeholder="Tags (separate with commas)"
                      value={editBook.tags}
                      onChange={handleEditInputChange}
                    />

                    <button
                      type="submit"
                      disabled={activeBookId === book.id}
                    >
                      {activeBookId === book.id
                        ? "Saving..."
                        : "Save Changes"}
                    </button>

                    <button
                      type="button"
                      onClick={() => setEditingBookId(null)}
                    >
                      Cancel
                    </button>
                  </form>
                )}

                {/* Actions */}
                <div className="book-actions">
                  <button
                    type="button"
                    disabled={activeBookId === book.id}
                    onClick={() => handleEditClick(book)}
                  >
                    Edit
                  </button>

                  <button
                    type="button"
                    disabled={activeBookId === book.id}
                    onClick={() => handleToggleRead(book)}
                  >
                    {activeBookId === book.id
                      ? "Updating..."
                      : book.read
                        ? "Mark Unread"
                        : "Mark Read"}
                  </button>

                  <select
                    aria-label={`Rating for ${book.title}`}
                    value={book.rating ?? ""}
                    disabled={!book.read || activeBookId === book.id}
                    onChange={(event) =>
                      handleRatingChange(book, Number(event.target.value))
                    }
                  >
                    <option value="" disabled>
                      Rate book
                    </option>

                    {[1, 2, 3, 4, 5].map((rating) => (
                      <option key={rating} value={rating}>
                        {rating} / 5
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    className="delete-button"
                    disabled={activeBookId === book.id}
                    onClick={() => handleDeleteBook(book)}
                  >
                    Delete
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}

        {/* Pagination */}
        {!loading && !error && totalCount > 0 && (
          <div className="pagination">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((current) => current - 1)}
            >
              Previous
            </button>

            <span>
              Page {page} of {totalPages}
            </span>

            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((current) => current + 1)}
            >
              Next
            </button>
          </div>
        )}
      </section>
    </main>
  );
}

function App() {
  const { user, loading: authLoading } = useAuth();

  if (authLoading) {
    return <main className="app"><p className="status">Checking session...</p></main>;
  }

  if (!user) {
    return <AuthPage />;
  }

  return <ReadingListApp />;
}

export default App;