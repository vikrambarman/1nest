export class AppError extends Error {
  code: string;
  status: number;
  details?: unknown;

  constructor(code: string, status: number, details?: unknown) {
    super(code);
    this.code = code;
    this.status = status;
    this.details = details;
  }
}