export class HttpError extends Error {
  public override readonly name = 'HttpError';

  public constructor(
    public readonly statusCode: number,
    message: string,
  ) {
    super(message);
  }
}
