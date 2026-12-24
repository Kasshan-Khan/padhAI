const notFound = (req, res) => {
  const msg = `No route for ${req.method} ${req.path}`;
  res.status(404).json({ success: false, msg, message: msg, error: msg });
};

// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  let status = err.statusCode || err.status || 500;
  let msg = err.message;

  if (err.type === "entity.too.large") msg = "That file or text is too large.";
  else if (err.type === "entity.parse.failed") msg = "The request was not valid JSON.";
  else if (status >= 500 && !err.statusCode) {
    // Unexpected errors: log everything, tell the client nothing internal.
    console.error("Unhandled error:", err.stack);
    msg = "Something went wrong on our side. Please try again.";
  }

  // msg, message and error carry the same text: older clients read different keys.
  res.status(status).json({ success: false, msg, message: msg, error: msg });
};

module.exports = { notFound, errorHandler };
