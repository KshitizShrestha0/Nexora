
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { MessageCircle, Eye, EyeOff } from "lucide-react";
import axios from "axios";

const API = import.meta.env.VITE_API_URL;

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
    <div className="min-h-[100dvh] w-full bg-[#EEF3F2] p-2 sm:p-3 md:p-4 flex items-center justify-center">

      <div className="w-full max-w-[1600px] min-h-[calc(100dvh-16px)] sm:min-h-[calc(100dvh-24px)] md:min-h-[calc(100dvh-32px)] grid grid-cols-1 md:grid-cols-2 overflow-hidden rounded-xl sm:rounded-2xl shadow-xl">

        {/* LEFT PANEL */}
        <div className="bg-[#10383B] text-white px-5 sm:px-8 md:px-8 lg:px-12 xl:px-16 py-6 sm:py-8 md:py-10 lg:py-12 flex flex-col justify-between min-h-[300px] sm:min-h-[340px] md:min-h-0">

          {/* LOGO */}
          <Link to="/" className="flex items-center gap-3 w-fit">
            <MessageCircle size={28} className="shrink-0" />
            <span className="font-bold text-xl tracking-tight">
              NEXORA
            </span>
          </Link>

          {/* MAIN CONTENT */}
          <div className="max-w-xl my-8 md:my-10">
            <h1 className="text-3xl sm:text-4xl md:text-4xl lg:text-5xl xl:text-[58px] font-bold leading-[1.12] tracking-tight">
              Your next connection starts here.
            </h1>

            <p className="text-gray-300 text-sm sm:text-base lg:text-lg leading-relaxed mt-4 sm:mt-5 max-w-lg">
              Join Nexora and bring your conversations to life.
              Connect instantly, share photos and videos, exchange
              ideas, and stay close to the people who matter.
            </p>
          </div>

          {/* FOOTER */}
          <div className="flex items-center gap-3">
            <div className="w-1 h-10 sm:h-12 bg-[#159B98] rounded-full shrink-0" />

            <div>
              <p className="text-white text-xs sm:text-sm font-semibold">
                NEXORA
              </p>
              <p className="text-gray-300 text-xs sm:text-sm">
                YOUR CONNECTION. YOUR CONVERSATION.
              </p>
            </div>
          </div>
        </div>

        {/* RIGHT PANEL */}
        <div className="bg-[#EEF3F2] flex items-center justify-center px-5 sm:px-8 md:px-8 lg:px-12 xl:px-16 py-8 sm:py-10 md:py-12">

          <div className="w-full max-w-[460px]">

            {/* HEADING */}
            <div className="mb-6 sm:mb-7">
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-[#173638]">
                Create account
              </h2>

              <p className="text-sm sm:text-base text-gray-500 mt-2">
                Get started with your Nexora account.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">

              {/* FULL NAME */}
              <div>
                <label className="block text-sm font-semibold text-[#263D3E] mb-2">
                  Full Name
                </label>

                <input
                  type="text"
                  name="fullName"
                  placeholder="Enter your full name"
                  value={form.fullName}
                  onChange={handleChange}
                  required
                  autoComplete="name"
                  className="w-full h-11 sm:h-12 bg-white border border-gray-200 rounded-lg px-3 sm:px-4 text-sm sm:text-base text-gray-800 placeholder:text-gray-400 outline-none focus:border-[#087E78] focus:ring-2 focus:ring-[#087E78]/10 transition"
                />
              </div>

              {/* EMAIL */}
              <div>
                <label className="block text-sm font-semibold text-[#263D3E] mb-2">
                  Email Address
                </label>

                <input
                  type="email"
                  name="email"
                  placeholder="Enter your email"
                  value={form.email}
                  onChange={handleChange}
                  required
                  autoComplete="email"
                  className="w-full h-11 sm:h-12 bg-white border border-gray-200 rounded-lg px-3 sm:px-4 text-sm sm:text-base text-gray-800 placeholder:text-gray-400 outline-none focus:border-[#087E78] focus:ring-2 focus:ring-[#087E78]/10 transition"
                />
              </div>

              {/* PASSWORD */}
              <div>
                <label className="block text-sm font-semibold text-[#263D3E] mb-2">
                  Password
                </label>

                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    name="password"
                    placeholder="Minimum 8 characters"
                    value={form.password}
                    onChange={handleChange}
                    required
                    autoComplete="new-password"
                    className="w-full h-11 sm:h-12 bg-white border border-gray-200 rounded-lg px-3 sm:px-4 pr-11 text-sm sm:text-base text-gray-800 placeholder:text-gray-400 outline-none focus:border-[#087E78] focus:ring-2 focus:ring-[#087E78]/10 transition"
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 sm:right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-[#087E78] transition"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? (
                      <EyeOff size={19} />
                    ) : (
                      <Eye size={19} />
                    )}
                  </button>
                </div>
              </div>

              {/* CONFIRM PASSWORD */}
              <div>
                <label className="block text-sm font-semibold text-[#263D3E] mb-2">
                  Confirm Password
                </label>

                <div className="relative">
                  <input
                    type={showConfirmPassword ? "text" : "password"}
                    name="confirmPassword"
                    placeholder="Confirm your password"
                    value={form.confirmPassword}
                    onChange={handleChange}
                    required
                    autoComplete="new-password"
                    className="w-full h-11 sm:h-12 bg-white border border-gray-200 rounded-lg px-3 sm:px-4 pr-11 text-sm sm:text-base text-gray-800 placeholder:text-gray-400 outline-none focus:border-[#087E78] focus:ring-2 focus:ring-[#087E78]/10 transition"
                  />

                  <button
                    type="button"
                    onClick={() =>
                      setShowConfirmPassword((prev) => !prev)
                    }
                    className="absolute right-3 sm:right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-[#087E78] transition"
                    aria-label={
                      showConfirmPassword
                        ? "Hide confirm password"
                        : "Show confirm password"
                    }
                  >
                    {showConfirmPassword ? (
                      <EyeOff size={19} />
                    ) : (
                      <Eye size={19} />
                    )}
                  </button>
                </div>
              </div>

              {/* ERROR */}
              {error && (
                <p className="text-red-600 text-sm bg-red-50 border border-red-200 rounded-lg p-3 break-words">
                  {error}
                </p>
              )}

              {/* SUBMIT BUTTON */}
              <button
                type="submit"
                disabled={loading}
                className="w-full h-11 sm:h-12 bg-[#087E78] hover:bg-[#066C67] disabled:opacity-60 disabled:cursor-not-allowed text-white font-semibold text-sm sm:text-base rounded-lg transition duration-200"
              >
                {loading ? "Creating Account..." : "Create Account"}
              </button>
            </form>

            {/* SIGN IN */}
            <p className="text-center text-sm sm:text-base text-gray-500 mt-6">
              Already have an account?{" "}
              <Link
                to="/"
                className="text-[#087E78] font-semibold hover:underline"
              >
                Sign In
              </Link>
            </p>

          </div>
        </div>
      </div>
    </div>
  );
}

export default Signup;
