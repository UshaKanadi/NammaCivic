
const {
    generateOTP,
    getOTPExpiry,
    hashOTP,
    verifyOTP
} = require("../utils/otpUtils");

const MAX_OTP_ATTEMPTS = 5;
const RESEND_COOLDOWN = 60 * 1000;

// Create a new OTP challenge
const createOTPChallenge = () => {
    const otp = generateOTP();

    return {
        deliveryOTP: otp,

        challenge: {
            otpHash: hashOTP(otp),
            expiresAt: getOTPExpiry(),
            isUsed: false,
            attempts: 0
        }
    };
};

// Verify an OTP challenge
const verifyOTPChallenge = (enteredOTP, challenge) => {

    if (!challenge) {
        return {
            success: false,
            message: "OTP challenge not found."
        };
    }

    if (challenge.isUsed) {
        return {
            success: false,
            message: "OTP has already been used."
        };
    }

    const expiryTime = new Date(challenge.expiresAt).getTime();

    if (!Number.isFinite(expiryTime) || Date.now() >= expiryTime) {
        return {
            success: false,
            message: "OTP has expired."
        };
    }

    const attempts = Number(challenge.attempts) || 0;

    if (attempts >= MAX_OTP_ATTEMPTS) {
        return {
            success: false,
            message: "Maximum OTP attempts exceeded."
        };
    }

    // Every validly formed verification request consumes one attempt.
    challenge.attempts = attempts + 1;

    const isValid = verifyOTP(
        enteredOTP,
        challenge.otpHash,
        challenge.expiresAt,
        challenge.isUsed
    );

    if (!isValid) {
        return {
            success: false,
            message: attempts + 1 >= MAX_OTP_ATTEMPTS
                ? "Invalid OTP. Maximum attempts reached."
                : "Invalid OTP."
        };
    }

    challenge.isUsed = true;

    return {
        success: true,
        message: "OTP verified successfully."
    };
};

// Check whether a new OTP can be requested
const canResendOTP = (lastSentAt) => {

    if (!lastSentAt) {
        return true;
    }

    const lastSentTime = new Date(lastSentAt).getTime();

    if (!Number.isFinite(lastSentTime)) {
        return false;
    }

    return Date.now() - lastSentTime >= RESEND_COOLDOWN;
};

// Create separate Email and SMS OTP challenges
const createRegistrationOTPChallenges = () => {

    const email = createOTPChallenge();
    const sms = createOTPChallenge();

    return {
        delivery: {
            emailOTP: email.deliveryOTP,
            smsOTP: sms.deliveryOTP
        },

        challenges: {
            email: email.challenge,
            sms: sms.challenge
        }
    };
};

// Check whether both registration channels are verified
const areRegistrationOTPsVerified = (challenges) => {

    if (!challenges || !challenges.email || !challenges.sms) {
        return false;
    }

    return (
        challenges.email.isUsed === true &&
        challenges.sms.isUsed === true
    );
};

module.exports = {
    createOTPChallenge,
    verifyOTPChallenge,
    canResendOTP,
    createRegistrationOTPChallenges,
    areRegistrationOTPsVerified
};

