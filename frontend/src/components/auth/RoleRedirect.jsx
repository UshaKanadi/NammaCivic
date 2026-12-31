
    import { Navigate } from "react-router-dom";

    // ========================================
    // ROLE-BASED DASHBOARD REDIRECTION
    // ========================================

    function RoleRedirect() {
    // Get authentication token
    const token = localStorage.getItem("nammaCivicToken");

    // Retrieve logged-in user
    let user = null;

    try {
        const storedUser = localStorage.getItem("nammaCivicUser");

        if (storedUser) {
        user = JSON.parse(storedUser);
        }
    } catch (error) {
        console.error("Unable to read stored user information:", error);

        user = null;
    }

    // ========================================
    // CHECK AUTHENTICATION
    // ========================================

    if (!token || !user || typeof user !== "object") {
        localStorage.removeItem("nammaCivicToken");
        localStorage.removeItem("nammaCivicUser");

        return <Navigate to="/login" replace />;
    }

    // ========================================
    // IDENTIFY USER ROLE
    // ========================================

    const role =
        typeof user.role === "string"
        ? user.role.trim().toLowerCase()
        : "";

    // ========================================
    // REDIRECT BASED ON ROLE
    // ========================================

    switch (role) {
        // Citizen Dashboard
        case "citizen":
        return (
            <Navigate
            to="/citizen/dashboard"
            replace
            />
        );

        // Admin Dashboard
        case "admin":
        case "super_admin":
        return (
            <Navigate
            to="/admin/dashboard"
            replace
            />
        );

        // Department Officer Dashboard
        case "officer":
        return (
            <Navigate
            to="/officer/dashboard"
            replace
            />
        );

        // Invalid or unsupported role
        default:
        localStorage.removeItem("nammaCivicToken");
        localStorage.removeItem("nammaCivicUser");

        return (
            <Navigate
            to="/login"
            replace
            />
        );
    }
    }

    export default RoleRedirect;
