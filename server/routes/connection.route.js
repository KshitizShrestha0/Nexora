
import express from "express";

import {
    getAllUsers,
    sendRequest,
    cancelRequest,
    acceptRequest,
    rejectRequest,
    getReceivedRequests,
    getConnections,
} from "../controller/connection.controller.js";

import { isAuthenticated } from "../middlewares/auth.middleware.js";

const router = express.Router();

router.get("/users", isAuthenticated, getAllUsers);

router.get("/requests/received", isAuthenticated, getReceivedRequests);

router.get("/connections", isAuthenticated, getConnections);

router.post("/:id/send", isAuthenticated, sendRequest);

router.delete("/:id/cancel", isAuthenticated, cancelRequest);

router.put("/:id/accept", isAuthenticated, acceptRequest);

router.delete("/:id/reject", isAuthenticated, rejectRequest);

export default router;
