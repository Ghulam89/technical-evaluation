import express from "express";
import { AttachmentController } from "../controller/attachmentController.js";
import { auth } from "../middleware/auth.js";
import { uploadTaskAttachment } from "../upload/UploadFile.js";
import { validateTaskId, validateCommentId } from "../middleware/validation.js";

const createAttachmentRoutes = () => {
  const router = express.Router();

  /**
   * @swagger
   * tags:
   *   - name: Attachments
   *     description: File attachment operations
   */

  router.use(auth);

  /**
   * @swagger
   * /api/tasks/{id}/attachments:
   *   post:
   *     summary: Upload an attachment for a task
   *     tags: [Attachments]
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
   *         multipart/form-data:
   *           schema:
   *             type: object
   *             properties:
   *               file:
   *                 type: string
   *                 format: binary
   *     responses:
   *       201:
   *         description: Attachment uploaded
   *         content:
   *           application/json:
   *             schema:
   *               $ref: "#/components/schemas/Attachment"
   */
  router.post(
    "/tasks/:id/attachments",
    validateTaskId,
    uploadTaskAttachment,
    AttachmentController.uploadAttachment
  );

  /**
   * @swagger
   * /api/tasks/{id}/attachments:
   *   get:
   *     summary: List task attachments
   *     tags: [Attachments]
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
   *         description: Attachment list
   *         content:
   *           application/json:
   *             schema:
   *               type: array
   *               items:
   *                 $ref: "#/components/schemas/Attachment"
   */
  router.get(
    "/tasks/:id/attachments",
    validateTaskId,
    AttachmentController.getAttachments
  );

  /**
   * @swagger
   * /api/attachments/{id}:
   *   delete:
   *     summary: Delete an attachment
   *     tags: [Attachments]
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
   *         description: Attachment removed
   */
  router.delete(
    "/attachments/:id",
    validateCommentId,
    AttachmentController.deleteAttachment
  );

  return router;
};

export default createAttachmentRoutes;
