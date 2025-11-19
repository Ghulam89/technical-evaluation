import { Comment } from "../model/Comment.js";
import { Task } from "../model/Task.js";
import { catchAsyncError } from "../middleware/catchAsyncError.js";
import logger from "../utils/logger.js";
import { NotificationService } from "../utils/notifications.js";

export const CommentController = (io) => {
  const notificationService = new NotificationService(io);

  const addComment = catchAsyncError(async (req, res) => {
    const { id } = req.params;
    const { content } = req.body;

    const task = await Task.findOne({ _id: id, isDeleted: false });
    if (!task) {
      return res.status(404).json({
        success: false,
        message: "Task not found",
      });
    }

    const comment = await Comment.create({
      task: id,
      user: req.user._id,
      content,
    });

    await comment.populate("user", "username email");

    if (task.assignee && task.assignee.toString() !== req.user._id.toString()) {
      notificationService.notifyCommentAdded(
        task.assignee.toString(),
        comment,
        task
      );
    }
    if (
      task.createdBy.toString() !== req.user._id.toString() &&
      task.createdBy.toString() !== task.assignee?.toString()
    ) {
      notificationService.notifyCommentAdded(
        task.createdBy.toString(),
        comment,
        task
      );
    }

    if (notificationService.io) {
      notificationService.io.emit("comment:added", {
        type: "comment_added",
        comment,
        task: { _id: task._id, title: task.title },
        timestamp: new Date(),
      });
    }

    logger.info(`Comment added to task ${id} by user ${req.user._id}`);

    res.status(201).json({
      success: true,
      message: "Comment added successfully",
      data: comment,
    });
  });

  const getComments = catchAsyncError(async (req, res) => {
    const { id } = req.params;

    const task = await Task.findOne({ _id: id, isDeleted: false });
    if (!task) {
      return res.status(404).json({
        success: false,
        message: "Task not found",
      });
    }

    const comments = await Comment.find({ task: id, isDeleted: false })
      .populate("user", "username email")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      data: comments,
    });
  });

  const updateComment = catchAsyncError(async (req, res) => {
    const { id } = req.params;
    const { content } = req.body;

    const comment = await Comment.findOne({ _id: id, isDeleted: false });

    if (!comment) {
      return res.status(404).json({
        success: false,
        message: "Comment not found",
      });
    }

    if (comment.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: "You can only update your own comments",
      });
    }

    comment.content = content;
    await comment.save();
    await comment.populate("user", "username email");

    logger.info(`Comment updated: ${id} by user ${req.user._id}`);

    res.status(200).json({
      success: true,
      message: "Comment updated successfully",
      data: comment,
    });
  });

  const deleteComment = catchAsyncError(async (req, res) => {
    const { id } = req.params;

    const comment = await Comment.findOne({ _id: id, isDeleted: false });

    if (!comment) {
      return res.status(404).json({
        success: false,
        message: "Comment not found",
      });
    }

    const isOwner = comment.user.toString() === req.user._id.toString();
    const isAdmin = req.user.role === "Admin";

    if (!isOwner && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: "You don't have permission to delete this comment",
      });
    }

    comment.isDeleted = true;
    await comment.save();

    logger.info(`Comment deleted: ${id} by user ${req.user._id}`);

    res.status(200).json({
      success: true,
      message: "Comment deleted successfully",
    });
  });

  return {
    addComment,
    getComments,
    updateComment,
    deleteComment,
  };
};
