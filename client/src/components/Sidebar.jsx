
import { useEffect, useState } from "react";
import {
  MessageCircle,
  Search,
  Settings,
  Users,
  UserPlus,
  X,
  ArrowUpRight,
} from "lucide-react";

import axios from "axios";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { useSocket } from "../context/SocketContext.jsx";
import ProfileModal from "./ProfileModal.jsx";

const API = import.meta.env.VITE_API_URL;

function Sidebar({ selectedUser, setSelectedUser, mobileOpen, setMobileOpen }) {
  const { user, logout } = useAuth();
  const { onlineUsers, socket } = useSocket();
  const navigate = useNavigate();

  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [showProfile, setShowProfile] = useState(false);

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const { data } = await axios.get(`${API}/message/users`, {
          withCredentials: true,
        });
        setUsers(data.users || []);
      } catch (error) {
        console.error("Unable to fetch users:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchUsers();
  }, []);

  // Real-time unread messages
  useEffect(() => {
    if (!socket) return;

    const handleNewMessage = (message) => {
      const senderId = String(message.senderId);

      if (String(message.receiverId) !== String(user?._id)) return;
      if (String(selectedUser?._id) === senderId) return;

      setUsers((previousUsers) =>
        previousUsers.map((item) =>
          String(item._id) === senderId
            ? {
                ...item,
                unreadCount: (item.unreadCount || 0) + 1,
              }
            : item
        )
      );
    };

    socket.on("new message", handleNewMessage);

    return () => {
      socket.off("new message", handleNewMessage);
    };
  }, [socket, selectedUser?._id, user?._id]);

  // Logout
  const handleLogout = async () => {
    try {
      await logout();
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };

  // Discover people
  const openConnections = () => {
    navigate("/connections");
    setMobileOpen(false);
  };

  // Search connections
  const filteredUsers = users.filter((item) =>
    item.fullName?.toLowerCase().includes(search.trim().toLowerCase())
  );

  // Initials
  const getInitials = (name) =>
    name
      ?.split(" ")
      .map((word) => word[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || "U";

  // Select conversation
  const handleSelectUser = (item) => {
    setSelectedUser(item);

    setUsers((previousUsers) =>
      previousUsers.map((userItem) =>
        String(userItem._id) === String(item._id)
          ? { ...userItem, unreadCount: 0 }
          : userItem
      )
    );

    setMobileOpen(false);
  };

  return (
    <>
      <aside
        className={`
          fixed inset-y-0 left-0 z-50
          w-[min(85vw,340px)]
          bg-[#10383B]
          border-r border-[#285052]
          text-white flex flex-col
          transition-transform duration-300 ease-in-out
          shadow-2xl lg:shadow-none
          lg:relative lg:inset-auto lg:z-auto
          lg:w-[280px] xl:w-[320px]
          lg:max-w-none lg:translate-x-0
          ${mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}
        `}
      >
        {/* HEADER */}
        <div className="h-[68px] sm:h-[76px] shrink-0 px-4 sm:px-5 flex items-center justify-between border-b border-white/10">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 sm:w-10 sm:h-10 shrink-0 rounded-xl bg-[#087E78] flex items-center justify-center">
              <MessageCircle size={21} />
            </div>

            <div className="min-w-0">
              <h1 className="font-bold text-lg tracking-tight">NEXORA</h1>
              <p className="text-xs text-teal-100/60">Stay connected</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="lg:hidden p-2 rounded-lg text-teal-100/60 hover:text-white hover:bg-white/10 transition"
            aria-label="Close sidebar"
          >
            <X size={21} />
          </button>
        </div>

        {/* FIND PEOPLE */}
        <div className="shrink-0 px-3 sm:px-4 pt-4 sm:pt-5 pb-3 sm:pb-4 space-y-4">
          <div>
            <h2 className="text-sm font-bold text-white">Find people</h2>
            <p className="text-xs text-teal-100/50 mt-1 leading-relaxed">
              Search your connections or meet someone new.
            </p>
          </div>

          {/* SEARCH */}
          <div>
            <label className="block text-xs font-semibold text-teal-100/70 mb-2">
              Your connections
            </label>

            <div className="flex items-center gap-2.5 h-10 sm:h-11 px-3 bg-[#174548] border border-white/10 rounded-xl focus-within:border-[#37B8AA] focus-within:ring-2 focus-within:ring-[#37B8AA]/10 transition">
              <Search size={18} className="shrink-0 text-teal-100/50" />

              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search connected people..."
                className="flex-1 min-w-0 h-full bg-transparent text-sm text-white placeholder:text-teal-100/40 outline-none"
              />

              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  className="shrink-0 text-teal-100/50 hover:text-white"
                  aria-label="Clear search"
                >
                  <X size={17} />
                </button>
              )}
            </div>

            <p className="text-[11px] text-teal-100/40 mt-1.5">
              Find people you have already connected with.
            </p>
          </div>

          {/* DISCOVER PEOPLE */}
          <button
            type="button"
            onClick={openConnections}
            className="w-full flex items-center gap-3 p-3 rounded-xl bg-[#087E78]/20 border border-[#36B8AB]/30 hover:bg-[#087E78]/40 hover:border-[#36B8AB]/60 transition text-left group"
          >
            <div className="w-9 h-9 sm:w-10 sm:h-10 shrink-0 rounded-xl bg-[#087E78] flex items-center justify-center">
              <UserPlus size={19} />
            </div>

            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-white">
                Discover people
              </p>
              <p className="text-[11px] text-teal-100/60 mt-1">
                Find new people and connect.
              </p>
            </div>

            <ArrowUpRight
              size={18}
              className="shrink-0 text-teal-100/50 group-hover:text-white"
            />
          </button>
        </div>

        {/* CONNECTIONS HEADING */}
        <div className="shrink-0 px-4 sm:px-5 py-3 border-t border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-2 min-w-0">
            <Users size={16} className="shrink-0 text-[#65D4C5]" />
            <span className="text-xs font-semibold text-teal-100/60 uppercase tracking-wider truncate">
              My Connections
            </span>
          </div>

          <span className="text-xs text-teal-100/50">
            {filteredUsers.length}
          </span>
        </div>

        {/* USER LIST */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-2 sm:px-3 pb-2">
          {loading ? (
            <div className="flex justify-center py-10">
              <div className="w-7 h-7 border-2 border-[#65D4C5] border-t-transparent rounded-full animate-spin" />
            </div>
          ) : filteredUsers.length === 0 ? (
            <div className="text-center py-10 sm:py-12 px-3">
              <div className="w-12 h-12 mx-auto rounded-full bg-white/5 flex items-center justify-center mb-3">
                <Users size={21} className="text-teal-100/40" />
              </div>

              <p className="text-sm font-medium text-teal-100/70">
                {search ? "No matching people found." : "No connections yet."}
              </p>

              <p className="text-xs text-teal-100/40 mt-2 leading-relaxed">
                {search
                  ? "Try another name."
                  : "Discover new people to start chatting."}
              </p>

              {!search && (
                <button
                  type="button"
                  onClick={openConnections}
                  className="mt-4 text-xs font-semibold text-[#65D4C5] hover:text-white"
                >
                  Discover people →
                </button>
              )}
            </div>
          ) : (
            filteredUsers.map((item) => {
              const isOnline = onlineUsers.includes(String(item._id));
              const isSelected =
                String(selectedUser?._id) === String(item._id);
              const unreadCount = item.unreadCount || 0;

              return (
                <button
                  type="button"
                  key={item._id}
                  onClick={() => handleSelectUser(item)}
                  className={`
                    w-full flex items-center gap-2.5 sm:gap-3
                    p-2.5 sm:p-3 mb-1 rounded-xl text-left transition
                    ${
                      isSelected
                        ? "bg-[#087E78] shadow-sm"
                        : "hover:bg-white/10 active:bg-white/15"
                    }
                  `}
                >
                  <div className="relative shrink-0">
                    {item.avatar?.url ? (
                      <img
                        src={item.avatar.url}
                        alt={item.fullName}
                        loading="lazy"
                        className="w-10 h-10 sm:w-12 sm:h-12 rounded-full object-cover border border-white/10"
                      />
                    ) : (
                      <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-[#247D78] text-white flex items-center justify-center font-bold text-sm">
                        {getInitials(item.fullName)}
                      </div>
                    )}

                    {isOnline && (
                      <span className="absolute bottom-0 right-0 w-3 h-3 sm:w-3.5 sm:h-3.5 bg-[#43D69A] border-2 border-[#10383B] rounded-full" />
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <h3 className="text-sm font-semibold text-white truncate">
                      {item.fullName}
                    </h3>

                    <p
                      className={`text-xs mt-1 truncate ${
                        isSelected
                          ? "text-teal-50/80"
                          : "text-teal-100/50"
                      }`}
                    >
                      {isOnline ? "Online" : "Offline"}
                    </p>
                  </div>

                  {unreadCount > 0 && (
                    <span className="shrink-0 min-w-6 h-6 px-2 rounded-full bg-[#43D69A] text-[#10383B] text-xs font-bold flex items-center justify-center">
                      {unreadCount > 99 ? "99+" : unreadCount}
                    </span>
                  )}
                </button>
              );
            })
          )}
        </div>

        {/* BOTTOM PROFILE */}
        <div className="shrink-0 px-3 sm:px-4 pt-3 pb-[max(12px,env(safe-area-inset-bottom))] border-t border-white/10 bg-[#0D3033]">
          <div className="flex items-center gap-2.5 sm:gap-3">
            {/* PROFILE PICTURE */}
            <button
              type="button"
              onClick={() => setShowProfile(true)}
              className="shrink-0"
              title="Edit profile"
            >
              {user?.avatar?.url ? (
                <img
                  src={user.avatar.url}
                  alt={user.fullName}
                  className="w-10 h-10 sm:w-11 sm:h-11 rounded-full object-cover border border-white/10"
                />
              ) : (
                <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-[#087E78] flex items-center justify-center font-bold text-sm">
                  {getInitials(user?.fullName)}
                </div>
              )}
            </button>

            {/* NAME AND EMAIL */}
            <button
              type="button"
              onClick={() => setShowProfile(true)}
              className="flex-1 min-w-0 text-left"
            >
              <h3 className="text-sm font-semibold text-white truncate">
                {user?.fullName}
              </h3>
              <p className="text-xs text-teal-100/50 truncate">
                {user?.email}
              </p>
            </button>

            {/* SETTINGS */}
            <button
              type="button"
              onClick={() => setShowProfile(true)}
              className="shrink-0 p-2 sm:p-2.5 rounded-lg text-teal-100/60 hover:text-white hover:bg-white/10 transition"
              title="Profile settings"
              aria-label="Profile settings"
            >
              <Settings size={19} />
            </button>
          </div>
        </div>
      </aside>

      {/* PROFILE MODAL */}
      {showProfile && (
        <ProfileModal onClose={() => setShowProfile(false)} />
      )}
    </>
  );
}

export default Sidebar;
