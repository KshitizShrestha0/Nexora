
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import axios from "axios";
import {
  ArrowLeft, Camera, Loader2, LogOut,
  CheckCircle2, UserRound, Mail, CalendarDays, ShieldCheck,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useNavigate } from "react-router-dom";

const API = import.meta.env.VITE_API_URL;

function ProfileModal({ onClose }) {
  const { user, setUser, logout } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState(user?.fullName || "");
  const [avatar, setAvatar] = useState(null);
  const [preview, setPreview] = useState(user?.avatar?.url || "");
  const [loading, setLoading] = useState(false);
  const [logoutLoading, setLogoutLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    return () => {
      if (preview.startsWith("blob:")) URL.revokeObjectURL(preview);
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
    } catch {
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
      if (avatar) formData.append("avatar", avatar);

      const { data } = await axios.put(
        `${API}/user/update-profile`,
        formData,
        { withCredentials: true }
      );

      setUser(data.user);
      setSuccess("Profile updated successfully.");
      setAvatar(null);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update profile.");
    } finally {
      setLoading(false);
    }
  };

  const initials = fullName.trim().split(/\s+/).filter(Boolean)
    .slice(0, 2).map((word) => word[0].toUpperCase()).join("") || "U";

  const memberSince = user?.createdAt
    ? new Date(user.createdAt).toLocaleDateString("en-US", {
        year: "numeric", month: "long", day: "numeric",
      })
    : "N/A";

  const inputClass =
    "mt-2.5 h-14 w-full rounded-xl border border-[#DCE5E3] bg-white px-5 text-base text-[#183536] outline-none transition placeholder:text-[#A0AEAB] focus:border-[#0A635E] focus:ring-4 focus:ring-[#0A635E]/10";

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-[#10383B]/40 px-4 py-6 backdrop-blur-md sm:px-6 lg:pl-[320px] xl:pl-[350px]">

      <div className="my-auto w-full max-w-[540px] overflow-hidden rounded-[30px] border border-white/80 bg-[#F9FBFA] shadow-[0_25px_80px_-20px_rgba(16,56,59,0.25)]">

        {/* Header */}
        <div className="border-b border-[#E8EFED] px-7 py-7 sm:px-9">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#71817D] transition hover:text-[#087E78]"
          >
            <ArrowLeft size={19} />
            Back to chats
          </button>

          <div className="mt-7">
            <p className="text-xs font-bold uppercase tracking-[2px] text-[#087E78]">
              Account settings
            </p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#183536]">
              Your profile
            </h1>
            <p className="mt-2 text-sm text-[#899A96]">
              Manage your personal information.
            </p>
          </div>
        </div>

        <div className="px-7 py-8 sm:px-9">

          {/* Centered Profile Avatar */}
          <div className="mb-9 flex flex-col items-center text-center">
            <div className="relative h-32 w-32 overflow-hidden rounded-full border-4 border-white bg-[#087E78] text-3xl font-bold text-white shadow-lg ring-4 ring-[#E8F4F1]">
              {preview ? (
                <img
                  src={preview}
                  alt="Profile"
                  className="h-full w-full rounded-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center">
                  {initials}
                </div>
              )}
            </div>

            <h2 className="mt-5 text-xl font-bold text-[#183536]">
              {fullName || "Your profile"}
            </h2>

            <p className="mt-1.5 text-sm text-[#899A96]">
              {user?.email}
            </p>

            <label className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#D8E5E1] bg-white px-5 py-3 text-sm font-semibold text-[#176B69] shadow-sm transition hover:border-[#087E78] hover:bg-[#F0F8F6]">
              <Camera size={18} />
              Change photo
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleAvatarChange}
                className="hidden"
              />
            </label>

            <p className="mt-2.5 text-xs text-[#9BAAA6]">
              JPG, PNG or WebP · Max 5 MB
            </p>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-6">

            <div>
              <label className="flex items-center gap-2 text-sm font-bold text-[#315352]">
                <UserRound size={18} className="text-[#087E78]" />
                Full name
              </label>

              <input
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Enter your full name"
                required
                className={inputClass}
              />
            </div>

            <div>
              <label className="flex items-center gap-2 text-sm font-bold text-[#315352]">
                <Mail size={18} className="text-[#087E78]" />
                Email address
              </label>

              <div className="relative">
                <input
                  value={user?.email || ""}
                  readOnly
                  className={`${inputClass} cursor-default bg-[#F0F4F2] pr-12 text-[#758782]`}
                />

                <ShieldCheck
                  size={19}
                  className="absolute right-4 top-[29px] text-[#087E78]"
                />
              </div>

              <p className="mt-2.5 text-xs text-[#9BAAA6]">
                Your email address cannot be changed here.
              </p>
            </div>

            {/* Member Since */}
            <div className="flex items-center gap-4 rounded-2xl border border-[#E2EBE8] bg-white p-5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#E8F4F1] text-[#087E78]">
                <CalendarDays size={22} />
              </div>

              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#9BAAA6]">
                  Member since
                </p>
                <p className="mt-1.5 text-base font-semibold text-[#315352]">
                  {memberSince}
                </p>
              </div>
            </div>

            {error && (
              <p className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-600">
                {error}
              </p>
            )}

            {success && (
              <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-700">
                <CheckCircle2 size={19} />
                {success}
              </div>
            )}

            <button
              type="submit"
              disabled={loading || logoutLoading}
              className="flex h-14 w-full items-center justify-center gap-2 rounded-xl bg-[#087E78] text-base font-bold text-white shadow-lg shadow-[#087E78]/15 transition hover:-translate-y-0.5 hover:bg-[#066C67] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 size={19} className="animate-spin" />
                  Saving changes...
                </>
              ) : "Save changes"}
            </button>
          </form>

          {/* Logout */}
          <div className="my-8 flex items-center gap-3">
            <div className="h-px flex-1 bg-[#E2EBE8]" />
            <span className="text-xs font-bold uppercase tracking-widest text-[#A0AEAA]">
              Account
            </span>
            <div className="h-px flex-1 bg-[#E2EBE8]" />
          </div>

          <button
            type="button"
            onClick={handleLogout}
            disabled={logoutLoading || loading}
            className="flex h-14 w-full items-center justify-center gap-2 rounded-xl border border-[#E5DCDC] bg-white text-base font-semibold text-[#C45C5C] transition hover:border-red-200 hover:bg-red-50 disabled:opacity-50"
          >
            {logoutLoading ? (
              <Loader2 size={19} className="animate-spin" />
            ) : (
              <LogOut size={19} />
            )}
            {logoutLoading ? "Logging out..." : "Log out"}
          </button>

          <p className="mt-7 text-center text-xs font-medium text-[#A0AEAA]">
            Nexora · Connect Beyond Boundaries
          </p>
        </div>
      </div>
    </div>,
    document.body
  );
}

export default ProfileModal;
