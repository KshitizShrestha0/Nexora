
import express from "express";

import {
    getAllUsers,
    getMessages,
    sendMessage,
    deleteMessage,
    toggleReaction,
    searchMessages,
} from "../controller/message.controller.js";

import { isAuthenticated } from "../middlewares/auth.middleware.js";

const router = express.Router();

router.get("/users", isAuthenticated, getAllUsers);

// Global message search
router.get("/search", isAuthenticated, searchMessages);

router.get("/:id", isAuthenticated, getMessages);

router.post("/send/:id", isAuthenticated, sendMessage);

router.delete("/delete/:id", isAuthenticated, deleteMessage);

router.put("/react/:id", isAuthenticated, toggleReaction);

export default router;
