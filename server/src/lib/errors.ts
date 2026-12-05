// Erreur « métier » : le gestionnaire central la convertit en réponse JSON propre.
export class HttpError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly code?: string,
  ) {
    super(message);
    this.name = 'HttpError';
  }
}

export const badRequest = (msg: string, code?: string) => new HttpError(400, msg, code);
export const unauthorized = (msg = 'Authentification requise.', code?: string) => new HttpError(401, msg, code);
export const forbidden = (msg = 'Action non autorisée.', code?: string) => new HttpError(403, msg, code);
export const notFound = (msg = 'Ressource introuvable.') => new HttpError(404, msg);
export const conflict = (msg: string) => new HttpError(409, msg);
