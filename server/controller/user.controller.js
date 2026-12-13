
import { catchAsyncError } from "../middlewares/catchAsyncError.middleware.js";
import bcrypt from "bcrypt";
import { User } from "../models/user.model.js";
import { PendingUser } from "../models/pendingUser.model.js";
import { PendingLogin } from "../models/pendingLogin.model.js";
import { generateJWTToken } from "../utils/jwtToken.js";
import { sendOTPEmail } from "../utils/sendEmail.js";
import { v2 as cloudinary } from "cloudinary";
import {
    generateDeviceToken,
    hashDeviceToken,
} from "../utils/deviceToken.js";

const generateOTP = () =>
    Math.floor(100000 + Math.random() * 900000).toString();

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// ================= SIGNUP =================

export const signup = catchAsyncError(async (req, res) => {
    const { fullName, email, password } = req.body;

    if (!fullName?.trim() || !email?.trim() || !password) {
        return res.status(400).json({
            success: false,
            message: "Please provide complete details",
        });
    }

    const normalizedEmail = email.trim().toLowerCase();

    if (!emailRegex.test(normalizedEmail)) {
        return res.status(400).json({
            success: false,
            message: "Invalid email format",
        });
    }

    if (password.length < 8) {
        return res.status(400).json({
            success: false,
            message: "Password must be at least 8 characters long",
        });
    }

    if (await User.findOne({ email: normalizedEmail })) {
        return res.status(400).json({
            success: false,
            message: "Email already registered",
        });
    }

    const otp = generateOTP();

    const hashedOTP = await bcrypt.hash(otp, 10);
    const hashedPassword = await bcrypt.hash(password, 10);

    await PendingUser.findOneAndUpdate(
        { email: normalizedEmail },
        {
            fullName: fullName.trim(),
            email: normalizedEmail,
            password: hashedPassword,
            emailOTP: hashedOTP,
            emailOTPExpire: new Date(Date.now() + 5 * 60 * 1000),
            otpAttempts: 0,
            lastOTPSentAt: new Date(),
        },
        { upsert: true, new: true, runValidators: true }
    );

    try {
        await sendOTPEmail(normalizedEmail, otp);
    } catch (error) {
        await PendingUser.deleteOne({ email: normalizedEmail });

        console.error("Signup OTP email error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to send verification email. Please try again.",
        });
    }

    return res.status(200).json({
        success: true,
        message: "Verification code sent to your email",
    });
});

// ================= VERIFY SIGNUP OTP =================

export const verifyOTP = catchAsyncError(async (req, res) => {
    const { email, otp } = req.body;

    if (!email || !otp) {
        return res.status(400).json({
            success: false,
            message: "Email and verification code are required",
        });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const pendingUser = await PendingUser.findOne({
        email: normalizedEmail,
    });

    if (!pendingUser) {
        return res.status(404).json({
            success: false,
            message: "Signup request not found. Please sign up again.",
        });
    }

    if (pendingUser.emailOTPExpire < new Date()) {
        await PendingUser.deleteOne({ _id: pendingUser._id });

        return res.status(400).json({
            success: false,
            message: "Verification code expired. Please sign up again.",
        });
    }

    if (pendingUser.otpAttempts >= 5) {
        await PendingUser.deleteOne({ _id: pendingUser._id });

        return res.status(429).json({
            success: false,
            message: "Too many incorrect attempts. Please sign up again.",
        });
    }

    const isOTPValid = await bcrypt.compare(
        String(otp),
        pendingUser.emailOTP
    );

    if (!isOTPValid) {
        pendingUser.otpAttempts += 1;
        await pendingUser.save();

        return res.status(400).json({
            success: false,
            message: "Incorrect verification code",
        });
    }

    if (await User.findOne({ email: normalizedEmail })) {
        await PendingUser.deleteOne({ _id: pendingUser._id });

        return res.status(400).json({
            success: false,
            message: "Email already registered",
        });
    }

    const user = await User.create({
        fullName: pendingUser.fullName,
        email: pendingUser.email,
        password: pendingUser.password,
        isEmailVerified: true,
        avatar: {
            public_id: "",
            url: "",
        },
    });

    await PendingUser.deleteOne({ _id: pendingUser._id });

    return generateJWTToken(
        user,
        "Email verified and account created successfully",
        201,
        res
    );
});

// ================= RESEND SIGNUP OTP =================

export const resendOTP = catchAsyncError(async (req, res) => {
    const { email } = req.body;

    if (!email) {
        return res.status(400).json({
            success: false,
            message: "Email is required",
        });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const pendingUser = await PendingUser.findOne({
        email: normalizedEmail,
    });

    if (!pendingUser) {
        return res.status(404).json({
            success: false,
            message: "Signup request not found. Please sign up again.",
        });
    }

    const timeSinceLastOTP =
        Date.now() - new Date(pendingUser.lastOTPSentAt).getTime();

    if (timeSinceLastOTP < 60000) {
        return res.status(429).json({
            success: false,
            message: "Please wait 60 seconds before requesting another code.",
        });
    }

    const otp = generateOTP();

    pendingUser.emailOTP = await bcrypt.hash(otp, 10);
    pendingUser.emailOTPExpire = new Date(Date.now() + 5 * 60 * 1000);
    pendingUser.otpAttempts = 0;
    pendingUser.lastOTPSentAt = new Date();

    await pendingUser.save();

    try {
        await sendOTPEmail(normalizedEmail, otp);
    } catch (error) {
        console.error("Resend signup OTP error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to resend verification code.",
        });
    }

    return res.status(200).json({
        success: true,
        message: "A new verification code has been sent",
    });
});

// ================= SIGNIN =================

export const signin = catchAsyncError(async (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).json({
            success: false,
            message: "Please provide email and password",
        });
    }

    const normalizedEmail = email.trim().toLowerCase();

    if (!emailRegex.test(normalizedEmail)) {
        return res.status(400).json({
            success: false,
            message: "Invalid email format",
        });
    }

    const user = await User.findOne({ email: normalizedEmail });

    if (!user) {
        return res.status(401).json({
            success: false,
            message: "Invalid credentials",
        });
    }

    if (user.isEmailVerified === false) {
        return res.status(403).json({
            success: false,
            message: "Please verify your email before signing in.",
        });
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);

    if (!isPasswordValid) {
        return res.status(401).json({
            success: false,
            message: "Invalid credentials",
        });
    }

    // Check trusted device
    const deviceToken = req.cookies?.deviceToken;

    if (deviceToken) {
        const tokenHash = hashDeviceToken(deviceToken);

        const trustedDevice = (user.trustedDevices || []).some(
            (device) => device.tokenHash === tokenHash
        );

        if (trustedDevice) {
            await User.updateOne(
                {
                    _id: user._id,
                    "trustedDevices.tokenHash": tokenHash,
                },
                {
                    $set: {
                        "trustedDevices.$.lastUsedAt": new Date(),
                    },
                }
            );

            return generateJWTToken(
                user,
                "User logged in successfully",
                200,
                res
            );
        }
    }

    // New device: send login OTP
    const otp = generateOTP();

    await PendingLogin.findOneAndUpdate(
        { userId: user._id },
        {
            userId: user._id,
            email: user.email,
            otpHash: await bcrypt.hash(otp, 10),
            otpExpiresAt: new Date(Date.now() + 5 * 60 * 1000),
            otpAttempts: 0,
            lastOTPSentAt: new Date(),
        },
        { upsert: true, new: true }
    );

    try {
        await sendOTPEmail(user.email, otp);
    } catch (error) {
        await PendingLogin.deleteOne({ userId: user._id });

        console.error("Login OTP email error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to send login verification code.",
        });
    }

    return res.status(200).json({
        success: true,
        requiresOTP: true,
        message: "New device detected. Verification code sent to your email.",
    });
});

// ================= VERIFY LOGIN OTP =================

export const verifyLoginOTP = catchAsyncError(async (req, res) => {
    const { email, otp } = req.body;

    if (!email || !otp) {
        return res.status(400).json({
            success: false,
            message: "Email and verification code are required",
        });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const pendingLogin = await PendingLogin.findOne({
        email: normalizedEmail,
    });

    if (!pendingLogin) {
        return res.status(404).json({
            success: false,
            message: "Login verification request not found. Please sign in again.",
        });
    }

    if (pendingLogin.otpExpiresAt < new Date()) {
        await PendingLogin.deleteOne({ _id: pendingLogin._id });

        return res.status(400).json({
            success: false,
            message: "Verification code expired. Please sign in again.",
        });
    }

    if (pendingLogin.otpAttempts >= 5) {
        await PendingLogin.deleteOne({ _id: pendingLogin._id });

        return res.status(429).json({
            success: false,
            message: "Too many incorrect attempts. Please sign in again.",
        });
    }

    const isOTPValid = await bcrypt.compare(
        String(otp),
        pendingLogin.otpHash
    );

    if (!isOTPValid) {
        pendingLogin.otpAttempts += 1;
        await pendingLogin.save();

        return res.status(400).json({
            success: false,
            message: "Incorrect verification code",
        });
    }

    const user = await User.findById(pendingLogin.userId);

    if (!user) {
        await PendingLogin.deleteOne({ _id: pendingLogin._id });

        return res.status(404).json({
            success: false,
            message: "User account not found",
        });
    }

    // Generate a trusted device token
    const rawDeviceToken = generateDeviceToken();
    const tokenHash = hashDeviceToken(rawDeviceToken);

    user.trustedDevices.push({
        tokenHash,
        deviceName: (req.get("User-Agent") || "Unknown Device").slice(0, 150),
        createdAt: new Date(),
        lastUsedAt: new Date(),
    });

    await user.save();

    // Save raw device token in HttpOnly cookie
    const isProduction = process.env.NODE_ENV === "production";

    res.cookie("deviceToken", rawDeviceToken, {
        httpOnly: true,
        maxAge: 365 * 24 * 60 * 60 * 1000,
        sameSite: isProduction ? "none" : "lax",
        secure: isProduction,
        path: "/",
    });

    await PendingLogin.deleteOne({ _id: pendingLogin._id });

    return generateJWTToken(
        user,
        "Device verified. Login successful.",
        200,
        res
    );
});

// ================= RESEND LOGIN OTP =================

export const resendLoginOTP = catchAsyncError(async (req, res) => {
    const { email } = req.body;

    if (!email) {
        return res.status(400).json({
            success: false,
            message: "Email is required",
        });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const pendingLogin = await PendingLogin.findOne({
        email: normalizedEmail,
    });

    if (!pendingLogin) {
        return res.status(404).json({
            success: false,
            message: "Login verification request not found. Please sign in again.",
        });
    }

    const timeSinceLastOTP =
        Date.now() - new Date(pendingLogin.lastOTPSentAt).getTime();

    if (timeSinceLastOTP < 60000) {
        return res.status(429).json({
            success: false,
            message: "Please wait 60 seconds before requesting another code.",
        });
    }

    const otp = generateOTP();

    try {
        await sendOTPEmail(normalizedEmail, otp);
    } catch (error) {
        console.error("Resend login OTP error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to resend login verification code.",
        });
    }

    pendingLogin.otpHash = await bcrypt.hash(otp, 10);
    pendingLogin.otpExpiresAt = new Date(Date.now() + 5 * 60 * 1000);
    pendingLogin.otpAttempts = 0;
    pendingLogin.lastOTPSentAt = new Date();

    await pendingLogin.save();

    return res.status(200).json({
        success: true,
        message: "A new login verification code has been sent",
    });
});

// ================= SIGNOUT =================

export const signout = catchAsyncError(async (req, res) => {
    res.clearCookie("token", {
        httpOnly: true,
        sameSite: "none",
        secure: true,
        path: "/",
    });

    // deviceToken is intentionally NOT cleared.
    // This keeps the device trusted after logout.

    return res.status(200).json({
        success: true,
        message: "User signed out successfully",
    });
});

// ================= GET LOGGED-IN USER =================

export const getUser = catchAsyncError(async (req, res) => {
    return res.status(200).json({
        success: true,
        user: req.user,
    });
});

// ================= UPDATE PROFILE =================

export const updateProfile = catchAsyncError(async (req, res) => {
    const { fullName, email } = req.body;

    if (
        (fullName !== undefined && !fullName.trim()) ||
        (email !== undefined && !email.trim())
    ) {
        return res.status(400).json({
            success: false,
            message: "Fullname and email can't be empty",
        });
    }

    if (
        email !== undefined &&
        email.trim().toLowerCase() !== req.user.email
    ) {
        return res.status(400).json({
            success: false,
            message: "Email changes require a separate verification process.",
        });
    }

    const data = {};

    if (fullName !== undefined) {
        data.fullName = fullName.trim();
    }

    const avatar = req.files?.avatar;

    if (avatar) {
        try {
            const cloudinaryResponse = await cloudinary.uploader.upload(
                avatar.tempFilePath,
                {
                    folder: "chat-app-avatars",
                    resource_type: "image",
                }
            );

            data.avatar = {
                public_id: cloudinaryResponse.public_id,
                url: cloudinaryResponse.secure_url,
            };
        } catch (error) {
            console.error("Cloudinary upload error:", error);

            return res.status(500).json({
                success: false,
                message: error.message,
            });
        }
    }

    const user = await User.findByIdAndUpdate(
        req.user._id,
        data,
        {
            new: true,
            runValidators: true,
        }
    );

    return res.status(200).json({
        success: true,
        message: "Profile updated successfully",
        user,
    });
});
