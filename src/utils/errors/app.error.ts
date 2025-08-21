export class AppError extends Error {
  public readonly success = false;
  public readonly statusCode: number;
  public readonly error: Record<string, unknown>;

  constructor(
    message: string,
    statusCode = 400,
    error?: Record<string, unknown>,
  ) {
    super(message);
    this.statusCode = statusCode;
    this.error = error || {};
    Object.setPrototypeOf(this, AppError.prototype);
  }
}
