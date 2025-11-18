import { TOKEN_KEY } from "../config/index.js";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { User } from "../model/User.js";
import { catchAsyncError } from "../middleware/catchAsyncError.js";

export const register = catchAsyncError(async (req, res) => {
  const data = req.body;
  const email = data.email;

  const existingUser = await User.findOne({ email });

  if (existingUser) {
    return res.status(400).json({ message: "Email already exists" });
  }

  const user = await User.create(data);

  const token = jwt.sign({ id: user._id, email: user.email }, TOKEN_KEY, {
    expiresIn: "1h",
  });

  res.status(200).json({
    status: "success",
    message: "User registered successfully",
    data: { user, token },
  });
});

export const login = catchAsyncError(async (req, res) => {
  const { email, password } = req.body;

  const existingUser = await User.findOne({ email });

  if (!existingUser)
    return res.status(404).json({ message: "Account not found" });

  const isPasswordValid = await bcrypt.compare(password, existingUser.password);

  if (!isPasswordValid)
    return res.status(401).json({ message: "Invalid email or password" });

  const token = jwt.sign(
    { id: existingUser._id, email: existingUser.email },
    TOKEN_KEY,
    { expiresIn: "1h" }
  );

  res.status(200).json({
    status: "success",
    message: "Login successful",
    data: { user: existingUser, token },
  });
});

export const refreshToken = (req, res) => {
  const { token } = req.body;

  if (!token) return res.status(401).json({ message: "Token required" });

  try {
    const user = jwt.verify(token, TOKEN_KEY);

    const newToken = jwt.sign(
      { id: user.id, email: user.email },
      TOKEN_KEY,
      { expiresIn: "1h" }
    );

    res.json({ token: newToken });
  } catch {
    res.status(401).json({ message: "Invalid or expired token" });
  }
};

export const getAllUsers = catchAsyncError(async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const perPage = 5;
  const skip = (page - 1) * perPage;

  const search = req.query.search || "";

  const filter = search
    ? {
        $or: [
          { username: { $regex: search, $options: "i" } },
          { email: { $regex: search, $options: "i" } },
        ],
      }
    : {};

  const count = await User.countDocuments(filter);

  const users = await User.find(filter)
    .skip(skip)
    .limit(perPage)
    .sort({ updatedAt: -1 });

  res.status(200).json({
    status: "success",
    data: {
      users,
      pagination: {
        page,
        perPage,
        totalUsers: count,
        totalPages: Math.ceil(count / perPage),
      },
    },
  });
});
