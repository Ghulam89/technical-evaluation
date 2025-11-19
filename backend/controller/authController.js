import { User } from "../model/User.js";
import { catchAsyncError } from "../middleware/catchAsyncError.js";
import jwt from "jsonwebtoken";
import { TOKEN_KEY } from "../config/index.js";
import logger from "../utils/logger.js";

const generateToken = (userId, email) => {
  return jwt.sign({ id: userId, email }, TOKEN_KEY, {
    expiresIn: process.env.JWT_EXPIRES_IN || "1h",
  });
};

const generateRefreshToken = (userId, email) => {
  return jwt.sign({ id: userId, email, type: "refresh" }, TOKEN_KEY, {
    expiresIn: process.env.REFRESH_TOKEN_EXPIRES_IN || "7d",
  });
};

export const register = catchAsyncError(async (req, res) => {
  const { username, email, password, role } = req.body;

  const existingUser = await User.findOne({ email });
  if (existingUser) {
    return res.status(400).json({
      success: false,
      message: "Email already exists",
    });
  }

  const userData = { username, email, password };
  if (role && req.user?.role === "Admin") {
    userData.role = role;
  }

  const user = await User.create(userData);

  const token = generateToken(user._id, user.email);
  const refreshToken = generateRefreshToken(user._id, user.email);

  user.refreshToken = refreshToken;
  await user.save();

  logger.info(`User registered: ${user.email}`);

  res.status(201).json({
    success: true,
    message: "User registered successfully",
    data: {
      user: {
        _id: user._id,
        username: user.username,
        email: user.email,
        role: user.role,
      },
      token,
      refreshToken,
    },
  });
});

export const login = catchAsyncError(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select("+password");

  if (!user) {
    logger.warn(`Login attempt with non-existent email: ${email}`);
    return res.status(401).json({
      success: false,
      message: "Invalid email or password",
    });
  }

  const isPasswordValid = await user.comparePassword(password);
  if (!isPasswordValid) {
    logger.warn(`Failed login attempt for: ${email}`);
    return res.status(401).json({
      success: false,
      message: "Invalid email or password",
    });
  }

  if (user.status !== "approved") {
    return res.status(403).json({
      success: false,
      message: "Your account is not approved yet",
    });
  }

  const token = generateToken(user._id, user.email);
  const refreshToken = generateRefreshToken(user._id, user.email);

  user.refreshToken = refreshToken;
  await user.save();

  logger.info(`User logged in: ${user.email}`);

  res.status(200).json({
    success: true,
    message: "Login successful",
    data: {
      user: {
        _id: user._id,
        username: user.username,
        email: user.email,
        role: user.role,
      },
      token,
      refreshToken,
    },
  });
});

export const refreshToken = catchAsyncError(async (req, res) => {
  const { refreshToken: token } = req.body;

  if (!token) {
    return res.status(401).json({
      success: false,
      message: "Refresh token is required",
    });
  }

  try {
    const decoded = jwt.verify(token, TOKEN_KEY);

    if (decoded.type !== "refresh") {
      return res.status(401).json({
        success: false,
        message: "Invalid token type",
      });
    }

    const user = await User.findById(decoded.id);
    if (!user || user.refreshToken !== token) {
      return res.status(401).json({
        success: false,
        message: "Invalid or expired refresh token",
      });
    }

    const newToken = generateToken(user._id, user.email);
    const newRefreshToken = generateRefreshToken(user._id, user.email);

    user.refreshToken = newRefreshToken;
    await user.save();

    logger.info(`Token refreshed for user: ${user.email}`);

    res.status(200).json({
      success: true,
      data: {
        token: newToken,
        refreshToken: newRefreshToken,
      },
    });
  } catch (error) {
    logger.error("Token refresh error:", error);
    return res.status(401).json({
      success: false,
      message: "Invalid or expired refresh token",
    });
  }
});

export const getProfile = catchAsyncError(async (req, res) => {
  const user = await User.findById(req.user._id);

  res.status(200).json({
    success: true,
    data: user,
  });
});
