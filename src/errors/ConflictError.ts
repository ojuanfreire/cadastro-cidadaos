export class ConflictError extends Error {
  public override readonly name = 'ConflictError';

  public constructor(
    public readonly field: string,
    message: string,
  ) {
    super(message);
  }
}
