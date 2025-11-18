import express from "express";
import http from "http";
import { connectDB } from "./config/database.js";
import ErrorMiddleware from "./middleware/Error.js";
import cors from "cors";
import blogRouter from "./routes/blogRouter.js";
import adminRoute from "./routes/AdminRouter.js";
import tasksRouter from "./routes/TasksRouter.js";
import userRoute from "./routes/userRoute.js";
import path from 'path';
import { fileURLToPath } from 'url';
import { initSocket } from "./socket/index.js";
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
connectDB();
const app = express();
app.use(express.static("static"));
app.use('/images', express.static(path.join(__dirname, 'images')));

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use("/tasks", tasksRouter);
app.use("/user", userRoute);
app.use("/blog", blogRouter);
app.use("/admin", adminRoute);

app.get("/apis", async (req, res) => {
  res.send("App Is Running backend!");
});


app.use(ErrorMiddleware);

const PORT = process.env.PORT || 8000;
const server = http.createServer(app);
const io = initSocket(server);

server.listen(PORT, "0.0.0.0", () => {
  console.log(`Server running on port ${PORT}`);
});