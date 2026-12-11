// One error type for every rule the domain can break.
// `code` is machine-readable (VALIDATION, NOT_FOUND, SOLD_OUT, ALREADY_CANCELLED).
export class DomainError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'DomainError';
    this.code = code;
  }
}
