
import { Server } from "socket.io";

const userSocketMap = {};
let io;

export function initSocket(server) {
    io = new Server(server, {
        cors: {
            origin: process.env.FRONTEND_URL,
            credentials: true,
        },
    });

    io.on("connection", (socket) => {
        console.log("User connected:", socket.id);

        const userId = socket.handshake.query.userId;

        if (userId) {
            userSocketMap[userId] = socket.id;
        }

        io.emit("getOnlineUsers", Object.keys(userSocketMap));

        // User starts typing
        socket.on("typing", ({ receiverId }) => {
            const receiverSocketId = userSocketMap[receiverId];

            if (receiverSocketId) {
                io.to(receiverSocketId).emit("user typing", {
                    senderId: userId,
                });
            }
        });

        // User stops typing
        socket.on("stop typing", ({ receiverId }) => {
            const receiverSocketId = userSocketMap[receiverId];

            if (receiverSocketId) {
                io.to(receiverSocketId).emit("user stopped typing", {
                    senderId: userId,
                });
            }
        });

        socket.on("disconnect", () => {
            console.log("User disconnected:", socket.id);

            if (userId && userSocketMap[userId] === socket.id) {
                delete userSocketMap[userId];
            }

            io.emit("getOnlineUsers", Object.keys(userSocketMap));
        });
    });

    return io;
}

export function getReceiverSocketId(userId) {
    return userSocketMap[userId];
}

export { io };
