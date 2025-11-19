import { Task } from "../model/Task.js";
import { catchAsyncError } from "../middleware/catchAsyncError.js";
import logger from "../utils/logger.js";
import { NotificationService } from "../utils/notifications.js";

export const TaskController = (io) => {
  const notificationService = new NotificationService(io);

  const getAllTasks = catchAsyncError(async (req, res) => {
    const {
      page = 1,
      limit = 10,
      status,
      priority,
      assignee,
      search,
      sortBy = "createdAt",
      sortOrder = "desc",
      startDate,
      endDate,
    } = req.query;

    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;

    const filter = { isDeleted: false };

    if (status) filter.status = status;
    if (priority) filter.priority = priority;
    if (assignee) filter.assignee = assignee;
    if (startDate || endDate) {
      filter.dueDate = {};
      if (startDate) filter.dueDate.$gte = new Date(startDate);
      if (endDate) filter.dueDate.$lte = new Date(endDate);
    }
    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: "i" } },
        { description: { $regex: search, $options: "i" } },
      ];
    }

    const sort = {};
    sort[sortBy] = sortOrder === "asc" ? 1 : -1;

    const [tasks, total] = await Promise.all([
      Task.find(filter)
        .populate("assignee", "username email")
        .populate("createdBy", "username email")
        .sort(sort)
        .skip(skip)
        .limit(limitNum)
        .lean(),
      Task.countDocuments(filter),
    ]);

    const result = {
      tasks,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum),
      },
    };

    logger.info(`Retrieved ${tasks.length} tasks`);

    res.status(200).json({
      success: true,
      data: result,
    });
  });

  const getTaskById = catchAsyncError(async (req, res) => {
    const { id } = req.params;

    const task = await Task.findOne({ _id: id, isDeleted: false })
      .populate("assignee", "username email")
      .populate("createdBy", "username email");

    if (!task) {
      return res.status(404).json({
        success: false,
        message: "Task not found",
      });
    }

    res.status(200).json({
      success: true,
      data: task,
    });
  });

  const createTask = catchAsyncError(async (req, res) => {
    const taskData = {
      ...req.body,
      createdBy: req.user._id,
    };

    const task = await Task.create(taskData);
    await task.populate("assignee", "username email");
    await task.populate("createdBy", "username email");

    if (task.assignee) {
      notificationService.notifyTaskAssigned(task.assignee._id.toString(), task);
    }

    notificationService.broadcastTaskCreated(task);

    logger.info(`Task created: ${task._id} by user ${req.user._id}`);

    res.status(201).json({
      success: true,
      message: "Task created successfully",
      data: task,
    });
  });

  const updateTask = catchAsyncError(async (req, res) => {
    const { id } = req.params;
    const updateData = req.body;

    const task = await Task.findOne({ _id: id, isDeleted: false });

    if (!task) {
      return res.status(404).json({
        success: false,
        message: "Task not found",
      });
    }

    const isAssignee = task.assignee?.toString() === req.user._id.toString();
    const isAdmin = req.user.role === "Admin";
    const isCreator = task.createdBy.toString() === req.user._id.toString();

    if (!isAssignee && !isAdmin && !isCreator) {
      return res.status(403).json({
        success: false,
        message: "You don't have permission to update this task",
      });
    }

    Object.assign(task, updateData);
    await task.save();
    await task.populate("assignee", "username email");
    await task.populate("createdBy", "username email");

    if (updateData.status && updateData.status !== task.status) {
      if (task.assignee) {
        notificationService.notifyTaskStatusChange(
          task.assignee._id.toString(),
          task
        );
      }
    }

    notificationService.broadcastTaskUpdated(task);

    logger.info(`Task updated: ${id} by user ${req.user._id}`);

    res.status(200).json({
      success: true,
      message: "Task updated successfully",
      data: task,
    });
  });

  const deleteTask = catchAsyncError(async (req, res) => {
    const { id } = req.params;

    const task = await Task.findOne({ _id: id, isDeleted: false });

    if (!task) {
      return res.status(404).json({
        success: false,
        message: "Task not found",
      });
    }

    const isAdmin = req.user.role === "Admin";
    const isCreator = task.createdBy.toString() === req.user._id.toString();

    if (!isAdmin && !isCreator) {
      return res.status(403).json({
        success: false,
        message: "You don't have permission to delete this task",
      });
    }

    task.isDeleted = true;
    await task.save();

    logger.info(`Task deleted: ${id} by user ${req.user._id}`);

    res.status(200).json({
      success: true,
      message: "Task deleted successfully",
    });
  });

  const updateTaskStatus = catchAsyncError(async (req, res) => {
    const { id } = req.params;
    const { status } = req.body;

    const task = await Task.findOne({ _id: id, isDeleted: false });

    if (!task) {
      return res.status(404).json({
        success: false,
        message: "Task not found",
      });
    }

    const isAssignee = task.assignee?.toString() === req.user._id.toString();
    const isAdmin = req.user.role === "Admin";

    if (!isAssignee && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: "Only assigned user or admin can change task status",
      });
    }

    const validTransitions = {
      TODO: ["IN_PROGRESS"],
      IN_PROGRESS: ["IN_REVIEW", "TODO"],
      IN_REVIEW: ["COMPLETED", "IN_PROGRESS"],
      COMPLETED: [],
    };

    if (!validTransitions[task.status]?.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Invalid status transition from ${task.status} to ${status}`,
      });
    }

    task.status = status;
    await task.save();
    await task.populate("assignee", "username email");
    await task.populate("createdBy", "username email");

    if (task.assignee) {
      notificationService.notifyTaskStatusChange(
        task.assignee._id.toString(),
        task
      );
    }

    notificationService.broadcastTaskUpdated(task);

    logger.info(`Task status updated: ${id} to ${status} by user ${req.user._id}`);

    res.status(200).json({
      success: true,
      message: "Task status updated successfully",
      data: task,
    });
  });

  const assignTask = catchAsyncError(async (req, res) => {
    const { id } = req.params;
    const { assignee } = req.body;

    const task = await Task.findOne({ _id: id, isDeleted: false });

    if (!task) {
      return res.status(404).json({
        success: false,
        message: "Task not found",
      });
    }

    const isAdmin = req.user.role === "Admin";
    const isCreator = task.createdBy.toString() === req.user._id.toString();

    if (!isAdmin && !isCreator) {
      return res.status(403).json({
        success: false,
        message: "You don't have permission to assign this task",
      });
    }

    const previousAssignee = task.assignee?.toString();

    task.assignee = assignee;
    await task.save();
    await task.populate("assignee", "username email");
    await task.populate("createdBy", "username email");

    if (assignee && assignee !== previousAssignee) {
      notificationService.notifyTaskAssigned(assignee, task);
    }

    logger.info(`Task assigned: ${id} to ${assignee} by user ${req.user._id}`);

    res.status(200).json({
      success: true,
      message: "Task assigned successfully",
      data: task,
    });
  });

  const bulkUpdateTasks = catchAsyncError(async (req, res) => {
    const { taskIds, updateData } = req.body;

    if (req.user.role !== "Admin") {
      return res.status(403).json({
        success: false,
        message: "Only admin can perform bulk operations",
      });
    }

    const result = await Task.updateMany(
      { _id: { $in: taskIds }, isDeleted: false },
      { $set: updateData }
    );

    logger.info(`Bulk update: ${result.modifiedCount} tasks updated by user ${req.user._id}`);

    res.status(200).json({
      success: true,
      message: `${result.modifiedCount} tasks updated successfully`,
      data: {
        matched: result.matchedCount,
        modified: result.modifiedCount,
      },
    });
  });

  const bulkAssignTasks = catchAsyncError(async (req, res) => {
    const { taskIds, assignee } = req.body;

    if (req.user.role !== "Admin") {
      return res.status(403).json({
        success: false,
        message: "Only admin can perform bulk operations",
      });
    }

    const result = await Task.updateMany(
      { _id: { $in: taskIds }, isDeleted: false },
      { $set: { assignee } }
    );

    if (assignee) {
      const tasks = await Task.find({ _id: { $in: taskIds } });
      tasks.forEach((task) => {
        notificationService.notifyTaskAssigned(assignee, task);
      });
    }

    logger.info(`Bulk assign: ${result.modifiedCount} tasks assigned to ${assignee} by user ${req.user._id}`);

    res.status(200).json({
      success: true,
      message: `${result.modifiedCount} tasks assigned successfully`,
      data: {
        matched: result.matchedCount,
        modified: result.modifiedCount,
      },
    });
  });

  const bulkDeleteTasks = catchAsyncError(async (req, res) => {
    const { taskIds } = req.body;

    if (req.user.role !== "Admin") {
      return res.status(403).json({
        success: false,
        message: "Only admin can perform bulk operations",
      });
    }

    const result = await Task.updateMany(
      { _id: { $in: taskIds }, isDeleted: false },
      { $set: { isDeleted: true } }
    );

    logger.info(`Bulk delete: ${result.modifiedCount} tasks deleted by user ${req.user._id}`);

    res.status(200).json({
      success: true,
      message: `${result.modifiedCount} tasks deleted successfully`,
      data: {
        matched: result.matchedCount,
        modified: result.modifiedCount,
      },
    });
  });

  return {
    getAllTasks,
    getTaskById,
    createTask,
    updateTask,
    deleteTask,
    updateTaskStatus,
    assignTask,
    bulkUpdateTasks,
    bulkAssignTasks,
    bulkDeleteTasks,
  };
};
