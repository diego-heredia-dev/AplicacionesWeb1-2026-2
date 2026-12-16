const DJANGO_API_URL = import.meta.env.VITE_DJANGO_API_URL || "/api";
const FLASK_API_URL = import.meta.env.VITE_FLASK_API_URL || "/metrics";

export class ApiError extends Error {
  constructor(message, status, data) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.data = data;
  }
}

export function createApiClient(getAccessTokenSilently) {
  async function request(baseUrl, path, options = {}) {
    const token = await getAccessTokenSilently({
      authorizationParams: {
        audience: import.meta.env.VITE_AUTH0_AUDIENCE,
      },
    });

    const headers = {
      Accept: "application/json",
      Authorization: `Bearer ${token}`,
      ...options.headers,
    };

    let body = options.body;

    if (body !== undefined && !(body instanceof FormData)) {
      headers["Content-Type"] = "application/json";
      body = JSON.stringify(body);
    }

    const response = await fetch(`${baseUrl}${path}`, {
      ...options,
      headers,
      body,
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
          ? data.error || data.detail || data.message
          : data;

      throw new ApiError(
        message || "Ocurrió un error al comunicarse con el servidor.",
        response.status,
        data,
      );
    }

    return data;
  }

  function createMethods(baseUrl) {
    return {
      get: (path, options = {}) =>
        request(baseUrl, path, { ...options, method: "GET" }),

      post: (path, body, options = {}) =>
        request(baseUrl, path, { ...options, method: "POST", body }),

      patch: (path, body, options = {}) =>
        request(baseUrl, path, { ...options, method: "PATCH", body }),

      delete: (path, options = {}) =>
        request(baseUrl, path, { ...options, method: "DELETE" }),
    };
  }

  return {
    django: createMethods(DJANGO_API_URL),
    flask: createMethods(FLASK_API_URL),
  };
}