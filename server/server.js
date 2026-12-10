
import { config } from "dotenv";

config({
    path: "./config/config.env",
});

import app from "./app.js";
import { v2 as cloudinary } from "cloudinary";
import http from "http";
import { initSocket } from "./utils/socket.js";

cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
});

cloudinary.api.ping()
    .then((result) => {
        console.log("Cloudinary API connected:", result.status);
    })
    .catch((error) => {
        console.error("Cloudinary API error:", error.message);
    });

const server = http.createServer(app);

initSocket(server);

server.listen(process.env.PORT || 4000, () => {
    console.log(
        `Server is running on PORT: ${process.env.PORT || 4000} in ${process.env.NODE_ENV} mode`
    );
});
