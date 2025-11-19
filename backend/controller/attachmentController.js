import { Attachment } from "../model/Attachment.js";
import { Task } from "../model/Task.js";
import { catchAsyncError } from "../middleware/catchAsyncError.js";
import { validateFile, getFileUrl } from "../upload/UploadFile.js";
import { unlink } from "fs/promises";
import logger from "../utils/logger.js";

export const AttachmentController = {
  uploadAttachment: catchAsyncError(async (req, res) => {
    const { id } = req.params;
    const file = req.file;

    const validation = validateFile(file);
    if (!validation.valid) {
      return res.status(400).json({
        success: false,
        message: validation.error,
      });
    }

    const task = await Task.findOne({ _id: id, isDeleted: false });
    if (!task) {
      if (file) {
        try {
          await unlink(file.path);
        } catch (error) {
          logger.error(`Error deleting file ${file.path}:`, error);
        }
      }
      return res.status(404).json({
        success: false,
        message: "Task not found",
      });
    }

    const attachment = await Attachment.create({
      task: id,
      filename: file.filename,
      originalName: file.originalname,
      mimeType: file.mimetype,
      size: file.size,
      path: file.path,
      url: getFileUrl(file.filename),
      uploadedBy: req.user._id,
    });

    await attachment.populate("uploadedBy", "username email");

    logger.info(`Attachment uploaded to task ${id} by user ${req.user._id}`);

    res.status(201).json({
      success: true,
      message: "File uploaded successfully",
      data: attachment,
    });
  }),

  getAttachments: catchAsyncError(async (req, res) => {
    const { id } = req.params;

    const task = await Task.findOne({ _id: id, isDeleted: false });
    if (!task) {
      return res.status(404).json({
        success: false,
        message: "Task not found",
      });
    }

    const attachments = await Attachment.find({ task: id, isDeleted: false })
      .populate("uploadedBy", "username email")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      data: attachments,
    });
  }),

  deleteAttachment: catchAsyncError(async (req, res) => {
    const { id } = req.params;

    const attachment = await Attachment.findOne({ _id: id, isDeleted: false });

    if (!attachment) {
      return res.status(404).json({
        success: false,
        message: "Attachment not found",
      });
    }

    const isUploader = attachment.uploadedBy.toString() === req.user._id.toString();
    const isAdmin = req.user.role === "Admin";

    if (!isUploader && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: "You don't have permission to delete this attachment",
      });
    }

    try {
      await unlink(attachment.path);
    } catch (error) {
      logger.error(`Error deleting file ${attachment.path}:`, error);
    }

    attachment.isDeleted = true;
    await attachment.save();

    logger.info(`Attachment deleted: ${id} by user ${req.user._id}`);

    res.status(200).json({
      success: true,
      message: "Attachment deleted successfully",
    });
  }),
};
