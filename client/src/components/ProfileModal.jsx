
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import axios from "axios";
import {
  ArrowLeft, Camera, Loader2, LogOut, CheckCircle2, UserRound, Mail,
  CalendarDays, Lock, MessageSquare, Users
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
  const [stats, setStats] = useState({ connections: 0, requests: 0, sent: 0 });

  useEffect(() => {
    return () => {
      if (preview.startsWith("blob:")) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  useEffect(() => {
    let cancelled = false;

    const loadStats = async () => {
      const opts = { withCredentials: true };
      const [users, received, sent] = await Promise.allSettled([
        axios.get(`${API}/message/users`, opts),
        axios.get(`${API}/connection/requests/received`, opts),
        axios.get(`${API}/connection/requests/sent`, opts),
      ]);

      if (cancelled) return;

      setStats({
        connections: users.status === "fulfilled" ? (users.value.data.users || []).length : 0,
        requests: received.status === "fulfilled" ? (received.value.data.requests || []).length : 0,
        sent: sent.status === "fulfilled" ? (sent.value.data.requests || []).length : 0,
      });
    };

    loadStats();
    return () => {
      cancelled = true;
    };
  }, []);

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

  const goTo = (path) => {
    onClose();
    navigate(path);
  };

  const initials = fullName.trim().split(/\s+/).filter(Boolean).slice(0, 2).map((word) => word[0].toUpperCase()).join("") || "U";
  const memberSince = user?.createdAt
    ? new Date(user.createdAt).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })
    : "N/A";

  const inputClass =
    "mt-3 h-12 lg:mt-2.5 lg:h-14 w-full rounded-xl border border-[#DCE5E3] bg-white px-4 lg:px-5 text-base text-[#183536] outline-none transition placeholder:text-[#A0AEAB] focus:border-[#0A635E] focus:ring-4 focus:ring-[#0A635E]/10";

  return createPortal(
    <div className="fixed inset-0 z-[100] bg-[#EDF3F2] lg:bg-[#10383B]/40 lg:backdrop-blur-md lg:overflow-y-auto lg:flex lg:items-center lg:justify-center lg:px-6 lg:py-6 lg:pl-[320px] xl:pl-[350px]">
      <div className="flex h-full w-full flex-col overflow-hidden bg-[#EDF3F2] lg:my-auto lg:block lg:h-auto lg:max-w-[540px] lg:rounded-[30px] lg:border lg:border-white/80 lg:bg-[#F9FBFA] lg:shadow-[0_25px_80px_-20px_rgba(16,56,59,0.25)]">
        <div className="shrink-0 bg-white px-4 pb-3 pt-[max(0.75rem,env(safe-area-inset-top))] lg:border-b lg:border-[#E8EFED] lg:bg-transparent lg:px-9 lg:py-7">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              aria-label="Back to chats"
              className="-ml-2 inline-flex h-10 w-10 items-center justify-center gap-2 rounded-xl text-sm font-semibold text-[#183536] transition active:bg-[#F1F5F4] lg:ml-0 lg:h-auto lg:w-auto lg:text-[#71817D] lg:hover:text-[#087E78] lg:active:bg-transparent"
            >
              <ArrowLeft size={21} />
              <span className="hidden lg:inline">Back to chats</span>
            </button>
            <h1 className="text-lg font-bold text-[#183536] lg:hidden">Your profile</h1>
          </div>
          <div className="mt-7 hidden lg:block">
            <p className="text-xs font-bold uppercase tracking-[2px] text-[#087E78]">Account settings</p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#183536]">Your profile</h1>
            <p className="mt-2 text-sm text-[#899A96]">Manage your personal information.</p>
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-8 pt-8 lg:overflow-visible lg:px-9 lg:py-8">
          <div className="mb-10 flex flex-col items-center text-center lg:mb-9">
            <div className="relative h-28 w-28 lg:h-32 lg:w-32">
              <div className="h-full w-full overflow-hidden rounded-full bg-[#0F766E] text-3xl font-bold text-white lg:border-4 lg:border-white lg:bg-[#087E78] lg:shadow-lg lg:ring-4 lg:ring-[#E8F4F1]">
                {preview ? (
                  <img src={preview} alt="Profile" className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-4xl lg:text-3xl">{initials}</div>
                )}
              </div>
              <label
                aria-label="Change photo"
                className="absolute bottom-0 right-0 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border-[3px] border-[#EDF3F2] bg-[#0A6F72] text-white active:bg-[#085C5F] lg:hidden"
              >
                <Camera size={16} />
                <input type="file" accept="image/png,image/jpeg,image/webp" onChange={handleAvatarChange} className="hidden" />
              </label>
            </div>
            <h2 className="mt-7 text-xl font-bold text-[#183536] lg:mt-5">{fullName || "Your profile"}</h2>
            <p className="mt-3 text-xs text-[#6B7F7C] lg:hidden">JPG, PNG or WebP photo</p>
            <p className="mt-1.5 hidden text-sm text-[#899A96] lg:block">{user?.email}</p>
            <label className="mt-4 hidden cursor-pointer items-center gap-2 rounded-xl border border-[#D8E5E1] bg-white px-5 py-3 text-sm font-semibold text-[#176B69] shadow-sm transition hover:border-[#087E78] hover:bg-[#F0F8F6] lg:inline-flex">
              <Camera size={18} />
              Change photo
              <input type="file" accept="image/png,image/jpeg,image/webp" onChange={handleAvatarChange} className="hidden" />
            </label>
            <p className="mt-2.5 hidden text-xs text-[#9BAAA6] lg:block">JPG, PNG or WebP · Max 5 MB</p>
          </div>

          <div className="mb-9 grid grid-cols-3 divide-x divide-[#E2EBE8] rounded-2xl border border-[#E2EBE8] bg-white py-5 lg:mb-7 lg:py-5">
            {[
              { value: stats.connections, label: "Connections" },
              { value: stats.requests, label: "Requests" },
              { value: stats.sent, label: "Sent" },
            ].map((item) => (
              <div key={item.label} className="flex flex-col items-center">
                <span className="text-xl font-bold text-[#183536] lg:text-2xl lg:text-[#315352]">{item.value}</span>
                <span className="mt-0.5 text-xs text-[#6B7F7C] lg:mt-1.5 lg:font-bold lg:uppercase lg:tracking-wider lg:text-[#9BAAA6]">
                  {item.label}
                </span>
              </div>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="space-y-7 lg:space-y-6">
            <div>
              <label className="flex items-center gap-2 text-sm font-bold text-[#183536] lg:text-[#315352]">
                <UserRound size={18} className="hidden text-[#087E78] lg:block" />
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
              <label className="flex items-center gap-2 text-sm font-bold text-[#183536] lg:text-[#315352]">
                <Mail size={18} className="hidden text-[#087E78] lg:block" />
                <span>Email<span className="hidden lg:inline"> address</span></span>
              </label>
              <div className="relative">
                <input
                  value={user?.email || ""}
                  readOnly
                  tabIndex={-1}
                  aria-readonly="true"
                  title="Email cannot be changed"
                  className="mt-3 h-12 w-full cursor-not-allowed rounded-xl border border-[#DCE5E3] bg-[#F0F4F2] px-4 pr-12 text-base text-[#758782] outline-none lg:mt-2.5 lg:h-14 lg:px-5 lg:pr-12"
                />
                <Lock size={17} className="absolute right-4 top-[28px] text-[#91A09E] lg:top-[29px] lg:text-[#087E78]" />
              </div>
              <p className="mt-3 text-xs text-[#6B7F7C] lg:mt-2.5 lg:text-[#9BAAA6]">Your email address cannot be changed.</p>
            </div>

            <p className="pt-2 text-xs text-[#6B7F7C] lg:hidden">Member since {memberSince}</p>

            <div className="hidden items-center gap-4 rounded-2xl border border-[#E2EBE8] bg-white p-5 lg:flex">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#E8F4F1] text-[#087E78]">
                <CalendarDays size={22} />
              </div>
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#9BAAA6]">Member since</p>
                <p className="mt-1.5 text-base font-semibold text-[#315352]">{memberSince}</p>
              </div>
            </div>

            {error && (
              <p className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-600">{error}</p>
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
              className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#0A6F72] text-base font-bold text-white transition active:bg-[#085C5F] disabled:cursor-not-allowed disabled:opacity-60 lg:h-14 lg:bg-[#087E78] lg:shadow-lg lg:shadow-[#087E78]/15 lg:hover:-translate-y-0.5 lg:hover:bg-[#066C67]"
            >
              {loading ? (
                <>
                  <Loader2 size={19} className="animate-spin" />
                  Saving changes...
                </>
              ) : "Save changes"}
            </button>
          </form>

          <div className="my-8 hidden items-center gap-3 lg:flex">
            <div className="h-px flex-1 bg-[#E2EBE8]" />
            <span className="text-xs font-bold uppercase tracking-widest text-[#A0AEAA]">Account</span>
            <div className="h-px flex-1 bg-[#E2EBE8]" />
          </div>

          <button
            type="button"
            onClick={handleLogout}
            disabled={logoutLoading || loading}
            className="mt-10 flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-[#E2EBE8] bg-white text-base font-bold text-[#C0392B] transition active:bg-red-50 disabled:opacity-50 lg:mt-0 lg:h-14 lg:border-[#E5DCDC] lg:font-semibold lg:text-[#C45C5C] lg:hover:border-red-200 lg:hover:bg-red-50"
          >
            {logoutLoading ? <Loader2 size={19} className="animate-spin" /> : <LogOut size={19} />}
            {logoutLoading ? (
              "Logging out..."
            ) : (
              <>
                <span className="lg:hidden">Sign out</span>
                <span className="hidden lg:inline">Log out</span>
              </>
            )}
          </button>

          <p className="mt-7 hidden text-center text-xs font-medium text-[#A0AEAA] lg:block">
            Nexora · Connect Beyond Boundaries
          </p>
        </div>

        <nav
          className="grid shrink-0 grid-cols-3 border-t border-[#E2EBE8] bg-white lg:hidden"
          style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
        >
          <button
            onClick={() => goTo("/chat")}
            className="flex h-[64px] flex-col items-center justify-center gap-1 text-[10px] font-medium text-[#6B7F7C]"
          >
            <MessageSquare size={20} />
            <span>Chats</span>
          </button>
          <button
            onClick={() => goTo("/connections")}
            className="flex h-[64px] flex-col items-center justify-center gap-1 text-[10px] font-medium text-[#6B7F7C]"
          >
            <span className="relative">
              <Users size={20} />
              {stats.requests > 0 && (
                <span className="absolute -right-3 -top-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-amber-400 px-1 text-[10px] font-bold text-black">
                  {stats.requests > 9 ? "9+" : stats.requests}
                </span>
              )}
            </span>
            <span>Connections</span>
          </button>
          <button className="flex h-[64px] flex-col items-center justify-center gap-1 text-[10px] font-bold text-[#0A6F72]">
            <UserRound size={20} />
            <span>Profile</span>
          </button>
        </nav>
      </div>
    </div>,
    document.body
  );
}

export default ProfileModal;
