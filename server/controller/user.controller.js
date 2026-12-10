
import { catchAsyncError } from "../middlewares/catchAsyncError.middleware.js";
import bcrypt from "bcrypt";
import { User } from "../models/user.model.js";
import { generateJWTToken } from "../utils/jwtToken.js";
import { v2 as cloudinary } from "cloudinary";

// Signup
export const signup = catchAsyncError(async (req, res) => {
    const { fullName, email, password } = req.body;

    if (!fullName || !email || !password) {
        return res.status(400).json({
            success: false,
            message: "Please provide complete details",
        });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(email)) {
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

    const isEmailExist = await User.findOne({ email });

    if (isEmailExist) {
        return res.status(400).json({
            success: false,
            message: "Email already registered",
        });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await User.create({
        fullName,
        email,
        password: hashedPassword,
        avatar: {
            public_id: "",
            url: "",
        },
    });

    generateJWTToken(user, "User registered successfully", 201, res);
});

// Signin
export const signin = catchAsyncError(async (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).json({
            success: false,
            message: "Please provide email and password",
        });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(email)) {
        return res.status(400).json({
            success: false,
            message: "Invalid email format",
        });
    }

    const user = await User.findOne({ email });

    if (!user) {
        return res.status(401).json({
            success: false,
            message: "Invalid credentials",
        });
    }

    const isPasswordValid = await bcrypt.compare(
        password,
        user.password
    );

    if (!isPasswordValid) {
        return res.status(401).json({
            success: false,
            message: "Invalid credentials",
        });
    }

    generateJWTToken(user, "User logged in successfully", 200, res);
});

// Signout
export const signout = catchAsyncError(async (req, res) => {
    res.status(200)
        .cookie("token", "", {
            httpOnly: true,
            maxAge: 0,
            sameSite: "strict",
            secure: process.env.NODE_ENV !== "development",
        })
        .json({
            success: true,
            message: "User signed out successfully",
        });
});

// Get logged-in user
export const getUser = catchAsyncError(async (req, res) => {
    res.status(200).json({
        success: true,
        user: req.user,
    });
});

// Update profile
export const updateProfile = catchAsyncError(async (req, res) => {
    const { fullName, email } = req.body;

    if (
        fullName !== undefined && !fullName.trim() ||
        email !== undefined && !email.trim()
    ) {
        return res.status(400).json({
            success: false,
            message: "Fullname and email can't be empty",
        });
    }

    const data = {};

    if (fullName !== undefined) data.fullName = fullName;
    if (email !== undefined) data.email = email;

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

    res.status(200).json({
        success: true,
        message: "Profile updated successfully",
        user,
    });
});
