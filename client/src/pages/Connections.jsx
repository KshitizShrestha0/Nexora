
import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, Search, X, Check, Loader2, Mail, UserPlus, Users } from "lucide-react";
import axios from "axios";
import { useLocation, useNavigate } from "react-router-dom";
import { useSocket } from "../context/SocketContext.jsx";

const API = import.meta.env.VITE_API_URL;

const ENDPOINTS = {
  users: `${API}/connection/users`,
  received: `${API}/connection/requests/received`,
  action: (id, action) => `${API}/connection/${id}/${action}`,
};

const AVATAR_COLORS = ["#0F766E", "#4F46E5", "#B45309", "#9333EA", "#BE185D", "#0369A1"];

const getAvatarColor = (name = "") =>
  AVATAR_COLORS[[...name].reduce((sum, c) => sum + c.charCodeAt(0), 0) % AVATAR_COLORS.length];

const getInitials = (name = "") =>
  name.split(" ").filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join("") || "U";

const normalizeStatus = (person) => {
  const status = String(person.requestStatus || person.connectionStatus || person.status || "none").toLowerCase();

  if (["connected", "accepted", "friends"].includes(status)) return "connected";
  if (["pending", "sent", "requested"].includes(status)) return "pending";
  if (["received", "incoming"].includes(status)) return "received";

  return "none";
};

function Avatar({ person, size = "w-11 h-11" }) {
  const src = person.avatar?.url || person.avatar;

  return src ? (
    <img src={src} alt={person.fullName} className={`${size} shrink-0 rounded-full object-cover`} />
  ) : (
    <div
      className={`${size} shrink-0 rounded-full flex items-center justify-center text-white text-sm font-semibold`}
      style={{ background: getAvatarColor(person.fullName) }}
    >
      {getInitials(person.fullName)}
    </div>
  );
}

function Connections() {
  const navigate = useNavigate();
  const location = useLocation();
  const { socket } = useSocket();

  const [tab, setTab] = useState(location.state?.tab === "requests" ? "requests" : "add");
  const [query, setQuery] = useState("");
  const [users, setUsers] = useState([]);
  const [received, setReceived] = useState([]);
  const [loadingRequests, setLoadingRequests] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState("");

  const fetchRequests = useCallback(async () => {
    try {
      const [u, r] = await Promise.all([
        axios.get(ENDPOINTS.users, { withCredentials: true }),
        axios.get(ENDPOINTS.received, { withCredentials: true }),
      ]);

      setUsers(u.data.users || []);
      setReceived(r.data.requests || []);
    } catch (err) {
      console.error("Unable to fetch connections:", err.response?.data || err.message);
      setError(err.response?.data?.message || "Unable to load connections.");
    } finally {
      setLoadingRequests(false);
    }
  }, []);

  useEffect(() => {
    fetchRequests();
  }, [fetchRequests]);

  useEffect(() => {
    if (!socket) return;

    const refresh = () => fetchRequests();
    const events = [
      "new connection request",
      "connection request accepted",
      "connection request rejected",
      "connection request cancelled",
    ];

    events.forEach((event) => socket.on(event, refresh));
    return () => events.forEach((event) => socket.off(event, refresh));
  }, [socket, fetchRequests]);

  const sent = users.filter((person) => person.requestStatus === "pending");

  const results = users.filter((person) => {
    const q = query.trim().toLowerCase();
    if (q.length < 2) return false;

    return (
      person.fullName?.toLowerCase().includes(q) ||
      person.email?.toLowerCase().includes(q)
    );
  });

  const handleConnect = async (person) => {
    setError("");
    setBusyId(person._id);

    try {
      await axios.post(
        ENDPOINTS.action(person._id, "send"),
        {},
        { withCredentials: true }
      );
      await fetchRequests();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to send request.");
    } finally {
      setBusyId(null);
    }
  };

  const runRequestAction = async (person, action) => {
    setError("");
    setBusyId(person._id);

    try {
      const url = ENDPOINTS.action(person._id, action);

      if (action === "accept") {
        await axios.put(url, {}, { withCredentials: true });
      } else {
        await axios.delete(url, { withCredentials: true });
      }

      await fetchRequests();

      if (action === "accept" || action === "reject") {
        window.dispatchEvent(new Event("nexora:refresh-users"));
      }
    } catch (err) {
      console.error("Request action error:", err.response?.data || err.message);
      setError(err.response?.data?.message || "Unable to process request.");
    } finally {
      setBusyId(null);
    }
  };

  const inviteHref =
    "mailto:?subject=" +
    encodeURIComponent("Join me on Nexora") +
    "&body=" +
    encodeURIComponent("I'm using Nexora to chat. Join me: " + window.location.origin);

  const pill = "h-9 px-4 rounded-lg text-sm font-semibold flex items-center justify-center gap-1.5 transition disabled:opacity-60";

  const renderResult = (person) => {
    const status = normalizeStatus(person);

    const subline =
      status === "connected"
        ? "Already connected"
        : status === "pending"
        ? "Request sent"
        : status === "received"
        ? "Sent you a request"
        : person.email || "";

    return (
      <div key={person._id} className="flex items-center gap-3 rounded-xl border border-[#E2EBE8] bg-white p-3">
        <Avatar person={person} />

        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-[#183536]">{person.fullName}</p>
          <p className="mt-0.5 truncate text-xs text-[#82918F]">{subline}</p>
        </div>

        {status === "none" && (
          <button
            onClick={() => handleConnect(person)}
            disabled={busyId === person._id}
            className={`${pill} bg-[#0F766E] text-white active:bg-[#0D6B64]`}
          >
            {busyId === person._id ? <Loader2 size={15} className="animate-spin" /> : "Connect"}
          </button>
        )}

        {status === "pending" && (
          <span className="px-2 text-sm font-medium text-[#82918F]">Pending</span>
        )}

        {status === "connected" && (
          <span className="flex items-center gap-1 px-2 text-xs font-semibold text-emerald-600">
            <Check size={15} /> Connected
          </span>
        )}

        {status === "received" && (
          <button
            onClick={() => setTab("requests")}
            className={`${pill} bg-[#E8F4F1] text-[#087E78]`}
          >
            Respond
          </button>
        )}
      </div>
    );
  };

  const renderRequest = (person, side) => {
    const busy = busyId === person._id;

    return (
      <div key={person._id} className="flex items-center gap-3 rounded-xl border border-[#E2EBE8] bg-white p-3">
        <Avatar person={person} />

        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-[#183536]">{person.fullName}</p>
          <p className="mt-0.5 truncate text-xs text-[#82918F]">{person.email || ""}</p>
        </div>

        {side === "received" ? (
          <div className="flex shrink-0 items-center gap-2">
            <button
              onClick={() => runRequestAction(person, "reject")}
              disabled={busy}
              aria-label="Reject request"
              className="h-9 w-9 rounded-lg border border-[#E2EBE8] bg-white text-[#82918F] flex items-center justify-center active:bg-red-50 active:text-red-500 disabled:opacity-60"
            >
              {busy ? <Loader2 size={15} className="animate-spin" /> : <X size={17} />}
            </button>

            <button
              onClick={() => runRequestAction(person, "accept")}
              disabled={busy}
              className={`${pill} bg-[#0F766E] text-white active:bg-[#0D6B64]`}
            >
              {busy ? <Loader2 size={15} className="animate-spin" /> : "Accept"}
            </button>
          </div>
        ) : (
          <button
            onClick={() => runRequestAction(person, "cancel")}
            disabled={busy}
            className={`${pill} border border-[#E2EBE8] bg-white text-[#82918F] active:bg-[#F1F5F4]`}
          >
            {busy ? <Loader2 size={15} className="animate-spin" /> : "Cancel"}
          </button>
        )}
      </div>
    );
  };

  return (
    <div className="h-[100dvh] w-full bg-[#EEF3F2] text-[#183536] flex flex-col lg:items-center lg:justify-center lg:p-6">
      <div className="flex min-h-0 w-full flex-1 flex-col overflow-hidden bg-[#EEF3F2] lg:max-w-[560px] lg:flex-none lg:h-[min(760px,92dvh)] lg:rounded-3xl lg:border lg:border-white/80 lg:shadow-[0_25px_80px_-20px_rgba(16,56,59,0.25)]">
        <header className="shrink-0 bg-white pt-[env(safe-area-inset-top)]">
          <div className="flex h-14 items-center gap-3 px-4">
            <button
              onClick={() => navigate("/chat")}
              aria-label="Back to chats"
              className="-ml-2 h-10 w-10 rounded-xl flex items-center justify-center text-[#405755] active:bg-[#F1F5F4]"
            >
              <ArrowLeft size={20} />
            </button>
            <h1 className="text-base font-bold">
              {tab === "add" ? "Add connection" : "Connection requests"}
            </h1>
          </div>

          <div className="grid grid-cols-2 border-b border-[#E5ECEA]">
            {[
              { id: "add", label: "Add connection", icon: UserPlus },
              { id: "requests", label: "Requests", icon: Users },
            ].map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => setTab(id)}
                className={`relative h-11 flex items-center justify-center gap-2 text-sm font-semibold transition ${
                  tab === id ? "text-[#087E78]" : "text-[#82918F]"
                }`}
              >
                <Icon size={16} />
                {label}

                {id === "requests" && received.length > 0 && (
                  <span className="min-w-5 h-5 px-1.5 rounded-full bg-amber-400 text-black text-[11px] font-bold flex items-center justify-center">
                    {received.length > 99 ? "99+" : received.length}
                  </span>
                )}

                {tab === id && (
                  <span className="absolute inset-x-6 bottom-0 h-0.5 rounded-full bg-[#087E78]" />
                )}
              </button>
            ))}
          </div>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4">
          {error && (
            <div className="mb-4 flex items-start justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-3 text-sm font-medium text-red-600">
              <span>{error}</span>
              <button onClick={() => setError("")} aria-label="Dismiss">
                <X size={16} />
              </button>
            </div>
          )}

          {tab === "add" ? (
            <>
              <div className="flex h-12 items-center gap-2.5 rounded-xl border border-[#DCE7E4] bg-white px-3 transition focus-within:border-[#087E78] focus-within:ring-4 focus-within:ring-[#087E78]/10">
                <Search size={17} className="shrink-0 text-[#91A09E]" />
                <input
                  autoFocus
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search by name or email"
                  className="min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-[#A0AEAB]"
                />
                {query && (
                  <button onClick={() => setQuery("")} aria-label="Clear search" className="text-[#91A09E]">
                    <X size={16} />
                  </button>
                )}
              </div>

              <p className="mt-2 px-1 text-xs text-[#82918F]">
                Search by name or email. They'll get a request they can accept or reject.
              </p>

              {query.trim().length >= 2 && results.length === 0 && !loadingRequests && (
                <p className="py-12 text-center text-sm text-[#82918F]">
                  No people found for “{query.trim()}”.
                </p>
              )}

              {results.length > 0 && (
                <>
                  <p className="mb-2 mt-5 px-1 text-[11px] font-semibold uppercase tracking-wide text-[#82918F]">
                    Results
                  </p>
                  <div className="space-y-2.5">{results.map(renderResult)}</div>
                </>
              )}

              {query.trim().length < 2 && (
                <div className="py-14 text-center">
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#E5F0ED]">
                    <UserPlus size={24} className="text-[#087E78]" />
                  </div>
                  <p className="mt-4 text-sm text-[#82918F]">
                    Type at least 2 letters to find people.
                  </p>
                </div>
              )}
            </>
          ) : loadingRequests ? (
            <div className="flex justify-center py-12">
              <div className="h-7 w-7 animate-spin rounded-full border-2 border-[#087E78] border-t-transparent" />
            </div>
          ) : received.length === 0 && sent.length === 0 ? (
            <div className="py-14 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#E5F0ED]">
                <Users size={24} className="text-[#087E78]" />
              </div>
              <p className="mt-4 text-sm text-[#82918F]">No pending requests.</p>
            </div>
          ) : (
            <div className="space-y-6">
              {received.length > 0 && (
                <section>
                  <p className="mb-2 px-1 text-[11px] font-semibold uppercase tracking-wide text-[#82918F]">
                    Received · {received.length}
                  </p>
                  <div className="space-y-2.5">
                    {received.map((person) => renderRequest(person, "received"))}
                  </div>
                </section>
              )}

              {sent.length > 0 && (
                <section>
                  <p className="mb-2 px-1 text-[11px] font-semibold uppercase tracking-wide text-[#82918F]">
                    Sent · {sent.length}
                  </p>
                  <div className="space-y-2.5">
                    {sent.map((person) => renderRequest(person, "sent"))}
                  </div>
                </section>
              )}
            </div>
          )}
        </div>

        {tab === "add" && (
          <footer className="shrink-0 border-t border-[#E5ECEA] bg-white px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
            <a
              href={inviteHref}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-[#0F766E] text-sm font-semibold text-[#0F766E] active:bg-[#E8F4F1]"
            >
              <Mail size={17} />
              Invite a friend by email
            </a>
          </footer>
        )}
      </div>
    </div>
  );
}

export default Connections;
