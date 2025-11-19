import { Server } from "socket.io";
import jwt from "jsonwebtoken";
import { TOKEN_KEY } from "../config/index.js";
import { User } from "../model/User.js";
import logger from "../utils/logger.js";

export const initSocket = (server) => {
  const io = new Server(server, {
    cors: {
      origin: process.env.CORS_ORIGIN || "*",
      methods: ["GET", "POST"],
      credentials: true,
    },
  });

 
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token || socket.handshake.headers.authorization?.split(" ")[1];

      if (!token) {
        return next(new Error("Authentication error: Token required"));
      }

      const decoded = jwt.verify(token, TOKEN_KEY);
      const user = await User.findById(decoded.id).select("-password");

      if (!user) {
        return next(new Error("Authentication error: User not found"));
      }

      socket.user = user;
      next();
    } catch (error) {
      logger.error("Socket authentication error:", error);
      next(new Error("Authentication error: Invalid token"));
    }
  });

  io.on("connection", (socket) => {
    const userId = socket.user._id.toString();
    const userRoom = `user:${userId}`;


    socket.join(userRoom);
    logger.info(`User connected: ${socket.user.email} (${socket.id})`);

    
    socket.on("disconnect", () => {
      logger.info(`User disconnected: ${socket.user.email} (${socket.id})`);
    });

    
    socket.on("task:subscribe", (taskId) => {
      socket.join(`task:${taskId}`);
      logger.info(`User ${socket.user.email} subscribed to task ${taskId}`);
    });

    socket.on("task:unsubscribe", (taskId) => {
      socket.leave(`task:${taskId}`);
      logger.info(`User ${socket.user.email} unsubscribed from task ${taskId}`);
    });
  });

  return io;
};
