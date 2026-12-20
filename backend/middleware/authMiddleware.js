const jwt = require("jsonwebtoken");
const getJwtSecret = require("../config/jwtSecret");

const authMiddleware = (req, res, next) => {
  let secret;

  try {
    secret = getJwtSecret();
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message
    });
  }

  const authorization = req.get("Authorization");
  const [scheme, token] = authorization ? authorization.split(" ") : [];

  if (scheme !== "Bearer" || !token) {
    return res.status(401).json({
      success: false,
      message: "A valid bearer token is required"
    });
  }

  try {
    const payload = jwt.verify(token, secret, { algorithms: ["HS256"] });

    if (!payload || typeof payload === "string" || typeof payload.id !== "string") {
      return res.status(401).json({
        success: false,
        message: "Invalid or expired token"
      });
    }

    req.user = { id: payload.id };
    return next();
  } catch {
    return res.status(401).json({
      success: false,
      message: "Invalid or expired token"
    });
  }
};

module.exports = authMiddleware;
