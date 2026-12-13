
import mongoose from "mongoose";

const pendingLoginSchema = new mongoose.Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },
        email: {
            type: String,
            required: true,
            lowercase: true,
        },
        otpHash: {
            type: String,
            required: true,
        },
        otpExpiresAt: {
            type: Date,
            required: true,
        },
        otpAttempts: {
            type: Number,
            default: 0,
        },
        lastOTPSentAt: {
            type: Date,
            default: Date.now,
        },
    },
    { timestamps: true }
);

export const PendingLogin = mongoose.model(
    "PendingLogin",
    pendingLoginSchema
);
