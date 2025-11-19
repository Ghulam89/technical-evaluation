import { body, param, query, validationResult } from "express-validator";
export const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: "Validation failed",
      errors: errors.array(),
    });
  }
  next();
};

export const validateRegister = [
  body("username")
    .trim()
    .isLength({ min: 3, max: 50 })
    .withMessage("Username must be between 3 and 50 characters"),
  body("email").isEmail().normalizeEmail().withMessage("Invalid email address"),
  body("password")
    .isLength({ min: 6 })
    .withMessage("Password must be at least 6 characters"),
  validate,
];

export const validateLogin = [
  body("email").isEmail().normalizeEmail().withMessage("Invalid email address"),
  body("password").notEmpty().withMessage("Password is required"),
  validate,
];


export const validateCreateTask = [
  body("title")
    .trim()
    .notEmpty()
    .withMessage("Title is required")
    .isLength({ max: 200 })
    .withMessage("Title cannot exceed 200 characters"),
  body("description")
    .trim()
    .notEmpty()
    .withMessage("Description is required"),
  body("priority")
    .optional()
    .isIn(["LOW", "MEDIUM", "HIGH", "URGENT"])
    .withMessage("Invalid priority level"),
  body("status")
    .optional()
    .isIn(["TODO", "IN_PROGRESS", "IN_REVIEW", "COMPLETED"])
    .withMessage("Invalid status"),
  body("dueDate")
    .optional()
    .isISO8601()
    .withMessage("Invalid date format"),
  body("assignee")
    .optional()
    .isMongoId()
    .withMessage("Invalid assignee ID"),
  validate,
];

export const validateUpdateTask = [
  body("title")
    .optional()
    .trim()
    .isLength({ max: 200 })
    .withMessage("Title cannot exceed 200 characters"),
  body("priority")
    .optional()
    .isIn(["LOW", "MEDIUM", "HIGH", "URGENT"])
    .withMessage("Invalid priority level"),
  body("status")
    .optional()
    .isIn(["TODO", "IN_PROGRESS", "IN_REVIEW", "COMPLETED"])
    .withMessage("Invalid status"),
  body("dueDate")
    .optional()
    .isISO8601()
    .withMessage("Invalid date format"),
  body("assignee")
    .optional()
    .isMongoId()
    .withMessage("Invalid assignee ID"),
  validate,
];

export const validateTaskId = [
  param("id").isMongoId().withMessage("Invalid task ID"),
  validate,
];

export const validateStatusUpdate = [
  param("id").isMongoId().withMessage("Invalid task ID"),
  body("status")
    .isIn(["TODO", "IN_PROGRESS", "IN_REVIEW", "COMPLETED"])
    .withMessage("Invalid status"),
  validate,
];

export const validateComment = [
  body("content")
    .trim()
    .notEmpty()
    .withMessage("Comment content is required")
    .isLength({ max: 1000 })
    .withMessage("Comment cannot exceed 1000 characters"),
  validate,
];

export const validateCommentId = [
  param("id").isMongoId().withMessage("Invalid comment ID"),
  validate,
];

export const validatePagination = [
  query("page")
    .optional()
    .isInt({ min: 1 })
    .withMessage("Page must be a positive integer"),
  query("limit")
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage("Limit must be between 1 and 100"),
  validate,
];

export const validateBulkUpdate = [
  body("taskIds")
    .isArray({ min: 1 })
    .withMessage("taskIds must be a non-empty array"),
  body("taskIds.*")
    .isMongoId()
    .withMessage("All task IDs must be valid MongoDB IDs"),
  body("updateData")
    .isObject()
    .withMessage("updateData must be an object"),
  validate,
];

export const validateBulkAssign = [
  body("taskIds")
    .isArray({ min: 1 })
    .withMessage("taskIds must be a non-empty array"),
  body("taskIds.*")
    .isMongoId()
    .withMessage("All task IDs must be valid MongoDB IDs"),
  body("assignee")
    .isMongoId()
    .withMessage("Invalid assignee ID"),
  validate,
];

