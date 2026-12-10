
import { useState } from "react";
import { Menu, MessageCircle, X } from "lucide-react";

import Sidebar from "../components/Sidebar.jsx";
import ChatWindow from "../components/ChatWindow.jsx";

function Chat() {
  const [selectedUser, setSelectedUser] = useState(null);
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleSelectUser = (user) => {
    setSelectedUser(user);
    setMobileOpen(false);
  };

  return (
    <div className="h-[100dvh] w-full bg-[#EEF3F2] text-[#183536] flex overflow-hidden">

      {/* Mobile Sidebar Overlay */}
      {mobileOpen && (
        <div
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm lg:hidden"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`
          fixed inset-y-0 left-0 z-50
          w-[min(85vw,340px)]
          bg-white
          transform transition-transform duration-300 ease-in-out
          lg:relative lg:translate-x-0 lg:w-[320px]
          xl:w-[350px]
          ${mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}
        `}
      >
        <Sidebar
          selectedUser={selectedUser}
          setSelectedUser={handleSelectUser}
          mobileOpen={mobileOpen}
          setMobileOpen={setMobileOpen}
        />
      </aside>

      {/* Main Chat Area */}
      <main className="flex-1 min-w-0 min-h-0 flex flex-col relative bg-white">

        {/* Mobile Header */}
        <header className="lg:hidden h-[60px] sm:h-[64px] shrink-0 flex items-center gap-3 px-3 sm:px-4 bg-[#10383B] text-white shadow-sm">

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="p-2 rounded-lg hover:bg-white/10 active:bg-white/20 transition"
            aria-label={mobileOpen ? "Close sidebar" : "Open sidebar"}
          >
            {mobileOpen ? <X size={22} /> : <Menu size={22} />}
          </button>

          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 shrink-0 rounded-lg bg-white/10 flex items-center justify-center">
              <MessageCircle size={19} />
            </div>

            <span className="font-bold text-lg tracking-tight">
              Nexora
            </span>
          </div>
        </header>

        {/* Chat Window */}
        <div className="flex-1 min-w-0 min-h-0 flex bg-[#F8FAF9] overflow-hidden">
          <ChatWindow
            selectedUser={selectedUser}
            setSelectedUser={setSelectedUser}
          />
        </div>

      </main>
    </div>
  );
}

export default Chat;
