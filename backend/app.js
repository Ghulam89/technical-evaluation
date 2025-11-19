import express from "express";
import http from "http";
import { connectDB } from "./config/database.js";
import ErrorMiddleware from "./middleware/Error.js";
import { securityHeaders, corsOptions, requestSizeLimit } from "./middleware/security.js";
import { apiLimiter } from "./middleware/rateLimiter.js";
import logger from "./utils/logger.js";
import { initSocket } from "./socket/index.js";
import path from "path";
import { fileURLToPath } from "url";

// Routes
import authRoutes from "./routes/authRoutes.js";
import taskRoutes from "./routes/taskRoutes.js";
import commentRoutes from "./routes/commentRoutes.js";
import attachmentRoutes from "./routes/attachmentRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import analyticsRoutes from "./routes/analyticsRoutes.js";

// Swagger
import swaggerJsdoc from "swagger-jsdoc";
import swaggerUi from "swagger-ui-express";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load environment variables
import dotenv from "dotenv";
dotenv.config();

// Connect to database
connectDB();

// Create Express app
const app = express();

// Create HTTP server
const server = http.createServer(app);

// Initialize Socket.IO
const io = initSocket(server);

// Security middleware
app.use(securityHeaders);
app.use(express.json({ limit: requestSizeLimit }));
app.use(express.urlencoded({ extended: true, limit: requestSizeLimit }));
app.use(express.static("static"));

app.use("/api/uploads", express.static(path.join(__dirname, "uploads")));

app.use("/images", express.static(path.join(__dirname, "images")));
app.use("/api/images", express.static(path.join(__dirname, "images")));

import cors from "cors";
app.use(cors(corsOptions));

app.use("/api/", apiLimiter);
const swaggerOptions = {
  definition: {
    openapi: "3.0.0",
    info: {
      title: "Task Management API",
      version: "1.0.0",
      description: "RESTful API for Task Management System with real-time notifications",
      contact: {
        name: "API Support",
      },
    },
    servers: [
      {
        url: process.env.BASE_URL || "http://localhost:8000",
        description: "Development server",
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "JWT",
        },
      },
      schemas: {
        ErrorResponse: {
          type: "object",
          properties: {
            success: { type: "boolean", example: false },
            message: { type: "string", example: "Validation error" },
            errors: {
              type: "array",
              items: { type: "string" },
            },
          },
        },
        PaginationMeta: {
          type: "object",
          properties: {
            page: { type: "integer", example: 1 },
            limit: { type: "integer", example: 10 },
            totalPages: { type: "integer", example: 5 },
            totalDocuments: { type: "integer", example: 48 },
          },
        },
        User: {
          type: "object",
          properties: {
            _id: { type: "string", example: "64f0c3e5a1b2c3d4e5f60789" },
            name: { type: "string", example: "John Doe" },
            email: { type: "string", example: "john@example.com" },
            role: { type: "string", enum: ["Admin", "Manager", "Member"] },
            avatar: { type: "string", nullable: true },
          },
        },
        AuthResponse: {
          type: "object",
          properties: {
            success: { type: "boolean", example: true },
            token: { type: "string" },
            refreshToken: { type: "string" },
            user: { $ref: "#/components/schemas/User" },
          },
        },
        Task: {
          type: "object",
          properties: {
            _id: { type: "string" },
            title: { type: "string" },
            description: { type: "string" },
            priority: { type: "string", enum: ["Low", "Medium", "High", "Critical"] },
            status: { type: "string", enum: ["Todo", "In Progress", "In Review", "Completed"] },
            dueDate: { type: "string", format: "date-time" },
            tags: {
              type: "array",
              items: { type: "string" },
            },
            assignees: {
              type: "array",
              items: { $ref: "#/components/schemas/User" },
            },
            createdBy: { $ref: "#/components/schemas/User" },
            createdAt: { type: "string", format: "date-time" },
            updatedAt: { type: "string", format: "date-time" },
          },
        },
        CreateTaskInput: {
          type: "object",
          required: ["title", "description", "priority", "assignees"],
          properties: {
            title: { type: "string" },
            description: { type: "string" },
            priority: { type: "string" },
            dueDate: { type: "string", format: "date-time" },
            tags: {
              type: "array",
              items: { type: "string" },
            },
            assignees: {
              type: "array",
              items: { type: "string" },
            },
          },
        },
        UpdateTaskInput: {
          type: "object",
          properties: {
            title: { type: "string" },
            description: { type: "string" },
            priority: { type: "string" },
            status: { type: "string" },
            dueDate: { type: "string", format: "date-time" },
            tags: {
              type: "array",
              items: { type: "string" },
            },
            assignees: {
              type: "array",
              items: { type: "string" },
            },
          },
        },
        Comment: {
          type: "object",
          properties: {
            _id: { type: "string" },
            content: { type: "string" },
            task: { type: "string" },
            author: { $ref: "#/components/schemas/User" },
            createdAt: { type: "string", format: "date-time" },
            updatedAt: { type: "string", format: "date-time" },
          },
        },
        Attachment: {
          type: "object",
          properties: {
            _id: { type: "string" },
            task: { type: "string" },
            originalName: { type: "string" },
            fileName: { type: "string" },
            mimeType: { type: "string" },
            size: { type: "integer" },
            url: { type: "string" },
            uploadedBy: { $ref: "#/components/schemas/User" },
            createdAt: { type: "string", format: "date-time" },
          },
        },
      },
    },
    security: [
      {
        bearerAuth: [],
      },
    ],
  },
  apis: [
    path.join(__dirname, "routes/**/*.js"),
    path.join(__dirname, "controller/**/*.js"),
  ],
};

const swaggerSpec = swaggerJsdoc(swaggerOptions);
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));

app.get("/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Server is running",
    timestamp: new Date().toISOString(),
  });
});

app.use("/api/auth", authRoutes);
app.use("/api/tasks", taskRoutes(io));
app.use("/api", commentRoutes(io));
app.use("/api", attachmentRoutes());
app.use("/api/users", userRoutes);
app.use("/api/analytics", analyticsRoutes());
app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "Task Management API",
    version: "1.0.0",
    documentation: "/api-docs",
  });
});
app.use(ErrorMiddleware);
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "Route not found",
  });
});

const PORT = process.env.PORT || 8000;

server.listen(PORT, "0.0.0.0", () => {
  logger.info(`Server running on port ${PORT}`);
  logger.info(`API Documentation: http://localhost:${PORT}/api-docs`);
});

process.on("unhandledRejection", (err) => {
  logger.error("Unhandled Promise Rejection:", err);
  server.close(() => {
    process.exit(1);
  });
});

process.on("uncaughtException", (err) => {
  logger.error("Uncaught Exception:", err);
  process.exit(1);
});

export { io };
