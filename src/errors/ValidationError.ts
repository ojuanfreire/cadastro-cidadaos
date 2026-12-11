export class ValidationError extends Error {
  public override readonly name = 'ValidationError';

  public constructor(
    public readonly field: string,
    message: string,
  ) {
    super(message);
  }
}
