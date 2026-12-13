
import { Resend } from "resend";

const resend = new Resend(process.env.RESEND_API_KEY);

export const sendOTPEmail = async (email, otp) => {
    try {
        const { data, error } = await resend.emails.send({
            from: "Nexora <noreply@kshitizshrestha08.com.np>",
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

        if (error) {
            throw new Error(error.message);
        }

        console.log("OTP email sent successfully:", data.id);
        return data;

    } catch (error) {
        console.error("OTP EMAIL ERROR:", error.message);
        throw error;
    }
};
