
import { catchAsyncError } from "../middlewares/catchAsyncError.middleware.js";
import { User } from "../models/user.model.js";
import { Message } from "../models/message.model.js";
import { v2 as cloudinary } from "cloudinary";
import { getReceiverSocketId, io } from "../utils/socket.js";
import mongoose from "mongoose";

const ALLOWED_REACTIONS = ["❤️", "😂", "👍", "😮", "😢", "🔥"];

// Check whether two users are connected
const areConnected = (user1, user2) => {
    return user1.connections.some((id) => id.equals(user2._id));
};

// Reusable reply population
const replyPopulation = {
    path: "replyTo",
    select: "senderId text media createdAt",
    populate: {
        path: "senderId",
        select: "fullName avatar",
    },
};

// Get accepted connections with unread counts
export const getAllUsers = catchAsyncError(async (req, res) => {
    const myUser = await User.findById(req.user._id).populate(
        "connections",
        "fullName email avatar"
    );

    const connectedUsers = myUser.connections;
    const connectionIds = connectedUsers.map((user) => user._id);

    const [unreadCounts, latestMessages] = await Promise.all([
        Message.aggregate([
            {
                $match: {
                    senderId: { $in: connectionIds },
                    receiverId: myUser._id,
                    isRead: { $ne: true },
                },
            },
            {
                $group: {
                    _id: "$senderId",
                    count: { $sum: 1 },
                },
            },
        ]),
        Message.aggregate([
            {
                $match: {
                    $or: [
                        {
                            senderId: myUser._id,
                            receiverId: { $in: connectionIds },
                        },
                        {
                            senderId: { $in: connectionIds },
                            receiverId: myUser._id,
                        },
                    ],
                },
            },
            { $sort: { createdAt: -1 } },
            {
                $group: {
                    _id: {
                        $cond: [
                            { $eq: ["$senderId", myUser._id] },
                            "$receiverId",
                            "$senderId",
                        ],
                    },
                    lastMessage: {
                        $first: {
                            text: "$text",
                            media: "$media",
                            createdAt: "$createdAt",
                            senderId: "$senderId",
                        },
                    },
                },
            },
        ]),
    ]);

    const unreadMap = {};
    unreadCounts.forEach((item) => {
        unreadMap[item._id.toString()] = item.count;
    });

    const messageMap = {};
    latestMessages.forEach((item) => {
        messageMap[item._id.toString()] = item.lastMessage;
    });

    const usersWithDetails = connectedUsers.map((user) => ({
        ...user.toObject(),
        unreadCount: unreadMap[user._id.toString()] || 0,
        lastMessage: messageMap[user._id.toString()] || null,
    }));

    res.status(200).json({
        success: true,
        users: usersWithDetails,
    });
});

// Get messages and mark incoming messages as read
export const getMessages = catchAsyncError(async (req, res) => {
    const receiverId = req.params.id;
    const myUser = await User.findById(req.user._id);
    const receiver = await User.findById(receiverId);

    if (!receiver) {
        return res.status(404).json({
            success: false,
            message: "User not found.",
        });
    }

    if (!areConnected(myUser, receiver)) {
        return res.status(403).json({
            success: false,
            message: "You can only message your connections.",
        });
    }

    const unreadQuery = {
        senderId: receiverId,
        receiverId: myUser._id,
        isRead: { $ne: true },
    };

    const unreadMessages = await Message.find(unreadQuery).select("_id");

    if (unreadMessages.length > 0) {
        await Message.updateMany(unreadQuery, {
            $set: { isRead: true },
        });

        const senderSocketId = getReceiverSocketId(receiverId.toString());

        if (senderSocketId) {
            io.to(senderSocketId).emit("messages read", {
                readerId: myUser._id.toString(),
                messageIds: unreadMessages.map((message) =>
                    message._id.toString()
                ),
            });
        }
    }

    const messages = await Message.find({
        $or: [
            { senderId: myUser._id, receiverId },
            { senderId: receiverId, receiverId: myUser._id },
        ],
    })
        .populate(replyPopulation)
        .sort({ createdAt: 1 });

    res.status(200).json({
        success: true,
        messages,
    });
});

// Search messages
export const searchMessages = catchAsyncError(async (req, res) => {
    const { q } = req.query;
    const myUser = await User.findById(req.user._id);

    if (!q || !q.trim()) {
        return res.status(400).json({
            success: false,
            message: "Please enter a search keyword.",
        });
    }

    const keyword = q.trim();

    if (keyword.length > 100) {
        return res.status(400).json({
            success: false,
            message: "Search keyword is too long.",
        });
    }

    const escapedKeyword = keyword.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

    const connectionIds = myUser.connections;

    const messages = await Message.find({
        $and: [
            {
                $or: [
                    {
                        senderId: myUser._id,
                        receiverId: { $in: connectionIds },
                    },
                    {
                        senderId: { $in: connectionIds },
                        receiverId: myUser._id,
                    },
                ],
            },
            {
                text: {
                    $regex: escapedKeyword,
                    $options: "i",
                },
            },
        ],
    })
        .populate("senderId", "fullName avatar")
        .populate("receiverId", "fullName avatar")
        .sort({ createdAt: -1 })
        .limit(50);

    res.status(200).json({
        success: true,
        count: messages.length,
        messages,
    });
});

// Send message
export const sendMessage = catchAsyncError(async (req, res) => {
    const { text, replyTo } = req.body;
    const media = req.files?.media;
    const receiverId = req.params.id;

    const sender = await User.findById(req.user._id);
    const receiver = await User.findById(receiverId);

    if (!receiver) {
        return res.status(404).json({
            success: false,
            message: "User not found.",
        });
    }

    if (!areConnected(sender, receiver)) {
        return res.status(403).json({
            success: false,
            message: "Accept the connection request before messaging.",
        });
    }

    const sanitizedText = text?.trim() || "";

    if (!sanitizedText && !media) {
        return res.status(400).json({
            success: false,
            message: "Cannot send empty message.",
        });
    }

    // Validate replied message
    let originalMessage = null;

    if (replyTo) {
        if (!mongoose.Types.ObjectId.isValid(replyTo)) {
            return res.status(400).json({
                success: false,
                message: "Invalid reply message ID.",
            });
        }

        originalMessage = await Message.findOne({
            _id: replyTo,
            $or: [
                { senderId: sender._id, receiverId: receiver._id },
                { senderId: receiver._id, receiverId: sender._id },
            ],
        });

        if (!originalMessage) {
            return res.status(404).json({
                success: false,
                message: "Original message not found.",
            });
        }
    }

    let mediaUrl = "";

    if (media) {
        try {
            const uploadResponse = await cloudinary.uploader.upload(
                media.tempFilePath,
                {
                    resource_type: "auto",
                    folder: "chat-app-media",
                    transformation: [
                        { width: 1080, height: 1080, crop: "limit" },
                        { quality: "auto" },
                        { fetch_format: "auto" },
                    ],
                }
            );

            mediaUrl = uploadResponse?.secure_url;
        } catch (error) {
            console.error("Cloudinary upload error:", error);

            return res.status(500).json({
                success: false,
                message: "Media upload failed.",
            });
        }
    }

    const newMessage = await Message.create({
        senderId: sender._id,
        receiverId,
        text: sanitizedText,
        media: mediaUrl,
        replyTo: originalMessage?._id || null,
    });

    await newMessage.populate(replyPopulation);

    const receiverSocketId = getReceiverSocketId(receiverId.toString());

    if (receiverSocketId) {
        io.to(receiverSocketId).emit("new message", newMessage);
    }

    res.status(201).json(newMessage);
});

// DELETE MESSAGE - SENDER AND RECEIVER BOTH CAN DELETE
export const deleteMessage = catchAsyncError(async (req, res) => {
    const { id } = req.params;
    const userId = req.user._id.toString();

    const message = await Message.findById(id);

    if (!message) {
        return res.status(404).json({
            success: false,
            message: "Message not found.",
        });
    }

    const senderId = message.senderId.toString();
    const receiverId = message.receiverId.toString();

    const isParticipant =
        senderId === userId || receiverId === userId;

    if (!isParticipant) {
        return res.status(403).json({
            success: false,
            message: "You cannot delete this message.",
        });
    }

    await message.deleteOne();

    const eventData = { messageId: id };

    const senderSocketId = getReceiverSocketId(senderId);
    const receiverSocketId = getReceiverSocketId(receiverId);

    if (senderSocketId) {
        io.to(senderSocketId).emit("message deleted", eventData);
    }

    if (receiverSocketId) {
        io.to(receiverSocketId).emit("message deleted", eventData);
    }

    res.status(200).json({
        success: true,
        message: "Message deleted successfully.",
        messageId: id,
    });
});

// Add, change, or remove a reaction
export const toggleReaction = catchAsyncError(async (req, res) => {
    const { id } = req.params;
    const { emoji } = req.body;
    const userId = req.user._id;

    if (!ALLOWED_REACTIONS.includes(emoji)) {
        return res.status(400).json({
            success: false,
            message: "Invalid reaction.",
        });
    }

    const message = await Message.findById(id);

    if (!message) {
        return res.status(404).json({
            success: false,
            message: "Message not found.",
        });
    }

    const isParticipant =
        message.senderId.toString() === userId.toString() ||
        message.receiverId.toString() === userId.toString();

    if (!isParticipant) {
        return res.status(403).json({
            success: false,
            message: "You cannot react to this message.",
        });
    }

    const existingIndex = message.reactions.findIndex(
        (reaction) => reaction.userId.toString() === userId.toString()
    );

    if (
        existingIndex !== -1 &&
        message.reactions[existingIndex].emoji === emoji
    ) {
        message.reactions.splice(existingIndex, 1);
    } else if (existingIndex !== -1) {
        message.reactions[existingIndex].emoji = emoji;
    } else {
        message.reactions.push({ userId, emoji });
    }

    await message.save();

    const eventData = {
        messageId: message._id.toString(),
        reactions: message.reactions,
    };

    const participantIds = [
        message.senderId.toString(),
        message.receiverId.toString(),
    ];

    [...new Set(participantIds)].forEach((participantId) => {
        const socketId = getReceiverSocketId(participantId);

        if (socketId) {
            io.to(socketId).emit("message reaction updated", eventData);
        }
    });

    res.status(200).json({
        success: true,
        message: "Reaction updated successfully.",
        reactions: message.reactions,
    });
});
