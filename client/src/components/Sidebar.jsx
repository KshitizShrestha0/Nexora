import { useCallback, useEffect, useState } from "react";
import {
  MessageSquare,
  Search,
  Settings,
  UserRound,
  Users,
  X,
} from "lucide-react";
import axios from "axios";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { useSocket } from "../context/SocketContext.jsx";
import ProfileModal from "./ProfileModal.jsx";
import  nexoraLogo from "../assets/nexora-logo.png";

const API = import.meta.env.VITE_API_URL;

const AVATAR_COLORS = [
  "#0F766E",
  "#4F46E5",
  "#B45309",
  "#9333EA",
  "#BE185D",
  "#0369A1",
];

const getAvatarColor = (name = "") => {
  const sum = [...name].reduce((total, char) => total + char.charCodeAt(0), 0);
  return AVATAR_COLORS[sum % AVATAR_COLORS.length];
};

function NexoraMark({ className = "w-8 h-8" }) {
  return (
    <div
      className={`relative overflow-hidden rounded-lg select-none ${className}`}
      title="Nexora"
    >
      <img
        src={nexoraLogo}
        alt="Nexora"
        draggable={false}
        className="absolute max-w-none mix-blend-lighten"
        style={{
          width: "365%",
          height: "215%",
          left: "-31%",
          top: "-56%",
        }}
      />
    </div>
  );
}

function Sidebar({ selectedUser, setSelectedUser, mobileOpen, setMobileOpen }) {
  const { user } = useAuth();
  const { onlineUsers, socket } = useSocket();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const [users, setUsers] = useState([]);
  const [requestCount, setRequestCount] = useState(0);
  const [search, setSearch] = useState("");
  const [onlineOnly, setOnlineOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [showProfile, setShowProfile] = useState(false);

  const fetchRequestCount = useCallback(async () => {
    try {
      const { data } = await axios.get(`${API}/connection/requests/received`, {
        withCredentials: true,
      });
      setRequestCount((data.requests || []).length);
    } catch (error) {
      console.error("Unable to fetch connection requests:", error);
    }
  }, []);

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
    fetchRequestCount();
  }, [fetchRequestCount]);

  useEffect(() => {
    if (!socket) return;

    const handleNewMessage = (message) => {
      const senderId = String(message.senderId?._id || message.senderId);
      const receiverId = String(message.receiverId?._id || message.receiverId);

      if (receiverId !== String(user?._id)) return;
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

    const handleRequestUpdate = () => {
      fetchRequestCount();
    };

    socket.on("new message", handleNewMessage);
    socket.on("new connection request", handleRequestUpdate);
    socket.on("connection request accepted", handleRequestUpdate);
    socket.on("connection request rejected", handleRequestUpdate);
    socket.on("connection request cancelled", handleRequestUpdate);

    return () => {
      socket.off("new message", handleNewMessage);
      socket.off("new connection request", handleRequestUpdate);
      socket.off("connection request accepted", handleRequestUpdate);
      socket.off("connection request rejected", handleRequestUpdate);
      socket.off("connection request cancelled", handleRequestUpdate);
    };
  }, [socket, selectedUser?._id, user?._id, fetchRequestCount]);

  const onlineCount = users.filter((item) =>
    onlineUsers.includes(String(item._id))
  ).length;

  const filteredUsers = users.filter((item) => {
    const matchesSearch = item.fullName
      ?.toLowerCase()
      .includes(search.trim().toLowerCase());
    const matchesOnline =
      !onlineOnly || onlineUsers.includes(String(item._id));
    return matchesSearch && matchesOnline;
  });

  const getInitials = (name) =>
    name
      ?.split(" ")
      .map((word) => word[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || "U";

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

  const handleOpenConnections = () => {
    navigate("/connections");
    setMobileOpen(false);
  };

  const isConnectionsActive = pathname === "/connections";

  return (
    <>
      <div
        className={`
          fixed inset-y-0 left-0 z-50
          h-[100dvh] lg:h-full
          flex shrink-0
          transition-transform duration-300 ease-in-out
          shadow-2xl lg:shadow-none
          lg:relative lg:inset-auto lg:z-auto
          lg:translate-x-0
          ${mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}
        `}
      >
        {/* LEFT ICON RAIL */}
        <nav
          aria-label="Primary navigation"
          className="w-12 bg-[#082123] border-r border-white/[0.08] text-white flex flex-col items-center justify-between py-3.5 shrink-0"
        >
          <div className="flex flex-col items-center gap-4">
            <button
              type="button"
              onClick={() => {
                navigate("/chat");
                setMobileOpen(false);
              }}
              aria-label="Nexora home"
              className="flex items-center justify-center rounded-lg focus:outline-none"
            >
              <NexoraMark className="w-8 h-8" />
            </button>

            <button
              type="button"
              onClick={() => {
                navigate("/chat");
                setMobileOpen(false);
              }}
              aria-label="Chats"
              title="Chats"
              className={`w-9 h-9 rounded-lg flex items-center justify-center transition ${
                !isConnectionsActive
                  ? "bg-white/15 text-white"
                  : "text-[#8FA8AA] hover:text-white hover:bg-white/10"
              }`}
            >
              <MessageSquare size={17} />
            </button>

            <button
              type="button"
              onClick={handleOpenConnections}
              aria-label="Connections and requests"
              title="Connections & requests"
              className={`relative w-9 h-9 rounded-lg flex items-center justify-center transition ${
                isConnectionsActive
                  ? "bg-white/15 text-white"
                  : "text-[#8FA8AA] hover:text-white hover:bg-white/10"
              }`}
            >
              <Users size={17} />
              {requestCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-4 h-4 px-1 rounded-full bg-[#F59E0B] text-[#111827] text-[10px] font-bold flex items-center justify-center">
                  {requestCount > 99 ? "99+" : requestCount}
                </span>
              )}
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowProfile(true)}
            aria-label="Profile"
            title="Profile"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-[#8FA8AA] hover:text-white hover:bg-white/10 transition"
          >
            <UserRound size={17} />
          </button>
        </nav>

        {/* CHAT SIDEBAR PANEL */}
        <aside className="w-[min(75vw,272px)] lg:w-[272px] xl:w-[292px] h-full bg-[#0B2A2C] text-white flex flex-col">
          {/* TOP PROFILE HEADER */}
          <div className="shrink-0 px-4 pt-4 pb-3 flex items-center justify-between gap-2.5">
            <div className="flex items-center gap-3 min-w-0">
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
                    className="w-10 h-10 rounded-full object-cover"
                  />
                ) : (
                  <div className="w-10 h-10 rounded-full bg-[#0F766E] flex items-center justify-center font-semibold text-xs text-white select-none">
                    {getInitials(user?.fullName)}
                  </div>
                )}
              </button>

              <button
                type="button"
                onClick={() => setShowProfile(true)}
                className="min-w-0 text-left"
              >
                <p className="m-0 text-sm font-semibold text-white truncate leading-tight">
                  {user?.fullName}
                </p>
                <p className="m-0 text-xs text-[#8FA8AA] truncate leading-tight mt-0.5">
                  {user?.email}
                </p>
              </button>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => setShowProfile(true)}
                className="p-1.5 rounded-lg text-[#9CB4B6] hover:text-white hover:bg-white/10 transition"
                title="Profile settings"
                aria-label="Profile settings"
              >
                <Settings size={17} />
              </button>

              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="lg:hidden p-1.5 rounded-lg text-[#9CB4B6] hover:text-white hover:bg-white/10 transition"
                aria-label="Close sidebar"
              >
                <X size={17} />
              </button>
            </div>
          </div>

          {/* SEARCH + ONLINE ONLY */}
          <div className="shrink-0 px-4 pb-3 space-y-2.5">
            <div className="flex items-center gap-2.5 h-9 px-3 rounded-lg bg-[#14373A] border border-white/[0.06] focus-within:border-white/20 transition">
              <Search size={15} className="shrink-0 text-[#8FA8AA]" />

              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search people"
                className="flex-1 min-w-0 bg-transparent text-xs text-white placeholder:text-[#8FA8AA] outline-none"
              />

              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  className="shrink-0 text-[#8FA8AA] hover:text-white"
                  aria-label="Clear search"
                >
                  <X size={14} />
                </button>
              )}
            </div>

            <label className="inline-flex items-center gap-2 cursor-pointer select-none text-xs text-[#9CB4B6] hover:text-white transition">
              <input
                type="checkbox"
                checked={onlineOnly}
                onChange={(e) => setOnlineOnly(e.target.checked)}
                className="h-3.5 w-3.5 rounded border-white/20 bg-[#14373A] accent-[#0F766E] cursor-pointer"
              />
              <span>Online only ({onlineCount} online)</span>
            </label>
          </div>

          {/* USER LIST */}
          <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain">
            {loading ? (
              <div className="flex justify-center py-10">
                <div className="w-6 h-6 border-2 border-[#34D399] border-t-transparent rounded-full animate-spin" />
              </div>
            ) : filteredUsers.length === 0 ? (
              <div className="text-center py-10 px-4">
                <p className="m-0 text-xs font-medium text-[#9CB4B6]">
                  {search || onlineOnly
                    ? "No matching people found."
                    : "No connections yet."}
                </p>
                {!search && !onlineOnly && (
                  <button
                    type="button"
                    onClick={handleOpenConnections}
                    className="mt-2.5 text-xs font-medium text-[#5EEAD4] hover:underline"
                  >
                    Find connections →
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
                      w-full flex items-center gap-3 px-4 py-2.5 text-left transition
                      ${isSelected ? "bg-[#153B3E]" : "hover:bg-white/[0.04]"}
                    `}
                  >
                    <div className="relative shrink-0 w-9 h-9">
                      {item.avatar?.url ? (
                        <img
                          src={item.avatar.url}
                          alt={item.fullName}
                          loading="lazy"
                          className="w-9 h-9 rounded-full object-cover"
                        />
                      ) : (
                        <div
                          className="w-9 h-9 rounded-full text-white flex items-center justify-center font-semibold text-xs select-none"
                          style={{ background: getAvatarColor(item.fullName) }}
                        >
                          {getInitials(item.fullName)}
                        </div>
                      )}

                      <span
                        className={`absolute -right-0.5 -bottom-0.5 w-2.5 h-2.5 rounded-full ring-2 ring-[#0B2A2C] ${
                          isOnline ? "bg-[#10B981]" : "bg-[#64748B]"
                        }`}
                      />
                    </div>

                    <div className="flex-1 min-w-0">
                      <p className="m-0 text-sm font-semibold text-white truncate leading-snug">
                        {item.fullName}
                      </p>
                      <p className="m-0 text-xs text-[#8FA8AA] truncate leading-snug">
                        {isOnline ? "Online" : "Offline"}
                      </p>
                    </div>

                    {unreadCount > 0 && (
                      <span className="shrink-0 min-w-5 h-5 px-1.5 rounded-full bg-[#0F766E] text-white text-[11px] font-semibold inline-flex items-center justify-center">
                        {unreadCount > 99 ? "99+" : unreadCount}
                      </span>
                    )}
                  </button>
                );
              })
            )}
          </div>
        </aside>
      </div>

      {showProfile && (
        <ProfileModal onClose={() => setShowProfile(false)} />
      )}
    </>
  );
}

export default Sidebar;