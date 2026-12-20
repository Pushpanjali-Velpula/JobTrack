const MIN_JWT_SECRET_BYTES = 32;

const getJwtSecret = () => {
  const secret = process.env.JWT_SECRET;

  if (!secret) {
    const error = new Error("JWT_SECRET is required");
    error.code = "JWT_CONFIGURATION_ERROR";
    throw error;
  }

  if (Buffer.byteLength(secret, "utf8") < MIN_JWT_SECRET_BYTES) {
    const error = new Error(
      `JWT_SECRET must be at least ${MIN_JWT_SECRET_BYTES} bytes`
    );
    error.code = "JWT_CONFIGURATION_ERROR";
    throw error;
  }

  return secret;
};

module.exports = getJwtSecret;
