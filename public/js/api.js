export class ApiError extends Error {
  constructor(message, field) {
    super(message);
    this.name = 'ApiError';
    this.field = field;
  }
}

export class CitizenApi {
  static #ENDPOINT = '/api/citizens';

  register(citizen) {
    return CitizenApi.#request(CitizenApi.#ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(citizen),
    });
  }

  search(query) {
    const params = new URLSearchParams({ q: query });

    return CitizenApi.#request(`${CitizenApi.#ENDPOINT}?${params}`);
  }

  static async #request(url, options) {
    let response;

    try {
      response = await fetch(url, options);
    } catch {
      throw new ApiError('Não foi possível conectar ao servidor. Tente novamente.');
    }

    const body = await response.json().catch(() => null);

    if (!response.ok || body === null) {
      throw new ApiError(
        body?.error?.message ?? 'Ocorreu um erro inesperado. Tente novamente.',
        body?.error?.field,
      );
    }

    return body.data;
  }
}
