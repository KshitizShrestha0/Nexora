import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Eye, EyeOff } from "lucide-react";
import axios from "axios";
import logo from "../assets/nexora-logo.png"; // same logo file as the other pages

const API = import.meta.env.VITE_API_URL;

const FONT_FAMILY = "'Bricolage Grotesque', system-ui, sans-serif";
const FONT_IMPORT =
  "@import url('https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@400;600;700&display=swap');";

const inputClass =
  "w-full bg-white border border-[#D5E0E2] rounded-xl px-4 py-[13px] text-[15px] text-[#13262C] placeholder:text-[#5B6F75]/70 outline-none transition focus:border-[#0B6F77] focus:ring-2 focus:ring-[#0B6F77]/15";

const labelClass = "block text-sm font-semibold mb-1.5";

/**
 * Crops the logo PNG to just the mark + wordmark and blends its dark
 * background into the panel. If you export a transparent, tightly-cropped
 * logo, replace this with: <img src={logo} alt="Nexora Chat App" className="h-12 w-auto" />
 */
function Logo({ className = "" }) {
  return (
    <div className={`relative aspect-[1325/435] overflow-hidden ${className}`}>
      <img
        src={logo}
        alt="Nexora Chat App"
        className="absolute max-w-none mix-blend-lighten select-none"
        style={{ width: "115.9%", left: "-9.06%", top: "-56.3%" }}
        draggable={false}
      />
    </div>
  );
}

function Signup() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    fullName: "",
    email: "",
    password: "",
    confirmPassword: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (form.password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    if (form.password !== form.confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      const { data } = await axios.post(
        `${API}/user/sign-up`,
        {
          fullName: form.fullName,
          email: form.email,
          password: form.password,
        },
        {
          withCredentials: true,
        }
      );

      if (data.success) {
        navigate("/chat", { replace: true });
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
    <div
      className="min-h-[100dvh] w-full grid grid-cols-1 md:grid-cols-2 bg-[#EEF3F4] text-[#13262C]"
      style={{ fontFamily: FONT_FAMILY }}
    >
      <style>{FONT_IMPORT}</style>

      {/* LEFT PANEL */}
      <section className="bg-[#0F2A30] text-white px-6 py-8 sm:px-10 sm:py-10 lg:p-16 flex flex-col justify-between gap-10 min-h-[340px] md:min-h-0">
        <Link to="/" className="block w-fit" aria-label="Nexora home">
          <Logo className="w-48 sm:w-56 lg:w-64" />
        </Link>

        <div>
          <h1 className="m-0 text-4xl sm:text-5xl lg:text-[52px] leading-[1.1] font-bold max-w-[470px]">
            Your next connection starts here.
          </h1>

          <p className="mt-[18px] mb-0 text-base lg:text-[17px] leading-normal text-white/75 max-w-[400px]">
            Join Nexora and bring your conversations to life. Connect
            instantly, share photos and videos, exchange ideas, and stay
            close to the people who matter.
          </p>
        </div>

        <div className="flex items-end gap-3">
          <span className="w-1.5 h-16 md:h-24 rounded-[3px] bg-[#0E8A94] shrink-0" />
          <span className="text-sm text-white/70 tracking-wider">
            YOUR CONNECTION. YOUR CONVERSATION.
          </span>
        </div>
      </section>

      {/* RIGHT PANEL */}
      <section className="flex items-center justify-center px-6 py-10 sm:px-10">
        <div className="w-full max-w-[380px] flex flex-col gap-[18px]">
          <div>
            <h2 className="m-0 text-[28px] sm:text-[34px] font-bold">
              Create account
            </h2>
            <p className="mt-1.5 mb-0 text-base text-[#4A5F66]">
              Get started with your Nexora account.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-[18px]">
            {/* FULL NAME */}
            <div>
              <label htmlFor="fullName" className={labelClass}>
                Full Name
              </label>
              <input
                id="fullName"
                type="text"
                name="fullName"
                placeholder="Enter your full name"
                value={form.fullName}
                onChange={handleChange}
                required
                autoComplete="name"
                className={inputClass}
              />
            </div>

            {/* EMAIL */}
            <div>
              <label htmlFor="email" className={labelClass}>
                Email Address
              </label>
              <input
                id="email"
                type="email"
                name="email"
                placeholder="Enter your email"
                value={form.email}
                onChange={handleChange}
                required
                autoComplete="email"
                className={inputClass}
              />
            </div>

            {/* PASSWORD */}
            <div>
              <label htmlFor="password" className={labelClass}>
                Password
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  name="password"
                  placeholder="Minimum 8 characters"
                  value={form.password}
                  onChange={handleChange}
                  required
                  autoComplete="new-password"
                  className={`${inputClass} pr-12`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-[#5B6F75] hover:text-[#0B6F77] transition"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>
            </div>

            {/* CONFIRM PASSWORD */}
            <div>
              <label htmlFor="confirmPassword" className={labelClass}>
                Confirm Password
              </label>
              <div className="relative">
                <input
                  id="confirmPassword"
                  type={showConfirmPassword ? "text" : "password"}
                  name="confirmPassword"
                  placeholder="Confirm your password"
                  value={form.confirmPassword}
                  onChange={handleChange}
                  required
                  autoComplete="new-password"
                  className={`${inputClass} pr-12`}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-[#5B6F75] hover:text-[#0B6F77] transition"
                  aria-label={
                    showConfirmPassword
                      ? "Hide confirm password"
                      : "Show confirm password"
                  }
                >
                  {showConfirmPassword ? (
                    <EyeOff size={20} />
                  ) : (
                    <Eye size={20} />
                  )}
                </button>
              </div>
            </div>

            {/* ERROR */}
            {error && (
              <p
                role="alert"
                className="m-0 text-red-700 text-sm bg-red-50 border border-red-200 rounded-xl px-4 py-3 break-words"
              >
                {error}
              </p>
            )}

            {/* SUBMIT */}
            <button
              type="submit"
              disabled={loading}
              className="w-full border-0 rounded-xl bg-[#0B6F77] hover:bg-[#095B62] disabled:opacity-60 disabled:cursor-not-allowed text-white font-semibold text-base py-3.5 transition"
              style={{ fontFamily: "inherit" }}
            >
              {loading ? "Creating Account..." : "Create Account"}
            </button>
          </form>

          <p className="m-0 text-center text-sm text-[#4A5F66]">
            Already have an account?{" "}
            <Link
              to="/"
              className="text-[#0B6F77] font-semibold hover:underline"
            >
              Sign In
            </Link>
          </p>
        </div>
      </section>
    </div>
  );
}

export default Signup;