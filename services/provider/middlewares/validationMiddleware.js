const { validationResult } = require('express-validator');

const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    // Get the very first error from the array of validation errors.
    const firstError = errors.array()[0];

    // Log the single error message to the server console.
    console.error('Validation error:', firstError.msg);

    // Return a 422 response with ONLY the first error's message.
    // We use the key "error" (singular) for a single message.
    return res.status(422).json({ error: firstError.msg });
  }
  
  // If validation passes, proceed to the next middleware (the controller).
  next();
};

module.exports = { handleValidationErrors };