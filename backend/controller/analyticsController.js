import { Task } from "../model/Task.js";
import { catchAsyncError } from "../middleware/catchAsyncError.js";
import logger from "../utils/logger.js";

export const AnalyticsController = {
  getAnalytics: catchAsyncError(async (req, res) => {
    const tasks = await Task.find({ isDeleted: false }).lean();

    const tasksByStatus = tasks.reduce((acc, task) => {
      acc[task.status] = (acc[task.status] || 0) + 1;
      return acc;
    }, {});

    const completedTasks = tasks.filter((task) => task.status === "COMPLETED");
    const tasksCompletedPerUser = completedTasks.reduce((acc, task) => {
      if (task.assignee) {
        const userId = task.assignee.toString();
        acc[userId] = (acc[userId] || 0) + 1;
      }
      return acc;
    }, {});

    const completedTasksWithTime = completedTasks.filter(
      (task) => task.completedAt && task.createdAt
    );
    let averageCompletionTime = 0;
    if (completedTasksWithTime.length > 0) {
      const totalTime = completedTasksWithTime.reduce((sum, task) => {
        const completionTime =
          new Date(task.completedAt) - new Date(task.createdAt);
        return sum + completionTime;
      }, 0);
      averageCompletionTime = totalTime / completedTasksWithTime.length;
      averageCompletionTime = averageCompletionTime / (1000 * 60 * 60 * 24);
    }

    const now = new Date();
    const overdueTasks = tasks.filter(
      (task) =>
        task.dueDate &&
        new Date(task.dueDate) < now &&
        task.status !== "COMPLETED"
    );

    const tasksByPriority = tasks.reduce((acc, task) => {
      acc[task.priority] = (acc[task.priority] || 0) + 1;
      return acc;
    }, {});

    const tasksByAssignee = tasks.reduce((acc, task) => {
      if (task.assignee) {
        const userId = task.assignee.toString();
        acc[userId] = (acc[userId] || 0) + 1;
      }
      return acc;
    }, {});

    const analytics = {
      totalTasks: tasks.length,
      tasksByStatus,
      tasksByPriority,
      tasksCompletedPerUser,
      averageCompletionTimeDays: averageCompletionTime.toFixed(2),
      overdueTasksCount: overdueTasks.length,
      overdueTasks: overdueTasks.map((task) => ({
        _id: task._id,
        title: task.title,
        dueDate: task.dueDate,
        status: task.status,
      })),
      tasksByAssignee,
    };

    logger.info("Analytics data generated");

    res.status(200).json({
      success: true,
      data: analytics,
    });
  }),
};
