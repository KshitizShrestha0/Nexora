
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { MessageCircle, Eye, EyeOff } from "lucide-react";
import axios from "axios";
import { useAuth } from "../context/AuthContext.jsx";

const API = import.meta.env.VITE_API_URL;

function Login() {
  const navigate = useNavigate();
  const { setUser } = useAuth();

  const [form, setForm] = useState({
    email: "",
    password: "",
  });

  const [showPassword, setShowPassword] = useState(false);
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
    setLoading(true);

    try {
      const { data } = await axios.post(
        `${API}/user/sign-in`,
        form,
        { withCredentials: true }
      );

      if (data.success) {
        // Update global authentication state
        if (data.user) {
          setUser(data.user);
        } else {
          // Fetch logged-in user if sign-in response has no user
          await axios.get(`${API}/user/me`, {
            withCredentials: true,
          }).then((res) => {
            setUser(res.data.user);
          });
        }

        navigate("/chat", { replace: true });
      }
    } catch (err) {
      setError(
        err.response?.data?.message || "Login failed. Try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-[#EEF3F2] p-1">
      <div className="w-full min-h-[calc(100vh-8px)] grid grid-cols-1 md:grid-cols-2 overflow-hidden rounded-xl sm:rounded-2xl shadow-xl">

        {/* LEFT PANEL */}
        <div className="bg-[#10383B] text-white px-7 sm:px-10 lg:px-14 xl:px-16 py-8 sm:py-10 lg:py-12 flex flex-col justify-between min-h-[500px] md:min-h-0">

          <Link to="/" className="flex items-center gap-3 w-fit">
            <MessageCircle size={30} />
            <span className="font-bold text-xl tracking-tight">
              NEXORA
            </span>
          </Link>

          <div className="max-w-xl my-10 md:my-0">
            <h1 className="text-3xl sm:text-5xl lg:text-[58px] font-bold leading-[1.12] tracking-tight">
              Every connection starts with a conversation.
            </h1>

            <p className="text-gray-300 text-base sm:text-lg leading-relaxed mt-5 max-w-lg">
              Send messages instantly, share your favorite moments, see who's online, and keep every conversation going — all in one place.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="w-1 h-12 bg-[#159B98] rounded-full" />
            <p className="text-gray-300 text-sm">
              NEXORA
            </p>
            <p>CONNECT BEYOND BOUNDARIES.</p>
          </div>
        </div>

        {/* RIGHT PANEL */}
        <div className="bg-[#EEF3F2] flex items-center justify-center px-6 sm:px-10 lg:px-14 xl:px-16 py-10 sm:py-12">

          <div className="w-full max-w-[460px]">

            <div className="mb-7">
              <h2 className="text-3xl sm:text-4xl font-bold text-[#173638]">
                Welcome back
              </h2>
              <p className="text-base text-gray-500 mt-2">
                Sign in to see your conversations.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">

              {/* EMAIL */}
              <div>
                <label className="block text-sm font-semibold text-[#263D3E] mb-2">
                  Email
                </label>

                <input
                  type="email"
                  name="email"
                  placeholder="Enter your email"
                  value={form.email}
                  onChange={handleChange}
                  required
                  autoComplete="email"
                  className="w-full h-12 bg-white border border-gray-200 rounded-lg px-4 text-base text-gray-800 placeholder:text-gray-400 outline-none focus:border-[#087E78] focus:ring-2 focus:ring-[#087E78]/10 transition"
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
                    placeholder="Enter your password"
                    value={form.password}
                    onChange={handleChange}
                    required
                    autoComplete="current-password"
                    className="w-full h-12 bg-white border border-gray-200 rounded-lg px-4 pr-12 text-base text-gray-800 placeholder:text-gray-400 outline-none focus:border-[#087E78] focus:ring-2 focus:ring-[#087E78]/10 transition"
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-[#087E78]"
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

              {error && (
                <p className="text-red-600 text-sm bg-red-50 border border-red-200 rounded-lg p-3">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full h-12 bg-[#087E78] hover:bg-[#066C67] disabled:opacity-60 disabled:cursor-not-allowed text-white font-semibold text-base rounded-lg transition duration-200"
              >
                {loading ? "Signing in..." : "Sign in"}
              </button>
            </form>

            <p className="text-center text-base text-gray-500 mt-7">
              New here?{" "}
              <Link
                to="/signup"
                className="text-[#087E78] font-semibold hover:underline"
              >
                Create an account
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Login;
