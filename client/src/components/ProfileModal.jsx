
import { useEffect, useState } from "react";
import axios from "axios";
import {
  Camera,
  ArrowLeft,
  Loader2,
  LogOut,
  UserRound,
  Mail,
  CalendarDays,
  ShieldCheck,
  CheckCircle2,
  X,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useNavigate } from "react-router-dom";

const API = import.meta.env.VITE_API_URL;

function ProfileModal({ onClose }) {
  const { user, setUser, logout } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState(user?.fullName || "");
  const [email] = useState(user?.email || "");
  const [avatar, setAvatar] = useState(null);
  const [preview, setPreview] = useState(user?.avatar?.url || "");
  const [loading, setLoading] = useState(false);
  const [logoutLoading, setLogoutLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    return () => {
      if (preview?.startsWith("blob:")) {
        URL.revokeObjectURL(preview);
      }
    };
  }, [preview]);

  const handleAvatarChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("Please select an image file.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Image must be smaller than 5 MB.");
      return;
    }

    setError("");
    setSuccess("");
    setAvatar(file);
    setPreview(URL.createObjectURL(file));
  };

  const handleLogout = async () => {
    try {
      setLogoutLoading(true);
      await logout();
      onClose();
      navigate("/");
    } catch (err) {
      setError("Failed to logout. Please try again.");
      setLogoutLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!fullName.trim()) {
      setError("Full name is required.");
      return;
    }

    try {
      setLoading(true);

      const formData = new FormData();
      formData.append("fullName", fullName.trim());

      if (avatar) {
        formData.append("avatar", avatar);
      }

      const { data } = await axios.put(
        `${API}/user/update-profile`,
        formData,
        { withCredentials: true }
      );

      setUser(data.user);
      setSuccess("Profile updated successfully.");
      setAvatar(null);

      setTimeout(() => onClose(), 1200);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update profile.");
    } finally {
      setLoading(false);
    }
  };

  const initials =
    fullName
      .trim()
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((word) => word[0]?.toUpperCase())
      .join("") || "U";

  const memberSince = user?.createdAt
    ? new Date(user.createdAt).toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
      })
    : "N/A";

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-[#10383B]/70 backdrop-blur-md p-4 sm:p-6">

      <div className="relative my-auto w-full max-w-[470px] overflow-hidden rounded-[28px] border border-[#D8E9E5] bg-[#F7FAF9] shadow-2xl">

        {/* Top Header */}
        <div className="relative overflow-hidden bg-[#10383B] px-6 pb-12 pt-6 sm:px-8">
          <div className="absolute -right-12 -top-16 h-48 w-48 rounded-full bg-[#087E78]/30 blur-2xl" />
          <div className="absolute -bottom-20 -left-12 h-40 w-40 rounded-full bg-[#65D4C5]/10 blur-2xl" />

          <div className="relative flex items-center justify-between">
            <button
              type="button"
              onClick={onClose}
              className="flex items-center gap-2 rounded-xl border border-white/15 bg-white/10 px-3 py-2 text-sm font-medium text-white/90 transition hover:bg-white/20"
            >
              <ArrowLeft size={16} />
              Back to chats
            </button>

            <button
              type="button"
              onClick={onClose}
              className="rounded-xl p-2 text-white/70 transition hover:bg-white/10 hover:text-white"
            >
              <X size={19} />
            </button>
          </div>

          <div className="relative mt-7">
            <p className="text-xs font-semibold uppercase tracking-[2px] text-[#65D4C5]">
              Account settings
            </p>
            <h1 className="mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl">
              Your Profile
            </h1>
            <p className="mt-2 text-sm text-teal-100/65">
              Manage your personal information.
            </p>
          </div>
        </div>

        {/* Profile Content */}
        <div className="relative px-6 pb-7 sm:px-8">

          {/* Avatar */}
          <div className="-mt-9 mb-7 flex items-end justify-between">
            <div className="relative flex h-[86px] w-[86px] items-center justify-center overflow-hidden rounded-[25px] border-[5px] border-[#F7FAF9] bg-[#087E78] text-2xl font-bold text-white shadow-lg">
              {preview ? (
                <img
                  src={preview}
                  alt="Profile"
                  className="h-full w-full object-cover"
                />
              ) : (
                initials
              )}
            </div>

            <label className="mb-1 inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#CFE3DE] bg-white px-3.5 py-2.5 text-xs font-semibold text-[#176B69] shadow-sm transition hover:border-[#087E78] hover:bg-[#EAF5F2]">
              <Camera size={16} />
              Change photo
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleAvatarChange}
                className="hidden"
              />
            </label>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">

            {/* Full Name */}
            <div>
              <label className="mb-2 flex items-center gap-2 text-xs font-bold text-[#315352]">
                <UserRound size={15} className="text-[#087E78]" />
                Full name
              </label>

              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Enter your full name"
                required
                className="h-12 w-full rounded-xl border border-[#DCE8E5] bg-white px-4 text-sm font-medium text-[#183536] outline-none transition placeholder:font-normal placeholder:text-[#A4B4B0] focus:border-[#087E78] focus:ring-4 focus:ring-[#087E78]/10"
              />
            </div>

            {/* Email */}
            <div>
              <label className="mb-2 flex items-center gap-2 text-xs font-bold text-[#315352]">
                <Mail size={15} className="text-[#087E78]" />
                Email address
              </label>

              <div className="flex h-12 items-center gap-3 rounded-xl border border-[#DCE8E5] bg-[#EDF3F1] px-4">
                <input
                  type="email"
                  value={email}
                  readOnly
                  className="min-w-0 flex-1 bg-transparent text-sm text-[#718582] outline-none"
                />
                <ShieldCheck size={17} className="shrink-0 text-[#087E78]" />
              </div>

              <p className="mt-2 text-[11px] text-[#91A5A0]">
                Your email address is protected and cannot be changed here.
              </p>
            </div>

            {/* Member Since */}
            <div className="flex items-center gap-3 rounded-xl border border-[#DCE8E5] bg-white p-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E5F2EF] text-[#087E78]">
                <CalendarDays size={19} />
              </div>

              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[#91A5A0]">
                  Member since
                </p>
                <p className="mt-1 text-sm font-semibold text-[#315352]">
                  {memberSince}
                </p>
              </div>
            </div>

            {/* Messages */}
            {error && (
              <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-600">
                {error}
              </div>
            )}

            {success && (
              <div className="flex items-center gap-2 rounded-xl border border-green-200 bg-green-50 p-3 text-xs font-medium text-green-700">
                <CheckCircle2 size={16} />
                {success}
              </div>
            )}

            {/* Save Button */}
            <button
              type="submit"
              disabled={loading || logoutLoading}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#087E78] text-sm font-bold text-white shadow-lg shadow-[#087E78]/15 transition hover:-translate-y-0.5 hover:bg-[#066C67] hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 size={17} className="animate-spin" />
                  Saving changes...
                </>
              ) : (
                "Save changes"
              )}
            </button>
          </form>

          {/* Logout */}
          <div className="my-6 flex items-center gap-3">
            <div className="h-px flex-1 bg-[#DCE8E5]" />
            <span className="text-[10px] font-semibold uppercase tracking-widest text-[#9AAEAA]">
              Account
            </span>
            <div className="h-px flex-1 bg-[#DCE8E5]" />
          </div>

          <button
            type="button"
            onClick={handleLogout}
            disabled={logoutLoading || loading}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-red-200 bg-white text-sm font-bold text-red-500 transition hover:border-red-300 hover:bg-red-50 disabled:opacity-50"
          >
            {logoutLoading ? (
              <Loader2 size={17} className="animate-spin" />
            ) : (
              <LogOut size={17} />
            )}
            {logoutLoading ? "Logging out..." : "Log out"}
          </button>

          <p className="mt-6 text-center text-[10px] text-[#A0B2AE]">
            Nexora · Connect Beyond Boundaries
          </p>
        </div>
      </div>
    </div>
  );
}

export default ProfileModal;
