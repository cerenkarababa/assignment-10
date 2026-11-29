const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";

async function request(endpoint, options = {}) {
  const hasBody = options.body !== undefined;

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers: {
      ...(hasBody ? { "Content-Type": "application/json" } : {}),
      ...options.headers,
    },
  });

  if (response.status === 204) {
    return null;
  }

  const contentType = response.headers.get("content-type");

  const data = contentType?.includes("application/json")
    ? await response.json()
    : await response.text();

  if (!response.ok) {
    const message =
      typeof data === "object" && data !== null
        ? data.error || "Something went wrong"
        : data || "Something went wrong";

    throw new Error(message);
  }

  return data;
}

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