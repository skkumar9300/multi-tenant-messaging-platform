export class ApiError extends Error {
  constructor(statusCode, message, details = undefined) {
    super(message);
    this.name = 'ApiError';
    this.statusCode = statusCode;
    this.details = details;
  }
}

export function jsonError(error) {
  if (error?.name === 'ZodError') {
    return Response.json(
      {
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid request data',
          details: error.issues.map((issue) => ({
            field: issue.path.join('.'),
            message: issue.message
          }))
        }
      },
      { status: 400 }
    );
  }

  if (error instanceof ApiError) {
    return Response.json(
      {
        success: false,
        error: {
          code: error.code || 'API_ERROR',
          message: error.message,
          ...(error.details ? { details: error.details } : {})
        }
      },
      { status: error.statusCode }
    );
  }

  console.error('[API_ERROR]', error);
  return Response.json(
    {
      success: false,
      error: {
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Internal server error'
      }
    },
    { status: 500 }
  );
}

export function logRequest(request, extra = {}) {
  console.info(
    JSON.stringify({
      timestamp: new Date().toISOString(),
      method: request.method,
      path: new URL(request.url).pathname,
      ...extra
    })
  );
}
