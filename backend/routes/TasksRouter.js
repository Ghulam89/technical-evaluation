import express from "express";
import { TasksController } from "../controller/TasksController.js";

const TasksRouter = (io) => {
  const router = express.Router();
  const controller = TasksController(io);

  router.route("/").get(controller.getAllTasks).post(controller.createTask);
  router.route("/:id")
    .get(controller.getTaskById)
    .put(controller.updateTaskById)
    .delete(controller.deleteTaskById);
  router.route("/:id/status").patch(controller.updateTaskStatus);
  router.route("/:id/assign").post(controller.assignTask);
  router.route("/bulk-update").post(controller.bulkUpdateTasks);

  return router;
};

export default TasksRouter;
