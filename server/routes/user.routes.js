
import express from "express";

import {
    signup,
    signin,
    signout,
    getUser,
    updateProfile,
    verifyOTP,
    resendOTP,
    verifyLoginOTP,
    resendLoginOTP,
} from "../controller/user.controller.js";

import { isAuthenticated } from "../middlewares/auth.middleware.js";

const router = express.Router();

// Signup and email verification
router.post("/sign-up", signup);
router.post("/verify-otp", verifyOTP);
router.post("/resend-otp", resendOTP);

// Login and new device verification
router.post("/sign-in", signin);
router.post("/verify-login-otp", verifyLoginOTP);
router.post("/resend-login-otp", resendLoginOTP);

// Authenticated routes
router.post("/sign-out", isAuthenticated, signout);
router.get("/me", isAuthenticated, getUser);
router.put("/update-profile", isAuthenticated, updateProfile);

export default router;
