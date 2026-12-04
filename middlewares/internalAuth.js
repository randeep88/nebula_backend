const crypto = require("crypto");

const internalAuth = (req, res, next) => {
  const token = req.headers["x-internal-token"];
  const expected = process.env.INTERNAL_REFRESH_TOKEN;

  if (!token || !expected) {
    return res.status(401).json({
      success: false,
      message: "Unauthorized",
    });
  }

  const tokenBuffer = Buffer.from(token);
  const expectedBuffer = Buffer.from(expected);

  if (
    tokenBuffer.length !== expectedBuffer.length ||
    !crypto.timingSafeEqual(tokenBuffer, expectedBuffer)
  ) {
    return res.status(401).json({
      success: false,
      message: "Invalid internal token",
    });
  }

  next();
};

module.exports = internalAuth;