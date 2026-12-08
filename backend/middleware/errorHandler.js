function errorHandler(err, req, res, _next) {
  // Map Mongoose validation errors to 400 with readable messages
  if (err.name === 'ValidationError') {
    const errors = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({
      success: false,
      message: errors.join('; '),
      errors,
    });
  }

  // Map MongoDB duplicate key errors (e.g. email or appointmentNo) to 409
  if (err.code === 11000) {
    const duplicateField = err.keyPattern
      ? Object.keys(err.keyPattern).join(', ')
      : 'field';
    return res.status(409).json({
      success: false,
      message: `Duplicate value for ${duplicateField}: record already exists`,
    });
  }

  // Map Mongoose invalid ObjectId / cast errors to 400
  if (err.name === 'CastError') {
    return res.status(400).json({
      success: false,
      message: `Invalid ${err.path}: ${err.value}`,
    });
  }

  // Handle malformed JSON body from express.json()
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({
      success: false,
      message: 'Malformed JSON request body',
    });
  }

  const statusCode = err.statusCode || 500;
  const message =
    statusCode >= 500 ? 'Internal server error' : err.message || 'Request failed';

  if (statusCode >= 500) {
    console.error('Unhandled server error:', err.message);
  }

  return res.status(statusCode).json({
    success: false,
    message,
  });
}

module.exports = errorHandler;
