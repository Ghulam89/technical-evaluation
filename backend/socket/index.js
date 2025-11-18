import { Server } from "socket.io";
export const initSocket = (server) => {
    const io = new Server(server, {
        cors: {
            origin: "*",
            methods: ["GET", "POST"],
        },
    });

    io.on("connection", (socket) => {
        console.log("User connected:", socket.id);

        socket.on("disconnect", () => {
            console.log("User disconnected:", socket.id);
        });

        // socket.on("task:created", (task) => io.emit("task:created", task));
        // socket.on("task:updated", (task) => io.emit("task:updated", task));
        // socket.on("task:assigned", (data) => io.emit("task:assigned", data));
        // socket.on("comment:added", (comment) => io.emit("comment:added", comment));
    });

    return io;
};
