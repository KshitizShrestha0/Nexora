
import { useCallback, useEffect, useState } from "react";
import axios from "axios";
import {
  Users, UserPlus, UserCheck, Check, X, Search,
  ArrowLeft, Loader2, Bell, MessageCircle, UserRound,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useSocket } from "../context/SocketContext.jsx";

const API = import.meta.env.VITE_API_URL;

function Connections() {
  const navigate = useNavigate();
  const { socket } = useSocket();

  const [activeTab, setActiveTab] = useState("discover");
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
        axios.get(`${API}/connection/requests/received`, { withCredentials: true }),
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
        setNotification(`${data.fullName || "Someone"} accepted your connection request.`);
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

    Object.entries(events).forEach(([event, handler]) => socket.on(event, handler));
    return () => Object.entries(events).forEach(([event, handler]) => socket.off(event, handler));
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

  const filterUsers = (list) =>
    list.filter((u) => u.fullName?.toLowerCase().includes(search.trim().toLowerCase()));

  const filteredUsers = filterUsers(users);
  const filteredRequests = filterUsers(requests);
  const filteredConnections = filterUsers(connections);

  const tabs = [
    { id: "discover", label: "Discover", icon: Search },
    { id: "requests", label: "Requests", icon: UserPlus },
    { id: "connections", label: "Connections", icon: Users },
  ];

  const getAvatar = (user) =>
    user.avatar?.url || user.avatar ||
    `https://ui-avatars.com/api/?name=${encodeURIComponent(user.fullName || "User")}&background=087E78&color=fff`;

  const getButton = (user) => {
    const disabled = actionLoading === user._id;
    const status = user.requestStatus;

    if (status === "connected") {
      return (
        <button disabled className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#E5F2EF] text-[#087E78] text-sm font-semibold">
          <UserCheck size={16} />
          <span className="hidden sm:inline">Connected</span>
        </button>
      );
    }

    if (status === "pending") {
      return (
        <button onClick={() => handleAction(user._id, "cancel")} disabled={disabled}
          className="flex items-center gap-2 px-3 sm:px-4 py-2.5 rounded-xl bg-[#FFF5E5] text-[#B7791F] text-sm font-semibold disabled:opacity-50">
          <X size={16} />
          <span className="hidden sm:inline">Cancel Request</span>
          <span className="sm:hidden">Cancel</span>
        </button>
      );
    }

    if (status === "received") {
      return (
        <div className="flex gap-2">
          <button onClick={() => handleAction(user._id, "accept")} disabled={disabled}
            className="p-2.5 rounded-xl bg-[#087E78] text-white disabled:opacity-50">
            <Check size={18} />
          </button>
          <button onClick={() => handleAction(user._id, "reject")} disabled={disabled}
            className="p-2.5 rounded-xl bg-[#FFF0EF] text-red-500 disabled:opacity-50">
            <X size={18} />
          </button>
        </div>
      );
    }

    return (
      <button onClick={() => handleAction(user._id, "send")} disabled={disabled}
        className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#087E78] text-white text-sm font-semibold disabled:opacity-50">
        {disabled ? <Loader2 size={16} className="animate-spin" /> : <UserPlus size={16} />}
        Connect
      </button>
    );
  };

  const renderUser = (user, type) => (
    <div key={user._id}
      className="flex items-center justify-between gap-4 p-4 sm:p-5 rounded-2xl bg-white border border-[#E5ECEA] hover:border-[#B8D9D2] hover:shadow-sm transition">

      <div className="flex items-center gap-3 min-w-0">
        <img src={getAvatar(user)} alt={user.fullName}
          className="w-12 h-12 sm:w-14 sm:h-14 rounded-full object-cover border-2 border-[#E5F0ED]" />

        <div className="min-w-0">
          <h3 className="text-[#183536] font-semibold truncate">{user.fullName}</h3>
          <p className="text-[#91A09E] text-xs sm:text-sm truncate mt-1">{user.email}</p>

          {type === "requests" && (
            <span className="inline-block text-[10px] text-[#087E78] bg-[#E5F2EF] px-2 py-1 rounded-md mt-2">
              Wants to connect
            </span>
          )}

          {type === "connections" && (
            <span className="inline-flex items-center gap-1 text-[10px] text-[#087E78] mt-2">
              <UserCheck size={12} /> Connected
            </span>
          )}
        </div>
      </div>

      {type === "discover" ? getButton(user) :
       type === "requests" ? (
        <div className="flex gap-2 shrink-0">
          <button onClick={() => handleAction(user._id, "accept")}
            disabled={actionLoading === user._id}
            className="p-2.5 rounded-xl bg-[#087E78] text-white disabled:opacity-50">
            {actionLoading === user._id
              ? <Loader2 size={18} className="animate-spin" />
              : <Check size={18} />}
          </button>
          <button onClick={() => handleAction(user._id, "reject")}
            disabled={actionLoading === user._id}
            className="p-2.5 rounded-xl bg-[#FFF0EF] text-red-500 disabled:opacity-50">
            <X size={18} />
          </button>
        </div>
      ) : (
        <button onClick={() => navigate("/chat")}
          className="flex items-center gap-2 px-3 sm:px-4 py-2.5 rounded-xl bg-[#087E78] text-white text-sm font-semibold shrink-0">
          <MessageCircle size={16} />
          <span className="hidden sm:inline">Message</span>
        </button>
      )}
    </div>
  );

  const emptyState = (Icon, title, description) => (
    <div className="flex flex-col items-center justify-center py-16 px-5 text-center bg-white rounded-2xl border border-[#E5ECEA]">
      <div className="w-16 h-16 rounded-2xl bg-[#E5F2EF] flex items-center justify-center mb-4">
        <Icon size={28} className="text-[#087E78]" />
      </div>
      <h3 className="text-[#183536] font-semibold text-lg">{title}</h3>
      <p className="text-[#91A09E] text-sm mt-2 max-w-xs">{description}</p>
    </div>
  );

  const currentList = activeTab === "discover" ? filteredUsers :
    activeTab === "requests" ? filteredRequests : filteredConnections;

  const titles = {
    discover: ["Discover People", "Find people and start connecting."],
    requests: ["Connection Requests", "Manage the requests you've received."],
    connections: ["My Connections", "People you're connected with."],
  };

  const emptyContent = {
    discover: [UserRound, "No people found", "Try searching with a different name."],
    requests: [UserPlus, "No pending requests", "When someone sends you a connection request, it will appear here."],
    connections: [Users, "No connections yet", "Discover people and connect with them to start chatting."],
  };

  return (
    <div className="min-h-screen w-full bg-[#EEF3F2] text-[#263D3D] ml-4 sm:ml-6 lg:ml-10 px-4 py-8 sm:px-8 lg:px-16">
      <div className="w-full max-w-6xl mx-auto">

        <div className="flex items-center justify-between gap-4 mb-8">
          <div className="flex items-center gap-3 sm:gap-4">
            <button onClick={() => navigate("/chat")}
              className="p-3 rounded-xl bg-white border border-[#E5ECEA] text-[#607775] hover:text-[#087E78] transition">
              <ArrowLeft size={20} />
            </button>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl sm:text-3xl font-bold text-[#183536]">Connections</h1>
                <Users size={21} className="text-[#087E78]" />
              </div>
              <p className="text-[#82918F] text-xs sm:text-sm mt-1">
                Discover people and grow your network.
              </p>
            </div>
          </div>
          <div className="hidden sm:flex w-12 h-12 rounded-2xl bg-[#DCEBE8] items-center justify-center">
            <MessageCircle size={23} className="text-[#087E78]" />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-4 mb-7">
          {[
            { label: "People", count: users.length, icon: Users },
            { label: "Requests", count: requests.length, icon: UserPlus },
            { label: "Connected", count: connections.length, icon: UserCheck },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.label} className="bg-white border border-[#E5ECEA] rounded-2xl p-4 sm:p-5">
                <div className="flex items-center gap-2 text-[#087E78] mb-2">
                  <Icon size={17} />
                  <span className="text-[10px] sm:text-xs font-semibold uppercase tracking-wide">{item.label}</span>
                </div>
                <p className="text-xl sm:text-2xl font-bold text-[#183536]">{item.count}</p>
              </div>
            );
          })}
        </div>

        {notification && (
          <div className="flex items-center justify-between gap-3 p-4 mb-6 rounded-xl bg-[#E5F2EF] border border-[#B8D9D2]">
            <div className="flex items-center gap-3">
              <Bell size={19} className="text-[#087E78] shrink-0" />
              <p className="text-sm text-[#28635D]">{notification}</p>
            </div>
            <button onClick={() => setNotification("")} className="text-[#60817C] hover:text-[#087E78]">
              <X size={18} />
            </button>
          </div>
        )}

        <div className="bg-white border border-[#E5ECEA] rounded-2xl p-2 grid grid-cols-3 gap-2 mb-6">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;

            return (
              <button key={tab.id}
                onClick={() => {
                  setActiveTab(tab.id);
                  setSearch("");
                }}
                className={`flex items-center justify-center gap-2 p-3 rounded-xl text-xs sm:text-sm font-semibold transition ${
                  active ? "bg-[#087E78] text-white shadow-sm" : "text-[#82918F] hover:bg-[#F1F5F4]"
                }`}>
                <Icon size={17} />
                <span>{tab.label}</span>
                {tab.id === "requests" && requests.length > 0 && (
                  <span className={`min-w-5 h-5 px-1 rounded-full text-[10px] flex items-center justify-center font-bold ${
                    active ? "bg-white text-[#087E78]" : "bg-[#FCE6E3] text-red-500"
                  }`}>
                    {requests.length}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="mb-6">
          <div className="flex items-center gap-3 h-12 px-4 bg-white border border-[#E5ECEA] rounded-xl focus-within:border-[#087E78] focus-within:ring-2 focus-within:ring-[#087E78]/10 transition">
            <Search size={19} className="shrink-0 text-[#91A09E]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={`Search ${activeTab === "requests" ? "requests" : activeTab === "connections" ? "connections" : "people"}...`}
              className="flex-1 min-w-0 h-full bg-transparent text-sm text-[#263D3D] placeholder:text-[#A5B1AF] outline-none"
            />
            {search && (
              <button type="button" onClick={() => setSearch("")}
                className="shrink-0 text-[#91A09E] hover:text-[#087E78]">
                <X size={17} />
              </button>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="text-lg font-bold text-[#183536]">{titles[activeTab][0]}</h2>
            <p className="text-xs text-[#91A09E] mt-1">{titles[activeTab][1]}</p>
          </div>
          <span className="text-xs font-semibold text-[#087E78] bg-[#E5F2EF] px-3 py-1.5 rounded-full">
            {currentList.length} results
          </span>
        </div>

        {loading ? (
          <div className="flex justify-center py-24">
            <Loader2 className="animate-spin text-[#087E78]" size={34} />
          </div>
        ) : currentList.length > 0 ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {currentList.map((user) => renderUser(user, activeTab))}
          </div>
        ) : (
          emptyState(...emptyContent[activeTab])
        )}

        <div className="text-center py-10">
          <p className="text-xs text-[#A5B1AF]">
            Connect with people. Chat. Stay together.
          </p>
        </div>
      </div>
    </div>
  );
}

export default Connections;
