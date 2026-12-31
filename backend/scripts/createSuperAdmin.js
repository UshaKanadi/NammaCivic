
const mongoose = require("mongoose");
require("dotenv").config();

const connectDB = require("../config/db");
const User = require("../models/User");
const { hashPassword } = require("../utils/passwordUtils");

// Create the initial Super Admin account
const createSuperAdmin = async () => {
    try {
        // 1. Validate required environment variables
        const {
            SUPER_ADMIN_NAME,
            SUPER_ADMIN_EMAIL,
            SUPER_ADMIN_MOBILE,
            SUPER_ADMIN_PASSWORD,
            SUPER_ADMIN_ADDRESS,
            SUPER_ADMIN_LOCALITY,
            SUPER_ADMIN_LANGUAGE
        } = process.env;

        const requiredValues = [
            SUPER_ADMIN_NAME,
            SUPER_ADMIN_EMAIL,
            SUPER_ADMIN_MOBILE,
            SUPER_ADMIN_PASSWORD,
            SUPER_ADMIN_ADDRESS,
            SUPER_ADMIN_LOCALITY,
            SUPER_ADMIN_LANGUAGE
        ];

        if (requiredValues.some(value => !value || !value.trim())) {
            throw new Error(
                "Missing Super Admin configuration in .env file."
            );
        }

        const email = SUPER_ADMIN_EMAIL.trim().toLowerCase();
        const mobile = SUPER_ADMIN_MOBILE.trim();

        // 2. Validate email and Indian mobile number
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        const mobileRegex = /^[6-9]\d{9}$/;

        if (!emailRegex.test(email)) {
            throw new Error("Invalid Super Admin email address.");
        }

        if (!mobileRegex.test(mobile)) {
            throw new Error("Invalid Indian mobile number.");
        }

        // 3. Validate password strength
        const password = SUPER_ADMIN_PASSWORD;

        if (
            password.length < 8 ||
            !/[A-Z]/.test(password) ||
            !/[a-z]/.test(password) ||
            !/[0-9]/.test(password) ||
            !/[^A-Za-z0-9]/.test(password)
        ) {
            throw new Error(
                "Password must contain at least 8 characters, uppercase, lowercase, number and special character."
            );
        }

        if (!["English", "Kannada"].includes(SUPER_ADMIN_LANGUAGE)) {
            throw new Error(
                "SUPER_ADMIN_LANGUAGE must be English or Kannada."
            );
        }

        // 4. Connect to MongoDB
        await connectDB();

        // 5. Check for existing email or mobile
        const existingUser = await User.findOne({
            $or: [
                { email },
                { mobile }
            ]
        });

        if (existingUser) {
            throw new Error(
                "An account with this email or mobile number already exists."
            );
        }

        // 6. Hash the initial password
        const hashedPassword = await hashPassword(password);

        // 7. Create Super Admin
        const superAdmin = await User.create({
            fullName: SUPER_ADMIN_NAME.trim(),
            email,
            mobile,
            password: hashedPassword,
            role: "super_admin",
            address: SUPER_ADMIN_ADDRESS.trim(),
            locality: SUPER_ADMIN_LOCALITY.trim(),
            preferredLanguage: SUPER_ADMIN_LANGUAGE,
            isEmailVerified: false,
            isMobileVerified: false,
            isActive: true
        });

        console.log("\nSuper Admin created successfully!");
        console.log("Account ID:", superAdmin._id);
        console.log("Name:", superAdmin.fullName);
        console.log("Role:", superAdmin.role);
        console.log("Email:", superAdmin.email);
        console.log("Password: securely hashed and stored");

    } catch (error) {
        console.error("\nSuper Admin setup failed:", error.message);
        process.exitCode = 1;

    } finally {
        if (mongoose.connection.readyState !== 0) {
            await mongoose.disconnect();
        }
    }
};

createSuperAdmin();
