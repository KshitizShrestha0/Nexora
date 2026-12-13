
import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
    {
        fullName: {
            type: String,
            required: true,
            trim: true,
        },
        email: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true,
        },
        password: {
            type: String,
            required: true,
        },
        isEmailVerified: {
            type: Boolean,
            default: true,
        },
        avatar: {
            public_id: String,
            url: String,
        },
        sentRequests: [{
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
        }],
        receivedRequests: [{
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
        }],
        connections: [{
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
        }],

        trustedDevices: [{
            tokenHash: {
                type: String,
                required: true,
            },
            deviceName: {
                type: String,
                default: "Unknown Device",
            },
            createdAt: {
                type: Date,
                default: Date.now,
            },
            lastUsedAt: {
                type: Date,
                default: Date.now,
            },
        }],
    },
    { timestamps: true }
);

export const User = mongoose.model("User", userSchema);
