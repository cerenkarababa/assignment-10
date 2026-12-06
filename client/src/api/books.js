import { request } from "./request";

export async function getBooks(params = {}, signal) {
  const searchParams = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      searchParams.set(key, String(value));
    }
  });

  const query = searchParams.toString();
  const endpoint = query ? `/api/books?${query}` : "/api/books";

  const result = await request(endpoint, {
    signal,
    returnMeta: true,
  });

  return {
    books: result.data,
    total: Number(result.response.headers.get("X-Total-Count") || result.data.length),
  };
}

export function getBook(id) {
  return request(`/api/books/${id}`);
}

export function createBook(book) {
  return request("/api/books", {
    method: "POST",
    body: JSON.stringify(book),
  });
}

export function updateBook(id, book) {
  return request(`/api/books/${id}`, {
    method: "PUT",
    body: JSON.stringify(book),
  });
}

export function patchBook(id, changes) {
  return request(`/api/books/${id}`, {
    method: "PATCH",
    body: JSON.stringify(changes),
  });
}

export function deleteBook(id) {
  return request(`/api/books/${id}`, {
    method: "DELETE",
  });
}

export function getStats() {
  return request("/api/books/stats");
}
