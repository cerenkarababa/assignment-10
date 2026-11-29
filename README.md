
# Reading List Application

**Web Programming – Fall 2026 | Assignment 10**

A full-stack Reading List application built with React, Express 5, Node.js, MongoDB, and Mongoose. Users can manage books and authors, search and filter books, track reading progress, rate books, and view reading statistics.

## Technologies

- Node.js
- Express 5
- MongoDB 8
- Mongoose
- React
- Vite
- JavaScript ES Modules
- Fetch API
- Docker Compose

## Project Structure

```text
assignment9/
├── client/
│   ├── src/
│   │   ├── api/
│   │   │   ├── books.js
│   │   │   └── authors.js
│   │   ├── App.jsx
│   │   ├── App.css
│   │   └── main.jsx
│   ├── package.json
│   └── .env.example
├── server/
│   ├── models/
│   ├── routes/
│   ├── scripts/
│   ├── server.js
│   ├── package.json
│   └── .env.example
├── compose.yaml
├── README.md
└── .gitignore
```

## Requirements

- Node.js (LTS)
- npm
- Docker Desktop

## Installation and Setup

### 1. Clone the Repository

```bash
git clone https://github.com/cerenkarababa/assignment-9.git
cd assignment9
```

### 2. Configure the Backend

```bash
cd server
npm install
cp .env.example .env
```

Example environment configuration:

```env
PORT=3000
CLIENT_ORIGIN=http://localhost:5173
MONGODB_URI=mongodb://127.0.0.1:27017/readinglist
```

### 3. Start MongoDB

From the project root:

```bash
docker compose up -d
```

Check the running containers:

```bash
docker compose ps
```

MongoDB runs locally on port `27017`. A named Docker volume is used to persist database data.

### 4. Seed the Database

From the server directory:

```bash
npm run seed
```

The seed script creates sample authors, books, and genres. It is idempotent and can be executed multiple times without creating duplicate seed data.

### 5. Start the Backend

```bash
cd server
npm run dev
```

The API runs at:

```text
http://localhost:3000
```

### 6. Start the Frontend

Open another terminal:

```bash
cd client
npm install
cp .env.example .env
```

Configure the API URL in the frontend `.env` file:

```env
VITE_API_URL=http://localhost:3000
```

Start the frontend:

```bash
npm run dev
```

The frontend runs at:

```text
http://localhost:5173
```

## API Endpoints

### Authors

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/authors` | Get all authors |
| GET | `/api/authors/:id` | Get a specific author |
| POST | `/api/authors` | Create an author |
| PUT | `/api/authors/:id` | Replace an author |
| PATCH | `/api/authors/:id` | Update an author |
| DELETE | `/api/authors/:id` | Delete an author |

Authors cannot be deleted while books are associated with them. In this case, the API returns `409 Conflict`.

### Books

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/books` | Get books with filtering and pagination |
| GET | `/api/books/:id` | Get a specific book |
| POST | `/api/books` | Create a book |
| PUT | `/api/books/:id` | Replace a book |
| PATCH | `/api/books/:id` | Update selected fields |
| DELETE | `/api/books/:id` | Delete a book |
| GET | `/api/stats` | Get reading statistics |

### Book Fields

- `title`: Book title
- `author`: Author ID
- `year`: Publication year
- `genre`: Book genre
- `read`: Reading status
- `rating`: Rating from 1 to 5, or `null`
- `tags`: Array of tags

### Query Parameters

The books endpoint supports:

- `genre`: Filter by genre
- `read`: Filter by reading status
- `author`: Filter by author
- `tag`: Filter by tag
- `q`: Search books
- `sort`: Sort field
- `order`: Ascending or descending
- `limit`: Number of results per page
- `page`: Page number

Multiple filters can be combined.

Pagination information is provided through the `X-Total-Count` response header.

## API Testing with curl

### 1. Get All Books

```bash
curl http://localhost:3000/api/books
```

### 2. Filter by Genre

```bash
curl "http://localhost:3000/api/books?genre=fantasy"
```

### 3. Get Read Books

```bash
curl "http://localhost:3000/api/books?read=true"
```

### 4. Get Unread Books

```bash
curl "http://localhost:3000/api/books?read=false"
```

### 5. Search Books

```bash
curl "http://localhost:3000/api/books?q=classic"
```

### 6. Search by Tag

```bash
curl "http://localhost:3000/api/books?tag=classic"
```

### 7. Filter by Author

```bash
curl "http://localhost:3000/api/books?author=AUTHOR_ID"
```

### 8. Sort and Paginate

```bash
curl "http://localhost:3000/api/books?sort=title&order=asc&page=1&limit=5"
```

### 9. Get a Single Book

```bash
curl http://localhost:3000/api/books/BOOK_ID
```

### 10. Create a Book

```bash
curl -i -X POST http://localhost:3000/api/books \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Example Book",
    "author": "AUTHOR_ID",
    "year": 2024,
    "genre": "fiction",
    "read": false,
    "rating": null,
    "tags": ["example", "new"]
  }'
```

### 11. Update a Book with PATCH

```bash
curl -i -X PATCH http://localhost:3000/api/books/BOOK_ID \
  -H "Content-Type: application/json" \
  -d '{"read": true, "rating": 5}'
```

### 12. Replace a Book with PUT

```bash
curl -i -X PUT http://localhost:3000/api/books/BOOK_ID \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Updated Book",
    "author": "AUTHOR_ID",
    "year": 2024,
    "genre": "fiction",
    "read": true,
    "rating": 4,
    "tags": ["updated"]
  }'
```

### 13. Delete a Book

```bash
curl -i -X DELETE http://localhost:3000/api/books/BOOK_ID
```

### 14. Get Authors

```bash
curl http://localhost:3000/api/authors
```

### 15. Create an Author

```bash
curl -i -X POST http://localhost:3000/api/authors \
  -H "Content-Type: application/json" \
  -d '{"name":"Example Author","born":1980}'
```

### 16. Get Statistics

```bash
curl http://localhost:3000/api/stats
```

## Database Verification

Connect to MongoDB:

```bash
docker exec -it assignment10-mongodb mongosh
```

Select the database:

```javascript
use readinglist
```

View collections:

```javascript
show collections
```

View authors:

```javascript
db.authors.find()
```

View books:

```javascript
db.books.find()
```

Count documents:

```javascript
db.authors.countDocuments()
db.books.countDocuments()
```

Check indexes:

```javascript
db.authors.getIndexes()
db.books.getIndexes()
```

## Design Decisions

- MongoDB is used for persistent storage.
- Mongoose schemas provide structure and validation.
- Unique indexes prevent duplicate authors and books.
- Timestamps track document creation and updates.
- Authors and books are stored in separate collections.
- Books reference authors using ObjectIds.
- `populate()` retrieves related author information.
- Database connection and index initialization happen before the server starts listening.
- The seed script is idempotent.
- Server-side validation is used independently of frontend validation.
- Appropriate HTTP status codes are returned for errors.
- Filtering, sorting, searching, and pagination are handled by the backend.
- API communication is separated into frontend API modules.

## Self-Study

### Mongoose

Mongoose provides schemas, validation, models, and methods for working with MongoDB.

### ObjectId

MongoDB uses ObjectIds to identify documents. The API distinguishes invalid IDs from valid IDs that do not correspond to an existing document.

### Populate

`populate()` replaces a referenced document ID with related document data. It is used to retrieve author information for books.

### Indexes

Indexes improve query performance and enforce uniqueness. Unique indexes are used to prevent duplicate records.

### Docker Volumes

Named Docker volumes preserve MongoDB data when containers are stopped or recreated.

### HTTP Status Codes

The API uses:

- `200 OK` – Successful request
- `201 Created` – Resource created
- `204 No Content` – Successful deletion
- `400 Bad Request` – Invalid request
- `404 Not Found` – Resource not found
- `409 Conflict` – Duplicate or conflicting resource
- `500 Internal Server Error` – Unexpected server error

## Challenges

During development, I worked on:

- Connecting Express to MongoDB using Mongoose.
- Designing schemas and relationships between authors and books.
- Implementing CRUD operations.
- Handling validation and database errors.
- Preventing duplicates using unique indexes.
- Implementing search, filtering, sorting, and pagination.
- Working with asynchronous database operations.
- Connecting the React frontend to the backend API.
- Synchronizing frontend state after successful operations.
- Handling loading and error states.
- Managing author relationships and deletion restrictions.
- Implementing database-derived statistics.

## Conclusion

This project demonstrates a full-stack application with persistent MongoDB storage, a REST API, and a React frontend. It provided practical experience with database modeling, CRUD operations, validation, asynchronous programming, API design, and frontend-backend communication.
