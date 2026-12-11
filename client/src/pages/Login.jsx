import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Eye, EyeOff } from "lucide-react";
import axios from "axios";
import { useAuth } from "../context/AuthContext.jsx";
import logo from "../assets/nexora-logo.png";

const API = import.meta.env.VITE_API_URL;

const FONT_FAMILY = "'Bricolage Grotesque', system-ui, sans-serif";
const FONT_IMPORT =
  "@import url('https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@400;600;700&display=swap');";

const inputClass =
  "w-full bg-white border border-[#D5E0E2] rounded-xl px-4 py-[13px] text-[15px] text-[#13262C] placeholder:text-[#5B6F75]/70 outline-none transition focus:border-[#0B6F77] focus:ring-2 focus:ring-[#0B6F77]/15";

const labelClass = "block text-sm font-semibold mb-1.5";

function Logo({ className = "" }) {
  return (
    <div className={`relative aspect-[16/5] overflow-hidden rounded-lg ${className}`}>
      <img
        src={logo}
        alt="Nexora Chat App"
        className="absolute max-w-none mix-blend-lighten select-none"
        style={{ width: "112%", height: "185%", left: "-6%", top: "-42%" }}
        draggable={false}
      />
    </div>
  );
}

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
      const { data } = await axios.post(`${API}/user/sign-in`, form, {
        withCredentials: true,
      });

      if (data.success) {
        if (data.user) {
          setUser(data.user);
        } else {
          const res = await axios.get(`${API}/user/me`, {
            withCredentials: true,
          });

          setUser(res.data.user);
        }

        navigate("/chat", { replace: true });
      }
    } catch (err) {
      setError(err.response?.data?.message || "Login failed. Try again.");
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
          <Logo className="w-52 sm:w-60 lg:w-72" />
        </Link>

        <div>
          <h1 className="m-0 text-4xl sm:text-5xl lg:text-[52px] leading-[1.1] font-bold max-w-[470px]">
            Every connection starts with a conversation.
          </h1>

          <p className="mt-[18px] mb-0 text-base lg:text-[17px] leading-normal text-white/75 max-w-[400px]">
            Send messages instantly, share your favorite moments, see who's
            online, and keep every conversation going — all in one place.
          </p>
        </div>

        <div className="flex items-end gap-3">
          <span className="w-1.5 h-16 md:h-24 rounded-[3px] bg-[#0E8A94] shrink-0" />
          <span className="text-sm text-white/70 tracking-wider">
            CONNECT BEYOND BOUNDARIES.
          </span>
        </div>
      </section>

      {/* RIGHT PANEL */}
      <section className="flex items-center justify-center px-6 py-10 sm:px-10">
        <div className="w-full max-w-[380px] flex flex-col gap-[18px]">
          <div>
            <h2 className="m-0 text-[28px] sm:text-[34px] font-bold">
              Welcome back
            </h2>
            <p className="mt-1.5 mb-0 text-base text-[#4A5F66]">
              Sign in to see your conversations.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-[18px]">
            {/* EMAIL */}
            <div>
              <label htmlFor="email" className={labelClass}>
                Email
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
                  placeholder="Enter your password"
                  value={form.password}
                  onChange={handleChange}
                  required
                  autoComplete="current-password"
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
              {loading ? "Signing in..." : "Sign in"}
            </button>
          </form>

          <p className="m-0 text-center text-sm text-[#4A5F66]">
            New here?{" "}
            <Link
              to="/signup"
              className="text-[#0B6F77] font-semibold hover:underline"
            >
              Create an account
            </Link>
          </p>
        </div>
      </section>
    </div>
  );
}

export default Login;