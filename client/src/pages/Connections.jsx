import { useCallback, useEffect, useState } from "react";
import axios from "axios";
import {
  Users,
  MessageSquare,
  UserRound,
  Search,
  Check,
  Loader2,
  X,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useSocket } from "../context/SocketContext.jsx";
import nexoraLogo from "../assets/nexora-logo.png";

const API = import.meta.env.VITE_API_URL;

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
        style={{ width: "365%", height: "215%", left: "-31%", top: "-56%" }}
      />
    </div>
  );
}

function Connections() {
  const navigate = useNavigate();
  const { socket } = useSocket();

  const [activeTab, setActiveTab] = useState("requests");
  const [users, setUsers] = useState([]);
  const [requests, setRequests] = useState([]);
  const [connections, setConnections] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState("");
  const [notification, setNotification] = useState("");

  const fetchData = useCallback(async (showLoading = true) => {
    try {
      if (showLoading) setLoading(true);

      const [u, r, c] = await Promise.all([
        axios.get(`${API}/connection/users`, { withCredentials: true }),
        axios.get(`${API}/connection/requests/received`, {
          withCredentials: true,
        }),
        axios.get(`${API}/connection/connections`, { withCredentials: true }),
      ]);

      setUsers(u.data.users || []);
      setRequests(r.data.requests || []);
      setConnections(c.data.connections || []);
    } catch (error) {
      console.error("Fetch failed:", error.response?.data || error.message);
    } finally {
      if (showLoading) setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    if (!notification) return;
    const timer = setTimeout(() => setNotification(""), 5000);
    return () => clearTimeout(timer);
  }, [notification]);

  useEffect(() => {
    if (!socket) return;

    const events = {
      "new connection request": (data) => {
        setNotification(`${data.fullName} sent you a connection request.`);
        setActiveTab("requests");
        fetchData(false);
      },
      "connection request accepted": (data) => {
        setNotification(
          `${data.fullName || "Someone"} accepted your connection request.`,
        );
        fetchData(false);
      },
      "connection request rejected": () => {
        setNotification("Your connection request was rejected.");
        fetchData(false);
      },
      "connection request cancelled": () => {
        setNotification("A connection request was cancelled.");
        fetchData(false);
      },
    };

    Object.entries(events).forEach(([event, handler]) =>
      socket.on(event, handler),
    );
    return () =>
      Object.entries(events).forEach(([event, handler]) =>
        socket.off(event, handler),
      );
  }, [socket, fetchData]);

  const handleAction = async (id, action) => {
    try {
      setActionLoading(id);
      const url = `${API}/connection/${id}/${action}`;

      if (action === "send") {
        await axios.post(url, {}, { withCredentials: true });
      } else if (action === "accept") {
        await axios.put(url, {}, { withCredentials: true });
      } else {
        await axios.delete(url, { withCredentials: true });
      }

      await fetchData(false);
    } catch (error) {
      alert(error.response?.data?.message || "Something went wrong.");
    } finally {
      setActionLoading("");
    }
  };

  const sentUsers = users.filter((u) => u.requestStatus === "pending");

  const suggestedUsers = users.filter((u) => {
    if (u.requestStatus === "connected") return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      u.fullName?.toLowerCase().includes(q) ||
      u.email?.toLowerCase().includes(q)
    );
  });

  const getInitials = (name = "") =>
    name
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0].toUpperCase())
      .join("") || "U";

  const avatarColors = [
    "bg-[#4F46E5]",
    "bg-[#9333EA]",
    "bg-[#B45309]",
    "bg-[#0F766E]",
    "bg-[#0369A1]",
    "bg-[#BE185D]",
  ];

  const getAvatarBg = (id = "") => {
    let sum = 0;
    for (let i = 0; i < id.length; i += 1) sum += id.charCodeAt(i);
    return avatarColors[sum % avatarColors.length];
  };

  const renderAvatar = (user, sizeClass = "w-12 h-12 text-sm") => {
    const src = user.avatar?.url || user.avatar;

    if (src) {
      return (
        <img
          src={src}
          alt={user.fullName}
          className={`${sizeClass} rounded-full object-cover shrink-0 ring-2 ring-white shadow-sm`}
        />
      );
    }

    return (
      <div
        className={`${sizeClass} ${getAvatarBg(user._id || user.fullName)} rounded-full flex items-center justify-center text-white font-semibold shrink-0 select-none ring-2 ring-white shadow-sm`}
      >
        {getInitials(user.fullName)}
      </div>
    );
  };

  const tabMeta = {
    requests: {
      title: "Connections",
      subtitle: "People who want to connect with you.",
    },
    sent: { title: "Connections", subtitle: "Requests you have sent." },
    connections: {
      title: "Connections",
      subtitle: "People you are connected with.",
    },
  };

  const renderMainList = () => {
    if (loading) {
      return (
        <div className="flex items-center justify-center rounded-2xl border border-[#E2EBE8] bg-white  py-20 shadow-sm">
          <Loader2 className="animate-spin text-[#0A5C5B]" size={30} />
        </div>
      );
    }

    if (activeTab === "requests") {
      if (requests.length === 0) {
        return (
          <div className="rounded-2xl border border-dashed border-[#D6E4E0] bg-white px-6 py-16  text-center shadow-sm">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#E8F4F1] text-[#0A5C5B]">
              <Users size={25} />
            </div>
            <p className="mt-4 text-base font-semibold text-[#183536]">
              No pending requests
            </p>
            <p className="mt-1 text-sm text-[#899A96]">
              New connection requests will appear here.
            </p>
          </div>
        );
      }

      return (
        <div className="space-y-3">
          {requests.map((user) => {
            const busy = actionLoading === user._id;
            const isConnected = user.requestStatus === "connected";

            return (
              <div
                key={user._id}
                className="group flex items-center justify-between gap-4 rounded-2xl border border-[#E2EBE8] bg-white p-4 sm:px-5 sm:py-5 shadow-sm transition duration-200 hover:border-[#B9D8D0] hover:shadow-md"
              >
                <div className="flex min-w-0 items-center gap-4">
                  {renderAvatar(user)}
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-[#183536] sm:text-base">
                      {user.fullName}
                    </p>
                    <p className="mt-1 text-xs text-[#71817D]">
                      {isConnected
                        ? "Wants to connect · Connected"
                        : "Wants to connect"}
                    </p>
                    <p className="mt-1 truncate text-xs text-[#9BAAA6]">
                      {isConnected ? "Accepted a moment ago" : user.email}
                    </p>
                  </div>
                </div>

                {isConnected ? (
                  <div className="flex shrink-0 flex-col items-end gap-2 sm:flex-row sm:items-center">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E8F4F1] px-3 py-1.5 text-xs font-semibold text-[#0A5C5B]">
                      <Check size={14} /> Connected
                    </span>
                    <button
                      onClick={() => navigate("/chat")}
                      className="rounded-xl border border-[#D1E2DD] bg-white px-4 py-2 text-xs font-semibold text-[#176B69] transition hover:bg-[#E8F4F1]"
                    >
                      Say hello
                    </button>
                  </div>
                ) : (
                  <div className="flex shrink-0 items-center gap-2 ">
                    <button
                      onClick={() => handleAction(user._id, "accept")}
                      disabled={busy}
                      className="rounded-xl bg-[#0A5C5B] px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#084B4A] disabled:opacity-50"
                    >
                      {busy ? "..." : "Accept"}
                    </button>
                    <button
                      onClick={() => handleAction(user._id, "reject")}
                      disabled={busy}
                      className="rounded-xl border border-[#DCE5E3] bg-white px-4 py-2 text-xs font-semibold text-[#64736F] transition hover:border-red-200 hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                    >
                      Reject
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      );
    }

    if (activeTab === "sent") {
      if (sentUsers.length === 0) {
        return (
          <div className="rounded-2xl border border-dashed border-[#D6E4E0] bg-white px-6 py-16 text-center shadow-sm">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#E8F4F1] text-[#0A5C5B]">
              <MessageSquare size={25} />
            </div>
            <p className="mt-4 text-base font-semibold text-[#183536]">
              No sent requests
            </p>
            <p className="mt-1 text-sm text-[#899A96]">
              The requests you send will appear here.
            </p>
          </div>
        );
      }

      return (
        <div className="space-y-3">
          {sentUsers.map((user) => {
            const busy = actionLoading === user._id;
            return (
              <div
                key={user._id}
                className="flex items-center justify-between gap-4 rounded-2xl border border-[#E2EBE8] bg-white p-4 sm:px-5 sm:py-5 shadow-sm transition hover:border-[#B9D8D0] hover:shadow-md"
              >
                <div className="flex min-w-0 items-center gap-4">
                  {renderAvatar(user)}
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-[#183536] sm:text-base">
                      {user.fullName}
                    </p>
                    <p className="mt-1 truncate text-xs text-[#899A96]">
                      {user.email}
                    </p>
                    <span className="mt-2 inline-flex rounded-full bg-amber-50 px-2.5 py-1 text-[10px] font-semibold text-amber-700">
                      Request pending
                    </span>
                  </div>
                </div>
                <button
                  onClick={() => handleAction(user._id, "cancel")}
                  disabled={busy}
                  className="shrink-0 rounded-xl border border-[#DCE5E3] bg-white px-4 py-2 text-xs font-semibold text-[#64736F] transition hover:border-red-200 hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                >
                  {busy ? "..." : "Cancel"}
                </button>
              </div>
            );
          })}
        </div>
      );
    }

    if (connections.length === 0) {
      return (
        <div className="rounded-2xl border border-dashed border-[#D6E4E0] bg-white px-6 py-16 text-center shadow-sm">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#E8F4F1] text-[#0A5C5B]">
            <Users size={25} />
          </div>
          <p className="mt-4 text-base font-semibold text-[#183536]">
            No connections yet
          </p>
          <p className="mt-1 text-sm text-[#899A96]">
            Connect with people to start chatting.
          </p>
        </div>
      );
    }

    return (
      <div className="space-y-3">
        {connections.map((user) => (
          <div
            key={user._id}
            className="flex items-center justify-between gap-4 rounded-2xl border border-[#E2EBE8] bg-white p-4 sm:px-5 sm:py-5 shadow-sm transition hover:border-[#B9D8D0] hover:shadow-md"
          >
            <div className="flex min-w-0 items-center gap-4">
              {renderAvatar(user)}
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-[#183536] sm:text-base">
                  {user.fullName}
                </p>
                <p className="mt-1 truncate text-xs text-[#899A96]">
                  {user.email}
                </p>
                <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-[#E8F4F1] px-2.5 py-1 text-[10px] font-semibold text-[#0A5C5B]">
                  <Check size={11} /> Connected
                </span>
              </div>
            </div>
            <button
              onClick={() => navigate("/chat")}
              className="shrink-0 rounded-xl border border-[#D1E2DD] bg-white px-4 py-2 text-xs font-semibold text-[#176B69] transition hover:bg-[#E8F4F1]"
            >
              Message
            </button>
          </div>
        ))}
      </div>
    );
  };

  const tabButtonClass = (tab) =>
    `group flex min-h-[58px] flex-1 items-center justify-center gap-2.5 rounded-xl border px-3 py-3 text-sm font-semibold transition-all duration-200 sm:flex-none sm:min-w-[145px] ${
      activeTab === tab
        ? "border-[#0A5C5B] bg-[#0A5C5B] text-white shadow-md shadow-[#0A5C5B]/15"
        : "border-transparent bg-transparent text-[#71817D] hover:border-[#D7E8E2] hover:bg-[#F0F7F4] hover:text-[#176B69]"
    }`;

  const countClass = (tab) =>
    `flex h-6 min-w-6 items-center justify-center rounded-full px-1.5 text-[11px] font-bold transition ${
      activeTab === tab
        ? "bg-white/20 text-white"
        : "bg-[#E8F4F1] text-[#0A5C5B] group-hover:bg-[#D9EEE7]"
    }`;

  return (
    <div className="flex min-h-screen w-full bg-[#F3F7F6] text-[#183536]">
      <aside className="sticky top-0 flex h-screen w-16 shrink-0 flex-col items-center justify-between border-r border-white/10 bg-[#0B2A2C] py-5 text-white shadow-xl sm:w-[76px]">
        <div className="flex flex-col items-center gap-7">
          <button
            type="button"
            onClick={() => navigate("/chat")}
            aria-label="Nexora home"
            className="flex items-center justify-center rounded-xl transition hover:scale-105"
          >
            <NexoraMark className="h-9 w-9" />
          </button>
          <div className="h-px w-8 bg-white/10" />
          <button
            onClick={() => navigate("/chat")}
            aria-label="Chat"
            className="flex h-11 w-11 items-center justify-center rounded-2xl text-[#9CA3AF] transition hover:bg-white/10 hover:text-white"
          >
            <MessageSquare size={20} />
          </button>
          <button
            onClick={() => setActiveTab("requests")}
            aria-label="Connections"
            className="relative flex h-11 w-11 items-center justify-center rounded-2xl bg-[#176B69] text-white shadow-lg shadow-black/20 transition hover:bg-[#21827E]"
          >
            <Users size={20} />
            {requests.length > 0 && (
              <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-[#0B2A2C] bg-[#F59E0B] px-1 text-[10px] font-bold text-[#111827]">
                {requests.length}
              </span>
            )}
          </button>
        </div>
        <button
          onClick={() => navigate("/profile")}
          aria-label="Profile"
          className="flex h-11 w-11 items-center justify-center rounded-2xl text-[#9CA3AF] transition hover:bg-white/10 hover:text-white"
        >
          <UserRound size={20} />
        </button>
      </aside>

      <main className="min-w-0 flex-1 px-4 py-6 sm:px-7 sm:py-8 lg:px-10 lg:py-10">
        <div className="mx-auto max-w-7xl">
          {notification && (
            <div className="mb-6 flex items-center justify-between gap-3 rounded-2xl border border-[#CFE3DC] bg-white px-5 py-4 text-sm text-[#315352] shadow-sm">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#E8F4F1] text-[#087E78]">
                  <Check size={18} />
                </div>
                <span className="font-medium">{notification}</span>
              </div>
              <button
                onClick={() => setNotification("")}
                aria-label="Dismiss"
                className="rounded-lg p-2 text-[#899A96] transition hover:bg-[#F3F7F6] hover:text-[#183536]"
              >
                <X size={17} />
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 items-start gap-7 lg:grid-cols-[minmax(0,1fr)_340px] xl:gap-9">
            <div className="min-w-0">
              <div className="mb-7">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[1.5px] text-[#0A7771]">
                  <Users size={15} />
                  Your network
                </div>
                <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#183536] sm:text-4xl">
                  {tabMeta[activeTab].title}
                </h1>
                <p className="mt-2 text-sm text-[#899A96] sm:text-base">
                  {tabMeta[activeTab].subtitle}
                </p>
              </div>

              <div className="mb-7 rounded-2xl border border-[#E2EBE8] bg-white p-2.5 shadow-sm">
                <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
                  <button
                    onClick={() => setActiveTab("requests")}
                    className={tabButtonClass("requests")}
                  >
                    <span>Requests</span>
                    <span className={countClass("requests")}>
                      {requests.length}
                    </span>
                  </button>

                  <button
                    onClick={() => setActiveTab("sent")}
                    className={tabButtonClass("sent")}
                  >
                    <span>Sent</span>
                    <span className={countClass("sent")}>
                      {sentUsers.length}
                    </span>
                  </button>

                  <button
                    onClick={() => setActiveTab("connections")}
                    className={tabButtonClass("connections")}
                  >
                    <span>My connections</span>
                    <span className={countClass("connections")}>
                      {connections.length}
                    </span>
                  </button>
                </div>
              </div>

              {/* Only the list below the tabs is moved down */}
              <div className="mt-24">{renderMainList()}</div>
            </div>

            {/* Right-side box stays in its original position */}
            <aside className="w-full overflow-hidden rounded-2xl border border-[#E2EBE8] bg-white shadow-sm">
              <div className="border-b border-[#E8EFED] px-5 py-5">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#E8F4F1] text-[#087E78]">
                    <Users size={21} />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-[#183536]">
                      People you may know
                    </h2>
                    <p className="mt-0.5 text-xs text-[#899A96]">
                      Find people and start connecting.
                    </p>
                  </div>
                </div>

                <div className="mt-5 flex h-11 items-center gap-3 rounded-xl border border-[#E2EBE8] bg-[#F7FAF9] px-3.5 transition focus-within:border-[#80BDB2] focus-within:bg-white focus-within:ring-4 focus-within:ring-[#087E78]/5">
                  <Search size={17} className="shrink-0 text-[#9BAAA6]" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search by name or email"
                    className="w-full bg-transparent text-sm text-[#183536] outline-none placeholder:text-[#A0AEAB]"
                  />
                </div>
              </div>

              <div className="max-h-[600px] space-y-1 overflow-y-auto p-4">
                {suggestedUsers.length === 0 ? (
                  <div className="py-10 text-center">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[#F0F7F4] text-[#8BA9A1]">
                      <Search size={21} />
                    </div>
                    <p className="mt-3 text-sm font-semibold text-[#64736F]">
                      No people found
                    </p>
                    <p className="mt-1 text-xs text-[#A0AEAB]">
                      Try another name or email.
                    </p>
                  </div>
                ) : (
                  suggestedUsers.map((user) => {
                    const busy = actionLoading === user._id;
                    const isPending = user.requestStatus === "pending";
                    const isReceived = user.requestStatus === "received";

                    return (
                      <div
                        key={user._id}
                        className="flex items-center justify-between gap-3 rounded-xl p-2.5 transition hover:bg-[#F3F8F6]"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          {renderAvatar(user, "w-10 h-10 text-xs")}
                          <div className="min-w-0">
                            <p className="truncate text-xs font-bold text-[#183536]">
                              {user.fullName}
                            </p>
                            <p className="mt-1 truncate text-[11px] text-[#9BAAA6]">
                              {isPending ? "Request sent" : user.email}
                            </p>
                          </div>
                        </div>

                        {isPending ? (
                          <span className="shrink-0 rounded-full bg-amber-50 px-2.5 py-1.5 text-[10px] font-semibold text-amber-700">
                            Pending
                          </span>
                        ) : isReceived ? (
                          <button
                            onClick={() => handleAction(user._id, "accept")}
                            disabled={busy}
                            className="shrink-0 rounded-lg bg-[#0A5C5B] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#084B4A] disabled:opacity-50"
                          >
                            {busy ? "..." : "Accept"}
                          </button>
                        ) : (
                          <button
                            onClick={() => handleAction(user._id, "send")}
                            disabled={busy}
                            className="shrink-0 rounded-lg border border-[#CFE0DA] bg-white px-3 py-2 text-xs font-semibold text-[#176B69] transition hover:border-[#087E78] hover:bg-[#E8F4F1] disabled:opacity-50"
                          >
                            {busy ? "..." : "Connect"}
                          </button>
                        )}
                      </div>
                    );
                  })
                )}
              </div>

              <div className="border-t border-[#E8EFED] bg-[#F8FBFA] px-5 py-3">
                <p className="text-center text-[11px] font-medium text-[#9BAAA6]">
                  Nexora · Connect Beyond Boundaries
                </p>
              </div>
            </aside>
          </div>
        </div>
      </main>
    </div>
  );
}

export default Connections;
