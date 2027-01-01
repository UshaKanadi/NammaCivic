
/* global require, process, module */

// ============================================
// NammaCivic - Email OTP Service
// ============================================

const nodemailer = require("nodemailer");

// ============================================
// 1. Create Gmail SMTP transporter
// ============================================

const getTransporter = () => {
    const SMTP_USER = process.env.SMTP_USER;
    const SMTP_PASS = process.env.SMTP_PASS;

    if (!SMTP_USER || !SMTP_PASS) {
        throw new Error(
            "SMTP configuration missing. Please configure SMTP_USER and SMTP_PASS."
        );
    }

    return nodemailer.createTransport({
        service: "gmail",

        auth: {
            user: SMTP_USER,
            pass: SMTP_PASS
        }
    });
};

// ============================================
// 2. Send Email OTP
// ============================================

const sendEmailOTP = async (recipientEmail, otp) => {
    try {
        // Validate recipient
        if (
            !recipientEmail ||
            typeof recipientEmail !== "string" ||
            !recipientEmail.trim()
        ) {
            throw new Error("A valid recipient email is required.");
        }

        // Validate OTP
        if (!otp || !/^\d{6}$/.test(String(otp))) {
            throw new Error("A valid 6-digit OTP is required.");
        }

        const transporter = getTransporter();

        const mailOptions = {
            from: {
                name: "NammaCivic",
                address: process.env.SMTP_USER
            },

            to: recipientEmail.trim(),

            subject: "Your NammaCivic Email Verification OTP",

            text: `
Thank you for registering with NammaCivic.

Your email verification OTP is: ${otp}

This OTP is valid for 5 minutes.

Please do not share this OTP with anyone.

Regards,
NammaCivic Team
            `,

            html: `
                <div style="
                    font-family: Arial, sans-serif;
                    max-width: 520px;
                    margin: auto;
                    padding: 24px;
                    color: #1f2937;
                ">

                    <h2 style="color: #2563eb;">
                        NammaCivic
                    </h2>

                    <p>Thank you for registering with NammaCivic.</p>

                    <p>Your email verification OTP is:</p>

                    <div style="
                        font-size: 30px;
                        font-weight: bold;
                        letter-spacing: 8px;
                        padding: 16px;
                        background: #eff6ff;
                        text-align: center;
                        border-radius: 8px;
                    ">
                        ${otp}
                    </div>

                    <p>
                        This OTP is valid for <strong>5 minutes</strong>.
                    </p>

                    <p>
                        Please do not share this OTP with anyone.
                    </p>

                    <p>
                        Regards,<br />
                        NammaCivic Team
                    </p>

                </div>
            `
        };

        // Send email
        const result = await transporter.sendMail(mailOptions);

        // Log delivery metadata only - never log the OTP
        console.log("NammaCivic email submitted to SMTP:", {
            messageId: result.messageId,
            recipient: recipientEmail
        });

        return result;

    } catch (error) {
    console.error("Email OTP sending failed:", error.message);

    throw new Error(
        `Unable to send email OTP: ${error.message}`,
        { cause: error }
    );
}

// ============================================
// 3. Verify SMTP connection
// ============================================

const verifyEmailConnection = async () => {
    try {
        const transporter = getTransporter();

        await transporter.verify();

        console.log("Gmail SMTP connection verified successfully.");

        return true;

    } catch (error) {
        console.error(
            "Gmail SMTP connection failed:",
            error.message
        );

        throw error;
    }
};

// ============================================
// 4. Export functions
// ============================================

module.exports = {
    sendEmailOTP,
    verifyEmailConnection
}
};
