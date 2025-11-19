import express from "express";
import { CommentController } from "../controller/commentController.js";
import { auth } from "../middleware/auth.js";
import {
  validateComment,
  validateCommentId,
  validateTaskId,
} from "../middleware/validation.js";

const createCommentRoutes = (io) => {
  const router = express.Router();
  const commentController = CommentController(io);

  /**
   * @swagger
   * tags:
   *   - name: Comments
   *     description: Task comment operations
   */

  router.use(auth);

  /**
   * @swagger
   * /api/tasks/{id}/comments:
   *   post:
   *     summary: Add a comment to a task
   *     tags: [Comments]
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
   *               - content
   *             properties:
   *               content:
   *                 type: string
   *     responses:
   *       201:
   *         description: Comment created
   *         content:
   *           application/json:
   *             schema:
   *               $ref: "#/components/schemas/Comment"
   */
  router.post(
    "/tasks/:id/comments",
    validateTaskId,
    validateComment,
    commentController.addComment
  );

  /**
   * @swagger
   * /api/tasks/{id}/comments:
   *   get:
   *     summary: Get comments for a task
   *     tags: [Comments]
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
   *         description: List of comments
   *         content:
   *           application/json:
   *             schema:
   *               type: array
   *               items:
   *                 $ref: "#/components/schemas/Comment"
   */
  router.get(
    "/tasks/:id/comments",
    validateTaskId,
    commentController.getComments
  );

  /**
   * @swagger
   * /api/comments/{id}:
   *   put:
   *     summary: Update a comment
   *     tags: [Comments]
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
   *               - content
   *             properties:
   *               content:
   *                 type: string
   *     responses:
   *       200:
   *         description: Comment updated
   */
  router.put(
    "/comments/:id",
    validateCommentId,
    validateComment,
    commentController.updateComment
  );

  /**
   * @swagger
   * /api/comments/{id}:
   *   delete:
   *     summary: Delete a comment
   *     tags: [Comments]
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
   *         description: Comment deleted
   */
  router.delete(
    "/comments/:id",
    validateCommentId,
    commentController.deleteComment
  );

  return router;
};

export default createCommentRoutes;

