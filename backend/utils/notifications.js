export class NotificationService {
  constructor(io) {
    this.io = io;
  }

  notifyTaskAssigned(userId, task) {
    if (this.io) {
      this.io.to(`user:${userId}`).emit("task:assigned", {
        type: "task_assigned",
        message: `You have been assigned to task: ${task.title}`,
        task,
        timestamp: new Date(),
      });
    }
  }

  notifyTaskStatusChange(userId, task) {
    if (this.io) {
      this.io.to(`user:${userId}`).emit("task:updated", {
        type: "task_status_changed",
        message: `Task "${task.title}" status changed to ${task.status}`,
        task,
        timestamp: new Date(),
      });
    }
  }

  notifyCommentAdded(userId, comment, task) {
    if (this.io) {
      this.io.to(`user:${userId}`).emit("comment:added", {
        type: "comment_added",
        message: `New comment on task: ${task.title}`,
        comment,
        task,
        timestamp: new Date(),
      });
    }
  }

  broadcastTaskCreated(task) {
    if (this.io) {
      this.io.emit("task:created", {
        type: "task_created",
        message: `New task created: ${task.title}`,
        task,
        timestamp: new Date(),
      });
    }
  }

  broadcastTaskUpdated(task) {
    if (this.io) {
      this.io.emit("task:updated", {
        type: "task_updated",
        message: `Task updated: ${task.title}`,
        task,
        timestamp: new Date(),
      });
    }
  }
}
