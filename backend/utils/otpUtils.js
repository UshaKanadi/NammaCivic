
const crypto = require("crypto");

const generateOTP = () => {
    return crypto.randomInt(100000, 1000000).toString();
};

const getOTPExpiry = () => {
    return Date.now() + 5 * 60 * 1000;
};

const hashOTP = (otp) => {
    if (!process.env.OTP_SECRET) {
        throw new Error("OTP_SECRET is missing from environment variables.");
    }

    return crypto
        .createHmac("sha256", process.env.OTP_SECRET)
        .update(otp)
        .digest("hex");
};

const verifyOTP = (enteredOTP, storedHash, expiry, isUsed) => {
    if (isUsed) return false;

    if (Date.now() > new Date(expiry).getTime()) {
        return false;
    }

    if (!/^\d{6}$/.test(enteredOTP)) {
        return false;
    }

    if (
        typeof storedHash !== "string" ||
        !/^[a-f0-9]{64}$/i.test(storedHash)
    ) {
        return false;
    }

    const enteredHash = hashOTP(enteredOTP);

    return crypto.timingSafeEqual(
        Buffer.from(enteredHash, "hex"),
        Buffer.from(storedHash, "hex")
    );
};

module.exports = {
    generateOTP,
    getOTPExpiry,
    hashOTP,
    verifyOTP
};
