
import crypto from "crypto";

export const generateDeviceToken = () => {
    return crypto.randomBytes(32).toString("hex");
};

export const hashDeviceToken = (token) => {
    return crypto
        .createHash("sha256")
        .update(token)
        .digest("hex");
};
