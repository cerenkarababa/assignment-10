import { request } from "./request";

export function getAuthors(signal) {
  return request("/api/authors", { signal });
}

export function getAuthor(id) {
  return request(`/api/authors/${id}`);
}

export function createAuthor(author) {
  return request("/api/authors", {
    method: "POST",
    body: JSON.stringify(author),
  });
}

export function updateAuthor(id, author) {
  return request(`/api/authors/${id}`, {
    method: "PUT",
    body: JSON.stringify(author),
  });
}

export function deleteAuthor(id) {
  return request(`/api/authors/${id}`, {
    method: "DELETE",
  });
}
