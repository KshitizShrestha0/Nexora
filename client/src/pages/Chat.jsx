import { useState } from "react";
import Sidebar from "../components/Sidebar.jsx";
import ChatWindow from "../components/ChatWindow.jsx";

function Chat() {
  const [selectedUser, setSelectedUser] = useState(null);

  // Mobile: chat list is full screen when no conversation is open.
  // Desktop (lg+): sidebar is always visible, so this only affects mobile.
  const showList = !selectedUser;

  return (
    <div className="h-[100dvh] w-full bg-[#EEF3F2] text-[#183536] flex overflow-hidden">
      <Sidebar
        selectedUser={selectedUser}
        setSelectedUser={setSelectedUser}
        mobileOpen={showList}
      />

      <main
        className={`flex-1 min-w-0 min-h-0 flex-col bg-white ${
          selectedUser ? "flex" : "hidden lg:flex"
        }`}
      >
        <div className="flex-1 min-w-0 min-h-0 flex overflow-hidden">
          <ChatWindow
            selectedUser={selectedUser}
            setSelectedUser={() => setSelectedUser(null)}
          />
        </div>
      </main>
    </div>
  );
}

export default Chat;