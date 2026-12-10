
import { catchAsyncError } from "../middlewares/catchAsyncError.middleware.js";
import { User } from "../models/user.model.js";
import {
    getReceiverSocketId,
    io,
} from "../utils/socket.js";

// Send real-time notification
const notifyUser = (userId, event, payload) => {
    const socketId = getReceiverSocketId(String(userId));

    if (socketId && io) {
        io.to(socketId).emit(event, payload);
    }
};

// Get all users except yourself
export const getAllUsers = catchAsyncError(async (req, res) => {
    const users = await User.find({
        _id: { $ne: req.user._id },
    })
        .select("fullName email avatar sentRequests receivedRequests connections")
        .sort({ createdAt: -1 });

    const formattedUsers = users.map((user) => ({
        _id: user._id,
        fullName: user.fullName,
        email: user.email,
        avatar: user.avatar,
        requestStatus: user.connections.some(
            (id) => id.equals(req.user._id)
        )
            ? "connected"
            : user.receivedRequests.some(
                (id) => id.equals(req.user._id)
            )
                ? "pending"
                : user.sentRequests.some(
                    (id) => id.equals(req.user._id)
                )
                    ? "received"
                    : "none",
    }));

    res.status(200).json({
        success: true,
        users: formattedUsers,
    });
});

// Send request
export const sendRequest = catchAsyncError(async (req, res) => {
    const sender = await User.findById(req.user._id);
    const receiver = await User.findById(req.params.id);

    if (!sender) {
        return res.status(404).json({
            success: false,
            message: "User not found.",
        });
    }

    if (!receiver) {
        return res.status(404).json({
            success: false,
            message: "User not found.",
        });
    }

    if (sender._id.equals(receiver._id)) {
        return res.status(400).json({
            success: false,
            message: "You cannot send a request to yourself.",
        });
    }

    if (sender.connections.some(id => id.equals(receiver._id))) {
        return res.status(400).json({
            success: false,
            message: "Already connected.",
        });
    }

    if (sender.sentRequests.some(id => id.equals(receiver._id))) {
        return res.status(400).json({
            success: false,
            message: "Request already sent.",
        });
    }

    if (sender.receivedRequests.some(id => id.equals(receiver._id))) {
        return res.status(400).json({
            success: false,
            message: "This user has already sent you a request.",
        });
    }

    sender.sentRequests.addToSet(receiver._id);
    receiver.receivedRequests.addToSet(sender._id);

    await Promise.all([sender.save(), receiver.save()]);

    notifyUser(receiver._id, "new connection request", {
        _id: sender._id,
        fullName: sender.fullName,
        email: sender.email,
        avatar: sender.avatar,
    });

    res.status(200).json({
        success: true,
        message: "Connection request sent.",
    });
});

// Cancel request
export const cancelRequest = catchAsyncError(async (req, res) => {
    const sender = await User.findById(req.user._id);
    const receiver = await User.findById(req.params.id);

    if (!sender || !receiver) {
        return res.status(404).json({
            success: false,
            message: "User not found.",
        });
    }

    sender.sentRequests.pull(receiver._id);
    receiver.receivedRequests.pull(sender._id);

    await Promise.all([sender.save(), receiver.save()]);

    notifyUser(receiver._id, "connection request cancelled", {
        userId: sender._id,
    });

    res.status(200).json({
        success: true,
        message: "Request cancelled.",
    });
});

// Accept request
export const acceptRequest = catchAsyncError(async (req, res) => {
    const receiver = await User.findById(req.user._id);
    const sender = await User.findById(req.params.id);

    if (!receiver || !sender) {
        return res.status(404).json({
            success: false,
            message: "User not found.",
        });
    }

    const hasRequest = receiver.receivedRequests.some(
        id => id.equals(sender._id)
    );

    if (!hasRequest) {
        return res.status(400).json({
            success: false,
            message: "No pending request.",
        });
    }

    receiver.receivedRequests.pull(sender._id);
    sender.sentRequests.pull(receiver._id);

    receiver.connections.addToSet(sender._id);
    sender.connections.addToSet(receiver._id);

    await Promise.all([receiver.save(), sender.save()]);

    notifyUser(sender._id, "connection request accepted", {
        userId: receiver._id,
        fullName: receiver.fullName,
        avatar: receiver.avatar,
    });

    res.status(200).json({
        success: true,
        message: "Request accepted.",
    });
});

// Reject request
export const rejectRequest = catchAsyncError(async (req, res) => {
    const receiver = await User.findById(req.user._id);
    const sender = await User.findById(req.params.id);

    if (!receiver || !sender) {
        return res.status(404).json({
            success: false,
            message: "User not found.",
        });
    }

    receiver.receivedRequests.pull(sender._id);
    sender.sentRequests.pull(receiver._id);

    await Promise.all([receiver.save(), sender.save()]);

    notifyUser(sender._id, "connection request rejected", {
        userId: receiver._id,
    });

    res.status(200).json({
        success: true,
        message: "Request rejected.",
    });
});

// Received requests
export const getReceivedRequests = catchAsyncError(async (req, res) => {
    const user = await User.findById(req.user._id).populate(
        "receivedRequests",
        "fullName email avatar"
    );

    res.status(200).json({
        success: true,
        requests: user.receivedRequests,
    });
});

// My connections
export const getConnections = catchAsyncError(async (req, res) => {
    const user = await User.findById(req.user._id).populate(
        "connections",
        "fullName email avatar"
    );

    res.status(200).json({
        success: true,
        connections: user.connections,
    });
});
