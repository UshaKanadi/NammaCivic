
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../../services/api";
import "./Auth.css";

function Register() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    mobile: "",
    password: "",
    confirmPassword: "",
    address: "",
    locality: "",
    preferredLanguage: "English",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    setError("");
  };

  const validateForm = () => {
    if (formData.fullName.trim().length < 3) {
      return "Please enter your full name.";
    }

    if (formData.fullName.trim().length > 100) {
      return "Full name cannot exceed 100 characters.";
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
      return "Please enter a valid email address.";
    }

    if (!/^[6-9]\d{9}$/.test(formData.mobile.trim())) {
      return "Please enter a valid 10-digit Indian mobile number.";
    }

    // Matches backend password requirements exactly.
    const passwordPattern =
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!*?&])[A-Za-z\d@$!*?&]{8,128}$/;

    if (!passwordPattern.test(formData.password)) {
      return "Password must contain at least 8 characters, including uppercase, lowercase, number and one of these special characters: @ $ ! * ? &.";
    }

    if (formData.password !== formData.confirmPassword) {
      return "Passwords do not match.";
    }

    if (formData.password !== formData.password.trim()) {
      return "Password cannot begin or end with spaces.";
    }

    if (formData.address.trim().length < 5) {
      return "Please enter a more complete address.";
    }

    if (formData.address.trim().length > 300) {
      return "Address cannot exceed 300 characters.";
    }

    if (formData.locality.trim().length < 2) {
      return "Please enter a valid locality.";
    }

    if (formData.locality.trim().length > 100) {
      return "Locality cannot exceed 100 characters.";
    }

    return "";
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    const validationError = validateForm();

    if (validationError) {
      setError(validationError);
      return;
    }

    try {
      setLoading(true);

      const response = await api.post("/citizen-auth/register", {
        ...formData,
        fullName: formData.fullName.trim(),
        email: formData.email.trim().toLowerCase(),
        mobile: formData.mobile.trim(),
        address: formData.address.trim(),
        locality: formData.locality.trim(),
      });

      if (response.data.success) {
        const registrationId = response.data.data?.registrationId;

        if (!registrationId) {
          setError(
            "Registration was created, but the registration ID was not received. Please contact support."
          );
          return;
        }

        // Pass the registration ID to the OTP verification pages.
        navigate("/verify-email", {
          state: {
            registrationId,
            email: response.data.data.email,
            mobile: response.data.data.mobile,
          },
        });
      } else {
        setError(
          response.data.message ||
            "Registration could not be completed."
        );
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Registration failed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card register-card">
        <div className="auth-heading">
          <h1>Create Account</h1>
          <p>Join NammaCivic and help improve your community.</p>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="auth-form-group">
            <label htmlFor="fullName">Full Name</label>
            <input
              type="text"
              id="fullName"
              name="fullName"
              placeholder="Enter your full name"
              value={formData.fullName}
              onChange={handleChange}
              autoComplete="name"
              maxLength={100}
              required
            />
          </div>

          <div className="auth-form-group">
            <label htmlFor="email">Email Address</label>
            <input
              type="email"
              id="email"
              name="email"
              placeholder="Enter your email address"
              value={formData.email}
              onChange={handleChange}
              autoComplete="email"
              maxLength={254}
              required
            />
          </div>

          <div className="auth-form-group">
            <label htmlFor="mobile">Mobile Number</label>
            <input
              type="tel"
              id="mobile"
              name="mobile"
              placeholder="10-digit mobile number"
              value={formData.mobile}
              onChange={handleChange}
              maxLength={10}
              inputMode="numeric"
              autoComplete="tel-national"
              required
            />
          </div>

          <div className="auth-form-group">
            <label htmlFor="password">Password</label>

            <div className="password-input-wrapper">
              <input
                type={showPassword ? "text" : "password"}
                id="password"
                name="password"
                placeholder="Create a strong password"
                value={formData.password}
                onChange={handleChange}
                autoComplete="new-password"
                required
              />

              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword((prev) => !prev)}
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>

            <small>
              Minimum 8 characters, uppercase, lowercase, number
              and one special character (@ $ ! * ? &).
            </small>
          </div>

          <div className="auth-form-group">
            <label htmlFor="confirmPassword">Confirm Password</label>

            <div className="password-input-wrapper">
              <input
                type={showConfirmPassword ? "text" : "password"}
                id="confirmPassword"
                name="confirmPassword"
                placeholder="Re-enter your password"
                value={formData.confirmPassword}
                onChange={handleChange}
                autoComplete="new-password"
                required
              />

              <button
                type="button"
                className="password-toggle"
                onClick={() =>
                  setShowConfirmPassword((prev) => !prev)
                }
              >
                {showConfirmPassword ? "Hide" : "Show"}
              </button>
            </div>
          </div>

          <div className="auth-form-group">
            <label htmlFor="address">Address</label>
            <input
              type="text"
              id="address"
              name="address"
              placeholder="Enter your residential address"
              value={formData.address}
              onChange={handleChange}
              autoComplete="street-address"
              maxLength={300}
              required
            />
          </div>

          <div className="auth-form-group">
            <label htmlFor="locality">Locality</label>
            <input
              type="text"
              id="locality"
              name="locality"
              placeholder="Enter your locality"
              value={formData.locality}
              onChange={handleChange}
              maxLength={100}
              required
            />
          </div>

          <div className="auth-form-group">
            <label htmlFor="preferredLanguage">
              Preferred Language
            </label>

            <select
              id="preferredLanguage"
              name="preferredLanguage"
              value={formData.preferredLanguage}
              onChange={handleChange}
              required
            >
              <option value="English">English</option>
              <option value="Kannada">ಕನ್ನಡ</option>
            </select>
          </div>

          {error && <p className="auth-error">{error}</p>}

          <button
            type="submit"
            className="auth-submit-button"
            disabled={loading}
          >
            {loading ? "Registering..." : "Create Account"}
          </button>
        </form>

        <p className="auth-footer-text">
          Already have an account?{" "}
          <Link to="/login">Login</Link>
        </p>

        <Link to="/" className="auth-back-link">
          Back to Home
        </Link>
      </div>
    </div>
  );
}

export default Register;
