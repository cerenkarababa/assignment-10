const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";

let unauthorizedHandler = null;

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
}

export async function request(endpoint, options = {}) {
  const token = localStorage.getItem("token");
  const hasBody = options.body !== undefined;

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers: {
      ...(hasBody ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  if (response.status === 401 && token) {
    unauthorizedHandler?.();
  }

  if (response.status === 204) {
    return options.returnMeta ? { data: null, response } : null;
  }

  const contentType = response.headers.get("content-type");

  const data = contentType?.includes("application/json")
    ? await response.json()
    : await response.text();

  if (!response.ok) {
    const message =
      typeof data === "object" && data !== null
        ? data.error || data.message || "Something went wrong"
        : data || "Something went wrong";

    throw new Error(message);
  }

  return options.returnMeta ? { data, response } : data;
}
