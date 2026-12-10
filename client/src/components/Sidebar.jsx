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
            : item,
        ),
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

  // Search existing connections
  const filteredUsers = users.filter((item) =>
    item.fullName?.toLowerCase().includes(search.trim().toLowerCase()),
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
          : userItem,
      ),
    );

    setMobileOpen(false);
  };

  return (
    <>
      <aside
        className={`
          fixed inset-y-0 left-0 z-40
          w-[320px] max-w-[85vw]
          bg-[#10383B]
          border-r border-[#285052]
          text-white flex flex-col
          transition-transform duration-300
          lg:relative lg:translate-x-0 lg:max-w-none
          ${mobileOpen ? "translate-x-0" : "-translate-x-full"}
        `}
      >
        {/* HEADER */}
        <div className="h-[76px] shrink-0 px-5 flex items-center justify-between border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#087E78] flex items-center justify-center">
              <MessageCircle size={22} />
            </div>

            <div>
              <h1 className="font-bold text-lg tracking-tight">NEXORA</h1>
              <p className="text-xs text-teal-100/60">Stay connected</p>
            </div>
          </div>

          <button
            onClick={() => setMobileOpen(false)}
            className="lg:hidden text-teal-100/60 hover:text-white"
          >
            <X size={22} />
          </button>
        </div>

        {/* FIND PEOPLE */}
        <div className="px-4 pt-5 pb-4 space-y-4">
          <div>
            <h2 className="text-sm font-bold text-white">Find people</h2>
            <p className="text-xs text-teal-100/50 mt-1">
              Search your connections or meet someone new.
            </p>
          </div>

          {/* SEARCH */}
        <div>
  <label className="block text-xs font-semibold text-teal-100/70 mb-2">
    Your connections
  </label>

  <div className="flex items-center gap-2.5 h-11 px-3.5 bg-[#174548] border border-white/10 rounded-xl focus-within:border-[#37B8AA] focus-within:ring-2 focus-within:ring-[#37B8AA]/10 transition">
    <Search
      size={18}
      className="shrink-0 text-teal-100/50"
    />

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
            onClick={openConnections}
            className="w-full flex items-center gap-3 p-3.5 rounded-xl bg-[#087E78]/20 border border-[#36B8AB]/30 hover:bg-[#087E78]/40 hover:border-[#36B8AB]/60 transition text-left group"
          >
            <div className="w-10 h-10 shrink-0 rounded-xl bg-[#087E78] flex items-center justify-center">
              <UserPlus size={20} />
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
              className="text-teal-100/50 group-hover:text-white"
            />
          </button>
        </div>

        {/* CONNECTIONS HEADING */}
        <div className="px-5 py-3 border-t border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Users size={16} className="text-[#65D4C5]" />
            <span className="text-xs font-semibold text-teal-100/60 uppercase tracking-wider">
              My Connections
            </span>
          </div>

          <span className="text-xs text-teal-100/50">
            {filteredUsers.length}
          </span>
        </div>

        {/* USER LIST */}
        <div className="flex-1 overflow-y-auto px-3">
          {loading ? (
            <div className="flex justify-center py-10">
              <div className="w-7 h-7 border-2 border-[#65D4C5] border-t-transparent rounded-full animate-spin" />
            </div>
          ) : filteredUsers.length === 0 ? (
            <div className="text-center py-12 px-4">
              <div className="w-12 h-12 mx-auto rounded-full bg-white/5 flex items-center justify-center mb-3">
                <Users size={21} className="text-teal-100/40" />
              </div>

              <p className="text-sm font-medium text-teal-100/70">
                {search ? "No matching people found." : "No connections yet."}
              </p>

              <p className="text-xs text-teal-100/40 mt-2">
                {search
                  ? "Try another name."
                  : "Discover new people to start chatting."}
              </p>

              {!search && (
                <button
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
              const isSelected = String(selectedUser?._id) === String(item._id);
              const unreadCount = item.unreadCount || 0;

              return (
                <button
                  key={item._id}
                  onClick={() => handleSelectUser(item)}
                  className={`
                    w-full flex items-center gap-3 p-3 mb-1
                    rounded-xl text-left transition
                    ${
                      isSelected
                        ? "bg-[#087E78] shadow-sm"
                        : "hover:bg-white/10"
                    }
                  `}
                >
                  <div className="relative shrink-0">
                    {item.avatar?.url ? (
                      <img
                        src={item.avatar.url}
                        alt={item.fullName}
                        className="w-12 h-12 rounded-full object-cover border border-white/10"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-full bg-[#247D78] text-white flex items-center justify-center font-bold">
                        {getInitials(item.fullName)}
                      </div>
                    )}

                    {isOnline && (
                      <span className="absolute bottom-0 right-0 w-3.5 h-3.5 bg-[#43D69A] border-2 border-[#10383B] rounded-full" />
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <h3 className="text-sm font-semibold text-white truncate">
                      {item.fullName}
                    </h3>

                    <p
                      className={`text-xs mt-1 truncate ${
                        isSelected ? "text-teal-50/80" : "text-teal-100/50"
                      }`}
                    >
                      {isOnline ? "Online" : "Offline"}
                    </p>
                  </div>

                  {unreadCount > 0 && (
                    <span className="min-w-6 h-6 px-2 rounded-full bg-[#43D69A] text-[#10383B] text-xs font-bold flex items-center justify-center">
                      {unreadCount > 99 ? "99+" : unreadCount}
                    </span>
                  )}
                </button>
              );
            })
          )}
        </div>

        {/* BOTTOM PROFILE */}
        <div className="shrink-0 px-4 pt-3 pb-5 border-t border-white/10 bg-[#0D3033]">
          <div className="flex items-center gap-3">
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
                  className="w-11 h-11 rounded-full object-cover border border-white/10"
                />
              ) : (
                <div className="w-11 h-11 rounded-full bg-[#087E78] flex items-center justify-center font-bold">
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
              <p className="text-xs text-teal-100/50 truncate">{user?.email}</p>
            </button>

            {/* SETTINGS OPENS PROFILE EDIT */}
            <button
              type="button"
              onClick={() => setShowProfile(true)}
              className="p-2.5 rounded-lg text-teal-100/60 hover:text-white hover:bg-white/10 transition"
              title="Profile settings"
            >
              <Settings size={19} />
            </button>
          </div>

          {/* LOGOUT BELOW PROFILE */}
        </div>
      </aside>

      {/* PROFILE MODAL */}
      {showProfile && <ProfileModal onClose={() => setShowProfile(false)} />}
    </>
  );
}

export default Sidebar;
