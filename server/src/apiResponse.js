export function sendError(res, status, message, code, details) {
  const payload = {
    error: message,
    code,
  };

  if (typeof details !== 'undefined') {
    payload.details = details;
  }

  return res.status(status).json(payload);
}
