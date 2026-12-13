
import nodemailer from "nodemailer";

export const sendOTPEmail = async (email, otp) => {
    const transporter = nodemailer.createTransport({
        service: "gmail",
        auth: {
            user: process.env.EMAIL_USER,
            pass: process.env.EMAIL_PASS,
        },
    });

    try {
        const info = await transporter.sendMail({
            from: `"Nexora" <${process.env.EMAIL_USER}>`,
            to: email,
            subject: "Verify your Nexora account",
            html: `
                <div style="font-family:Arial;padding:25px;">
                    <h2>Welcome to Nexora!</h2>
                    <p>Your email verification code is:</p>
                    <h1 style="letter-spacing:8px;color:#087E78;">${otp}</h1>
                    <p>This code expires in 5 minutes.</p>
                </div>
            `,
        });

        console.log("OTP email sent successfully:", info.messageId);
        return info;

    } catch (error) {
        console.error("OTP EMAIL ERROR:", error.message);
        throw error;
    }
};
