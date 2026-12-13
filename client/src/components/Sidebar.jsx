import { useCallback, useEffect, useState } from "react";
import { MessageSquare, Search, Settings, UserRound, Users, X, MoreVertical, UserPlus, LogOut, ChevronRight } from "lucide-react";
import axios from "axios";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { useSocket } from "../context/SocketContext.jsx";
import ProfileModal from "./ProfileModal.jsx";
import nexoraLogo from "../assets/nexora-logo.png";

const API = import.meta.env.VITE_API_URL;
const AVATAR_COLORS = ["#0F766E", "#4F46E5", "#B45309", "#9333EA", "#BE185D", "#0369A1"];

const getAvatarColor = (name = "") =>
  AVATAR_COLORS[[...name].reduce((sum, char) => sum + char.charCodeAt(0), 0) % AVATAR_COLORS.length];

function NexoraMark({ className = "w-8 h-8" }) {
  return (
    <div className={`relative overflow-hidden rounded-lg select-none ${className}`}>
      <img src={nexoraLogo} alt="Nexora" draggable={false} className="absolute max-w-none mix-blend-lighten" style={{ width: "365%", height: "215%", left: "-31%", top: "-56%" }} />
    </div>
  );
}

function NexoraFullLogo({ className = "h-10" }) {
  return (
    <div className={`relative overflow-hidden select-none aspect-[4.1/1] ${className}`}>
      <img
        src={nexoraLogo}
        alt="Nexora Chat App"
        draggable={false}
        className="absolute max-w-none mix-blend-lighten"
        style={{ width: "120%", height: "205%", left: "-10%", top: "-52%" }}
      />
    </div>
  );
}

function formatMessageTime(date) {
  if (!date) return "";
  const messageDate = new Date(date);
  if (Number.isNaN(messageDate.getTime())) return "";
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  if (messageDate.toDateString() === today.toDateString())
    return messageDate.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  if (messageDate.toDateString() === yesterday.toDateString()) return "Yesterday";
  return messageDate.toLocaleDateString([], { day: "2-digit", month: "short" });
}

function getLastMessageText(message) {
  if (!message) return "Start a conversation";
  if (message.text?.trim()) return message.text;
  if (message.media) return "📷 Photo";
  return "New message";
}

function Sidebar({ selectedUser, setSelectedUser, mobileOpen }) {
  const { user, logout } = useAuth();
  const { onlineUsers, socket } = useSocket();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const [users, setUsers] = useState([]);
  const [requestCount, setRequestCount] = useState(0);
  const [search, setSearch] = useState("");
  const [onlineOnly, setOnlineOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [showProfile, setShowProfile] = useState(false);
  const [showMenu, setShowMenu] = useState(false);

  const sortUsers = (list) => [...list].sort((a, b) =>
    new Date(b.lastMessage?.createdAt || 0) - new Date(a.lastMessage?.createdAt || 0)
  );

  const fetchRequestCount = useCallback(async () => {
    try {
      const { data } = await axios.get(`${API}/connection/requests/received`, { withCredentials: true });
      setRequestCount((data.requests || []).length);
    } catch (error) {
      console.error("Unable to fetch requests:", error);
    }
  }, []);

  const fetchUsers = useCallback(async () => {
    try {
      const { data } = await axios.get(`${API}/message/users`, { withCredentials: true });
      setUsers(sortUsers(data.users || []));
    } catch (error) {
      console.error("Unable to fetch users:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchUsers();
    fetchRequestCount();
  }, [fetchUsers, fetchRequestCount]);

  useEffect(() => {
    const refreshUsers = () => fetchUsers();
    window.addEventListener("nexora:refresh-users", refreshUsers);
    return () => window.removeEventListener("nexora:refresh-users", refreshUsers);
  }, [fetchUsers]);

  useEffect(() => {
    if (!socket) return;

    const handleNewMessage = (message) => {
      const senderId = String(message.senderId?._id || message.senderId);
      const receiverId = String(message.receiverId?._id || message.receiverId);
      const currentUserId = String(user?._id);
      const partnerId = senderId === currentUserId ? receiverId : senderId;

      setUsers((previous) => sortUsers(previous.map((item) => {
        if (String(item._id) !== partnerId) return item;
        const isIncoming = receiverId === currentUserId;
        const isSelected = String(selectedUser?._id) === partnerId;
        return {
          ...item,
          lastMessage: {
            text: message.text,
            media: message.media,
            createdAt: message.createdAt || new Date().toISOString(),
            senderId: message.senderId,
          },
          unreadCount: isIncoming && !isSelected ? (item.unreadCount || 0) + 1 : 0,
        };
      })));
    };

    const handleRequestUpdate = () => fetchRequestCount();
    ["new message", "new connection request", "connection request accepted", "connection request rejected", "connection request cancelled"].forEach((event) => socket.on(event, event === "new message" ? handleNewMessage : handleRequestUpdate));

    return () => {
      ["new message", "new connection request", "connection request accepted", "connection request rejected", "connection request cancelled"].forEach((event) => socket.off(event, event === "new message" ? handleNewMessage : handleRequestUpdate));
    };
  }, [socket, selectedUser?._id, user?._id, fetchRequestCount]);

  const getInitials = (name = "") =>
    name.split(" ").filter(Boolean).slice(0, 2).map((word) => word[0].toUpperCase()).join("") || "U";

  const onlineCount = users.filter((item) => onlineUsers.includes(String(item._id))).length;

  const filteredUsers = users.filter((item) =>
    item.fullName?.toLowerCase().includes(search.trim().toLowerCase()) &&
    (!onlineOnly || onlineUsers.includes(String(item._id)))
  );

  const handleSelectUser = (item) => {
    setSelectedUser(item);
    setUsers((previous) => previous.map((entry) =>
      String(entry._id) === String(item._id) ? { ...entry, unreadCount: 0 } : entry
    ));
  };

  const goToConnections = (tab) => {
    setShowMenu(false);
    navigate("/connections", tab ? { state: { tab } } : undefined);
  };

  const openProfile = () => {
    setShowMenu(false);
    setShowProfile(true);
  };

  const handleLogout = async () => {
    setShowMenu(false);
    try {
      await logout();
      navigate("/", { replace: true });
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };

  const renderAvatar = (item, size = "w-11 h-11") => (
    <div className={`relative shrink-0 ${size}`}>
      {item.avatar?.url ? (
        <img src={item.avatar.url} alt={item.fullName} className={`${size} rounded-full object-cover`} />
      ) : (
        <div className={`${size} rounded-full flex items-center justify-center text-white text-sm font-semibold`} style={{ background: getAvatarColor(item.fullName) }}>
          {getInitials(item.fullName)}
        </div>
      )}
      <span className={`absolute right-0 bottom-0 w-3 h-3 rounded-full border-2 border-[#0B2A2C] ${onlineUsers.includes(String(item._id)) ? "bg-emerald-400" : "bg-slate-500"}`} />
    </div>
  );

  const isConnectionsActive = pathname === "/connections";

  return (
    <>
      <div className={`h-[100dvh] lg:h-full w-full lg:w-auto shrink-0 ${mobileOpen ? "flex" : "hidden lg:flex"}`}>
        <nav className="hidden lg:flex w-12 bg-[#082123] border-r border-white/[0.08] text-white flex-col items-center justify-between py-3.5 shrink-0">
          <div className="flex flex-col items-center gap-4">
            <button onClick={() => navigate("/chat")} aria-label="Nexora home"><NexoraMark /></button>
            <button onClick={() => navigate("/chat")} title="Chats" className={`w-9 h-9 rounded-lg flex items-center justify-center ${!isConnectionsActive ? "bg-white/15 text-white" : "text-[#8FA8AA] hover:bg-white/10"}`}><MessageSquare size={17} /></button>
            <button onClick={() => goToConnections()} title="Connections" className={`relative w-9 h-9 rounded-lg flex items-center justify-center ${isConnectionsActive ? "bg-white/15 text-white" : "text-[#8FA8AA] hover:bg-white/10"}`}>
              <Users size={17} />
              {requestCount > 0 && <span className="absolute -top-1 -right-1 min-w-4 h-4 px-1 rounded-full bg-amber-400 text-black text-[10px] font-bold flex items-center justify-center">{requestCount > 99 ? "99+" : requestCount}</span>}
            </button>
          </div>
          <button onClick={() => setShowProfile(true)} title="Profile" className="w-9 h-9 rounded-lg flex items-center justify-center text-[#8FA8AA] hover:text-white hover:bg-white/10"><UserRound size={17} /></button>
        </nav>

        <aside className="w-full lg:w-[272px] xl:w-[292px] min-w-0 h-full bg-[#0B2A2C] text-white flex flex-col">
          <div className="hidden lg:flex shrink-0 px-4 pt-8 pb-3 items-center justify-between gap-2.5">
            <div className="flex items-center gap-3 min-w-0">
              <button onClick={() => setShowProfile(true)} className="shrink-0" title="Edit profile">
                {user?.avatar?.url ? <img src={user.avatar.url} alt={user.fullName} className="w-10 h-10 rounded-full object-cover" /> : <div className="w-10 h-10 rounded-full bg-[#0F766E] flex items-center justify-center font-semibold text-xs">{getInitials(user?.fullName)}</div>}
              </button>
              <button onClick={() => setShowProfile(true)} className="min-w-0 text-left">
                <p className="text-sm font-semibold truncate">{user?.fullName}</p>
                <p className="text-xs text-[#8FA8AA] truncate mt-0.5">{user?.email}</p>
              </button>
            </div>
            <button onClick={() => setShowProfile(true)} title="Profile settings" className="p-1.5 rounded-lg text-[#9CB4B6] hover:text-white hover:bg-white/10"><Settings size={17} /></button>
          </div>

          <div className="lg:hidden relative shrink-0 px-5 pt-4 pb-3 flex items-center justify-between">
            <NexoraFullLogo className="h-9" />
            <button onClick={() => setShowMenu((value) => !value)} className="-mr-2 w-10 h-10 rounded-xl flex items-center justify-center text-[#C4D4D2] active:bg-white/10" aria-label="More options" aria-expanded={showMenu}><MoreVertical size={20} /></button>
            {showMenu && <>
              <button aria-label="Close menu" onClick={() => setShowMenu(false)} className="fixed inset-0 z-40 bg-black/50 cursor-default" />
              <div className="absolute right-4 top-[58px] z-50 w-60 rounded-2xl bg-white p-1.5 text-[#183536] shadow-2xl">
                <button onClick={() => goToConnections("add")} className="w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm active:bg-[#E8F4F1]"><UserPlus size={17} className="text-[#087E78]" />Add connection</button>
                <button onClick={() => goToConnections("requests")} className="w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm active:bg-[#E8F4F1]">
                  <Users size={17} className="text-[#087E78]" /><span className="text-left leading-tight">Connection requests</span>
                  {requestCount > 0 && <span className="ml-auto min-w-5 h-5 px-1.5 rounded-full bg-amber-400 text-black text-[11px] font-bold flex items-center justify-center">{requestCount > 99 ? "99+" : requestCount}</span>}
                </button>
                <div className="my-1 h-px bg-[#E2EBE8]" />
                <button onClick={openProfile} className="w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm active:bg-[#E8F4F1]"><UserRound size={17} className="text-[#087E78]" />Profile</button>
                <div className="my-1 h-px bg-[#E2EBE8]" />
                <button onClick={handleLogout} className="w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-red-600 active:bg-red-50"><LogOut size={17} />Sign out</button>
              </div>
            </>}
          </div>

          <div className="shrink-0 px-4 pb-3 space-y-3">
            <div className="flex items-center gap-2.5 h-11 px-3 rounded-xl bg-[#14373A] border border-white/[0.06] focus-within:border-[#5EEAD4]/50 transition">
              <Search size={16} className="shrink-0 text-[#8FA8AA]" />
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search connections" className="flex-1 min-w-0 bg-transparent text-sm text-white placeholder:text-[#8FA8AA] outline-none" />
              {search && <button onClick={() => setSearch("")} className="text-[#8FA8AA]" aria-label="Clear search"><X size={15} /></button>}
            </div>

            {requestCount > 0 && <button onClick={() => goToConnections("requests")} className="lg:hidden w-full h-11 px-3 rounded-xl bg-[#14373A] flex items-center gap-3 text-left active:bg-[#18423F]">
              <span className="min-w-5 h-5 px-1.5 rounded-full bg-amber-400 text-black text-[11px] font-bold flex items-center justify-center">{requestCount > 99 ? "99+" : requestCount}</span>
              <span className="flex-1 text-sm font-medium">New connection requests</span><ChevronRight size={18} className="text-[#8FA8AA]" />
            </button>}

            <div className="hidden lg:flex items-center justify-between">
              <label className="inline-flex items-center gap-2 cursor-pointer select-none text-xs text-[#9CB4B6]">
                <input type="checkbox" checked={onlineOnly} onChange={(e) => setOnlineOnly(e.target.checked)} className="h-3.5 w-3.5 rounded accent-[#0F766E]" />
                <span>Online only</span>
              </label>
              <span className="text-[11px] text-[#8FA8AA]">{onlineCount} online</span>
            </div>
            <p className="lg:hidden px-1 pt-1 text-[11px] font-medium uppercase tracking-wide text-[#8FA8AA]">Connected · {users.length} ({onlineCount} online)</p>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain pb-2 lg:pb-4">
            {loading ? <div className="flex justify-center py-10"><div className="w-6 h-6 border-2 border-[#34D399] border-t-transparent rounded-full animate-spin" /></div>
            : filteredUsers.length === 0 ? <div className="text-center py-10 px-4">
              <p className="text-xs font-medium text-[#9CB4B6]">{search || onlineOnly ? "No matching people found." : "No connections yet."}</p>
              {!search && !onlineOnly && <button onClick={() => goToConnections("add")} className="mt-3 text-xs font-medium text-[#5EEAD4]">Find connections <ChevronRight size={13} className="inline" /></button>}
            </div>
            : filteredUsers.map((item) => {
              const isOnline = onlineUsers.includes(String(item._id));
              const isSelected = String(selectedUser?._id) === String(item._id);
              const unreadCount = item.unreadCount || 0;
              const lastMessage = item.lastMessage;
              return (
                <button key={item._id} onClick={() => handleSelectUser(item)} className={`w-full flex items-center gap-3 px-4 py-3 lg:py-3.5 text-left transition ${isSelected ? "lg:bg-[#153B3E]" : ""} hover:bg-white/[0.04] active:bg-white/[0.06]`}>
                  {renderAvatar(item, "w-12 h-12")}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-white truncate">{item.fullName}</p>
                    <p className={`text-xs truncate mt-1 ${unreadCount ? "text-[#D7F5EB]" : "text-[#8FA8AA]"}`}>{getLastMessageText(lastMessage)}</p>
                  </div>
                  <div className="shrink-0 self-stretch py-0.5 flex flex-col items-end justify-between gap-1.5">
                    <span className="text-[10px] text-[#8FA8AA]">{formatMessageTime(lastMessage?.createdAt)}</span>
                    {unreadCount > 0 ? <span className="min-w-5 h-5 px-1.5 rounded-full bg-amber-400 text-black text-[11px] font-bold flex items-center justify-center">{unreadCount > 99 ? "99+" : unreadCount}</span>
                    : !lastMessage ? <span className="text-[10px] text-[#8FA8AA]">{isOnline ? "Online" : "Offline"}</span>
                    : <span className="h-5" />}
                  </div>
                </button>
              );
            })}
          </div>

          <nav className="lg:hidden shrink-0 bg-[#082123] border-t border-white/10 grid grid-cols-3" style={{ paddingBottom: "env(safe-area-inset-bottom)" }}>
            <button onClick={() => { navigate("/chat"); setSelectedUser(null); }} className={`h-[64px] flex flex-col items-center justify-center gap-1 text-[10px] font-medium ${!isConnectionsActive ? "text-[#5EEAD4]" : "text-[#8FA8AA]"}`}><MessageSquare size={20} /><span>Chats</span></button>
            <button onClick={() => goToConnections()} className={`h-[64px] flex flex-col items-center justify-center gap-1 text-[10px] font-medium ${isConnectionsActive ? "text-[#5EEAD4]" : "text-[#8FA8AA]"}`}>
              <span className="relative"><Users size={20} />{requestCount > 0 && <span className="absolute -top-2 -right-3 min-w-4 h-4 px-1 rounded-full bg-amber-400 text-black text-[10px] font-bold flex items-center justify-center">{requestCount > 9 ? "9+" : requestCount}</span>}</span><span>Connections</span>
            </button>
            <button onClick={() => setShowProfile(true)} className="h-[64px] flex flex-col items-center justify-center gap-1 text-[10px] font-medium text-[#8FA8AA]"><UserRound size={20} /><span>Profile</span></button>
          </nav>
        </aside>
      </div>
      {showProfile && <ProfileModal onClose={() => setShowProfile(false)} />}
    </>
  );
}

export default Sidebar;