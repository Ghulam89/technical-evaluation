import express from "express";
import { TaskController } from "../controller/taskController.js";
import { auth, allowRoles } from "../middleware/auth.js";
import {
  validateCreateTask,
  validateUpdateTask,
  validateTaskId,
  validateStatusUpdate,
  validatePagination,
  validateBulkUpdate,
  validateBulkAssign,
} from "../middleware/validation.js";

const createTaskRoutes = (io) => {
  const router = express.Router();
  const taskController = TaskController(io);

  /**
   * @swagger
   * tags:
   *   - name: Tasks
   *     description: Task management operations
   */

  router.use(auth);

  /**
   * @swagger
   * /api/tasks:
   *   get:
   *     summary: Get paginated tasks
   *     tags: [Tasks]
   *     security:
   *       - bearerAuth: []
   *     parameters:
   *       - in: query
   *         name: page
   *         schema:
   *           type: integer
   *           default: 1
   *       - in: query
   *         name: limit
   *         schema:
   *           type: integer
   *           default: 10
   *       - in: query
   *         name: status
   *         schema:
   *           type: string
   *       - in: query
   *         name: search
   *         schema:
   *           type: string
   *     responses:
   *       200:
   *         description: List of tasks
   *         content:
   *           application/json:
   *             schema:
   *               type: object
   *               properties:
   *                 success:
   *                   type: boolean
   *                 data:
   *                   type: array
   *                   items:
   *                     $ref: "#/components/schemas/Task"
   *                 meta:
   *                   $ref: "#/components/schemas/PaginationMeta"
   */
  router.get(
    "/",
    validatePagination,
    taskController.getAllTasks
  );

  /**
   * @swagger
   * /api/tasks/{id}:
   *   get:
   *     summary: Get task by ID
   *     tags: [Tasks]
   *     security:
   *       - bearerAuth: []
   *     parameters:
   *       - in: path
   *         name: id
   *         required: true
   *         schema:
   *           type: string
   *     responses:
   *       200:
   *         description: Task details
   *         content:
   *           application/json:
   *             schema:
   *               $ref: "#/components/schemas/Task"
   *       404:
   *         description: Task not found
   */
  router.get("/:id", validateTaskId, taskController.getTaskById);

  /**
   * @swagger
   * /api/tasks:
   *   post:
   *     summary: Create a new task
   *     tags: [Tasks]
   *     security:
   *       - bearerAuth: []
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             $ref: "#/components/schemas/CreateTaskInput"
   *     responses:
   *       201:
   *         description: Task created successfully
   *         content:
   *           application/json:
   *             schema:
   *               $ref: "#/components/schemas/Task"
   *       400:
   *         description: Validation error
   */
  router.post("/", validateCreateTask, taskController.createTask);

  /**
   * @swagger
   * /api/tasks/{id}:
   *   put:
   *     summary: Update a task
   *     tags: [Tasks]
   *     security:
   *       - bearerAuth: []
   *     parameters:
   *       - in: path
   *         name: id
   *         required: true
   *         schema:
   *           type: string
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             $ref: "#/components/schemas/UpdateTaskInput"
   *     responses:
   *       200:
   *         description: Task updated successfully
   *       404:
   *         description: Task not found
   */
  router.put("/:id", validateTaskId, validateUpdateTask, taskController.updateTask);

  /**
   * @swagger
   * /api/tasks/{id}:
   *   delete:
   *     summary: Delete a task
   *     tags: [Tasks]
   *     security:
   *       - bearerAuth: []
   *     parameters:
   *       - in: path
   *         name: id
   *         required: true
   *         schema:
   *           type: string
   *     responses:
   *       204:
   *         description: Task deleted
   *       404:
   *         description: Task not found
   */
  router.delete("/:id", validateTaskId, taskController.deleteTask);

  /**
   * @swagger
   * /api/tasks/{id}/status:
   *   patch:
   *     summary: Update task status
   *     tags: [Tasks]
   *     security:
   *       - bearerAuth: []
   *     parameters:
   *       - in: path
   *         name: id
   *         required: true
   *         schema:
   *           type: string
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             required:
   *               - status
   *             properties:
   *               status:
   *                 type: string
   *                 enum: [Todo, In Progress, In Review, Completed]
   *     responses:
   *       200:
   *         description: Status updated
   */
  router.patch(
    "/:id/status",
    validateTaskId,
    validateStatusUpdate,
    taskController.updateTaskStatus
  );

  /**
   * @swagger
   * /api/tasks/{id}/assign:
   *   post:
   *     summary: Assign a task to users
   *     tags: [Tasks]
   *     security:
   *       - bearerAuth: []
   *     parameters:
   *       - in: path
   *         name: id
   *         required: true
   *         schema:
   *           type: string
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             required:
   *               - assignees
   *             properties:
   *               assignees:
   *                 type: array
   *                 items:
   *                   type: string
   *     responses:
   *       200:
   *         description: Task assigned
   */
  router.post(
    "/:id/assign",
    validateTaskId,
    taskController.assignTask
  );

  /**
   * @swagger
   * /api/tasks/bulk-update:
   *   post:
   *     summary: Bulk update tasks
   *     description: Only Admins can perform bulk updates.
   *     tags: [Tasks]
   *     security:
   *       - bearerAuth: []
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             properties:
   *               taskIds:
   *                 type: array
   *                 items:
   *                   type: string
   *               updates:
   *                 $ref: "#/components/schemas/UpdateTaskInput"
   *     responses:
   *       200:
   *         description: Tasks updated
   */
  router.post(
    "/bulk-update",
    allowRoles("Admin"),
    validateBulkUpdate,
    taskController.bulkUpdateTasks
  );

  /**
   * @swagger
   * /api/tasks/bulk-assign:
   *   post:
   *     summary: Bulk assign users to tasks
   *     description: Only Admins can perform this operation.
   *     tags: [Tasks]
   *     security:
   *       - bearerAuth: []
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             required:
   *               - taskIds
   *               - assignees
   *             properties:
   *               taskIds:
   *                 type: array
   *                 items:
   *                   type: string
   *               assignees:
   *                 type: array
   *                 items:
   *                   type: string
   *     responses:
   *       200:
   *         description: Tasks updated with new assignees
   */
  router.post(
    "/bulk-assign",
    allowRoles("Admin"),
    validateBulkAssign,
    taskController.bulkAssignTasks
  );

  /**
   * @swagger
   * /api/tasks/bulk-delete:
   *   post:
   *     summary: Bulk delete tasks
   *     description: Only Admins can perform this operation.
   *     tags: [Tasks]
   *     security:
   *       - bearerAuth: []
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             required:
   *               - taskIds
   *             properties:
   *               taskIds:
   *                 type: array
   *                 items:
   *                   type: string
   *     responses:
   *       200:
   *         description: Tasks deleted
   */
  router.post(
    "/bulk-delete",
    allowRoles("Admin"),
    validateBulkAssign,
    taskController.bulkDeleteTasks
  );

  return router;
};

export default createTaskRoutes;

