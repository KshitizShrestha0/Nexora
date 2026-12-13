
import mongoose from "mongoose";

const pendingUserSchema = new mongoose.Schema(
    {
        fullName: {
            type: String,
            required: true,
        },
        email: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
        },
        password: {
            type: String,
            required: true,
        },
        emailOTP: {
            type: String,
            required: true,
        },
        emailOTPExpire: {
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

export const PendingUser = mongoose.model(
    "PendingUser",
    pendingUserSchema
);
