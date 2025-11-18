import { catchAsyncError } from "../middleware/catchAsyncError.js";
import { Tasks } from "../model/Tasks.js";

export const TasksController = (io) => ({
  getAllTasks: catchAsyncError(async (req, res) => {
    const tasks = await Tasks.find();
    res.status(200).json({ success: true, tasks });
  }),

  getTaskById: catchAsyncError(async (req, res) => {
    const task = await Tasks.findById(req.params.id);
    if (!task) return res.status(404).json({ success: false, message: "Task not found" });
    res.status(200).json({ success: true, task });
  }),

  createTask: catchAsyncError(async (req, res) => {
    const task = await Tasks.create(req.body);
    io.emit("task:created", task);
    res.status(201).json({ success: true, task });
  }),

  updateTaskById: catchAsyncError(async (req, res) => {
    const task = await Tasks.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!task) return res.status(404).json({ success: false, message: "Task not found" });
    io.emit("task:updated", task);
    res.status(200).json({ success: true, task });
  }),

  deleteTaskById: catchAsyncError(async (req, res) => {
    const task = await Tasks.findByIdAndDelete(req.params.id);
    if (!task) return res.status(404).json({ success: false, message: "Task not found" });
    res.status(200).json({ success: true, message: "Task deleted successfully" });
  }),

  updateTaskStatus: catchAsyncError(async (req, res) => {
    const { status } = req.body;
    const task = await Tasks.findByIdAndUpdate(req.params.id, { status }, { new: true });
    if (!task) return res.status(404).json({ success: false, message: "Task not found" });
    io.emit("task:updated", task);
    res.status(200).json({ success: true, task });
  }),

  assignTask: catchAsyncError(async (req, res) => {
    const { assignedTo } = req.body;
    const task = await Tasks.findByIdAndUpdate(req.params.id, { assignedTo }, { new: true });
    if (!task) return res.status(404).json({ success: false, message: "Task not found" });
    io.emit("task:assigned", task);
    res.status(200).json({ success: true, task });
  }),

  bulkUpdateTasks: catchAsyncError(async (req, res) => {
    const { taskIds, updateData } = req.body; 
    const tasks = await Tasks.updateMany(
      { _id: { $in: taskIds } },
      { $set: updateData },
      { new: true }
    );
    io.emit("task:updated", tasks);
    res.status(200).json({ success: true, tasks });
  }),
});
