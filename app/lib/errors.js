export class ApiError extends Error {
  constructor(statusCode, message, code = 'API_ERROR') {
    super(message);
    this.name = 'ApiError';
    this.statusCode = statusCode;
    this.code = code;
  }
}

export function handleApiError(error) {
  if (error?.name === 'ZodError') {
    return Response.json({
      success: false,
      message: 'Invalid request data',
      errors: error.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message
      }))
    }, { status: 400 });
  }

  if (error instanceof ApiError) {
    return Response.json({
      success: false,
      message: error.message,
      code: error.code
    }, { status: error.statusCode });
  }

  if (error?.code === 'ER_DUP_ENTRY') {
    return Response.json({ success: false, message: 'Duplicate event or record' }, { status: 409 });
  }

  console.error('API Error:', {
    name: error?.name || 'UnknownError',
    code: error?.code || 'INTERNAL_ERROR'
});
}
