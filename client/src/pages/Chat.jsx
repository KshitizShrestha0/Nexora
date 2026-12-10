
import { useState } from "react";
import { Menu, MessageCircle, X } from "lucide-react";

import Sidebar from "../components/Sidebar.jsx";
import ChatWindow from "../components/ChatWindow.jsx";

function Chat() {
  const [selectedUser, setSelectedUser] = useState(null);
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="h-screen w-full bg-[#EEF3F2] text-[#183536] flex overflow-hidden">

      {/* Mobile Sidebar Overlay */}
      {mobileOpen && (
        <div
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-30 bg-black/40 backdrop-blur-sm lg:hidden"
        />
      )}

      {/* Sidebar */}
      <Sidebar
        selectedUser={selectedUser}
        setSelectedUser={setSelectedUser}
        mobileOpen={mobileOpen}
        setMobileOpen={setMobileOpen}
      />

      {/* Main Chat Area */}
      <main className="flex-1 min-w-0 flex flex-col relative bg-white">

        {/* Mobile Header */}
        <header className="lg:hidden h-[64px] shrink-0 flex items-center gap-3 px-4 bg-[#10383B] text-white shadow-sm">

          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="p-2 rounded-lg hover:bg-white/10 transition"
            aria-label={mobileOpen ? "Close sidebar" : "Open sidebar"}
          >
            {mobileOpen ? <X size={22} /> : <Menu size={22} />}
          </button>

          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center">
              <MessageCircle size={19} />
            </div>

            <span className="font-bold text-lg tracking-tight">
              Harbor Chat
            </span>
          </div>
        </header>

        {/* Chat Window */}
        <div className="flex-1 min-h-0 flex bg-[#F8FAF9]">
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
