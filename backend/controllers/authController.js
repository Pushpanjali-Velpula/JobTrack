const jwt = require("jsonwebtoken");
const getJwtSecret = require("../config/jwtSecret");
const User = require("../models/User");

const createToken = (userId) => {
  return jwt.sign({ id: userId.toString() }, getJwtSecret(), {
    algorithm: "HS256",
    expiresIn: "7d"
  });
};

const publicUser = (user) => ({
  id: user._id.toString(),
  name: user.name,
  email: user.email
});

const handleAuthError = (res, error) => {
  if (error.code === 11000) {
    return res.status(409).json({
      success: false,
      message: "An account with this email already exists"
    });
  }

  if (error.name === "ValidationError") {
    return res.status(400).json({
      success: false,
      message: Object.values(error.errors)
        .map((validationError) => validationError.message)
        .join(", ")
    });
  }

  if (error.code === "JWT_CONFIGURATION_ERROR") {
    console.error("Authentication is unavailable:", error.message);
    return res.status(500).json({
      success: false,
      message: error.message
    });
  }

  console.error("Authentication request failed:", error.name || "UnknownError");
  return res.status(500).json({
    success: false,
    message: "An internal server error occurred"
  });
};

const register = async (req, res) => {
  const { name, email, password } = req.body || {};

  if (
    typeof name !== "string" ||
    typeof email !== "string" ||
    typeof password !== "string" ||
    !name.trim() ||
    !email.trim() ||
    !password
  ) {
    return res.status(400).json({
      success: false,
      message: "Name, email, and password are required"
    });
  }

  try {
    getJwtSecret();

    const normalizedEmail = email.trim().toLowerCase();
    const existingUser = await User.findOne({ email: normalizedEmail });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists"
      });
    }

    const user = new User({
      name: name.trim(),
      email: normalizedEmail,
      password
    });
    const token = createToken(user._id);

    await user.save();

    return res.status(201).json({
      success: true,
      message: "Registration successful",
      token,
      user: publicUser(user)
    });
  } catch (error) {
    return handleAuthError(res, error);
  }
};

const login = async (req, res) => {
  const { email, password } = req.body || {};

  if (
    typeof email !== "string" ||
    typeof password !== "string" ||
    !email.trim() ||
    !password
  ) {
    return res.status(400).json({
      success: false,
      message: "Email and password are required"
    });
  }

  try {
    getJwtSecret();

    const user = await User.findOne({
      email: email.trim().toLowerCase()
    }).select("+password");

    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password"
      });
    }

    return res.status(200).json({
      success: true,
      message: "Login successful",
      token: createToken(user._id),
      user: publicUser(user)
    });
  } catch (error) {
    return handleAuthError(res, error);
  }
};

module.exports = { register, login };
