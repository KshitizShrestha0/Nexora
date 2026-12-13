
import { useEffect, useRef, useState } from "react";
import {
  Send, Paperclip, Smile, MoreVertical, ArrowLeft, MessageCircle,
  X, Trash2, CheckCheck, Search, Reply, Heart
} from "lucide-react";
import EmojiPicker from "emoji-picker-react";
import axios from "axios";
import { useAuth } from "../context/AuthContext.jsx";
import { useSocket } from "../context/SocketContext.jsx";

const API = import.meta.env.VITE_API_URL;
const REACTIONS = ["❤️", "😂", "👍", "😮", "😢", "🔥"];

function ChatWindow({ selectedUser, setSelectedUser }) {
  const { user } = useAuth();
  const { socket, isOnline } = useSocket();

  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [media, setMedia] = useState(null);
  const [preview, setPreview] = useState("");
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [reactingId, setReactingId] = useState(null);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [showConversationSearch, setShowConversationSearch] = useState(false);
  const [conversationSearch, setConversationSearch] = useState("");
  const [activeSearchMessageId, setActiveSearchMessageId] = useState(null);
  const [activeMessageMenu, setActiveMessageMenu] = useState(null);
  const [activeReactionPicker, setActiveReactionPicker] = useState(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [messageToDelete, setMessageToDelete] = useState(null);
  const [replyingTo, setReplyingTo] = useState(null);

  const bottomRef = useRef(null);
  const fileRef = useRef(null);
  const inputRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  const formatTime = (date) =>
    new Date(date).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });

  const matchingMessages = conversationSearch.trim()
    ? messages.filter((message) =>
        message.text?.toLowerCase().includes(conversationSearch.trim().toLowerCase())
      )
    : [];

  const getReplyText = (message) =>
    message?.text || (message?.media ? "Media message" : "Message");

  const getReplySenderName = (message) => {
    const senderId = message?.senderId?._id || message?.senderId;
    return String(senderId) === String(user?._id)
      ? "You"
      : selectedUser.fullName;
  };

  const closeSearch = () => {
    setShowConversationSearch(false);
    setConversationSearch("");
    setActiveSearchMessageId(null);
  };

  useEffect(() => {
    if (!activeSearchMessageId) {
      bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, activeSearchMessageId]);

  useEffect(() => {
    setShowMoreMenu(false);
    closeSearch();
    setActiveMessageMenu(null);
    setActiveReactionPicker(null);
    setShowDeleteModal(false);
    setMessageToDelete(null);
    setReplyingTo(null);
    setText("");
    setShowEmojiPicker(false);
  }, [selectedUser?._id]);

  useEffect(() => {
    if (!selectedUser?._id) return;

    let cancelled = false;

    const fetchMessages = async () => {
      setLoading(true);
      setMessages([]);

      try {
        const { data } = await axios.get(
          `${API}/message/${selectedUser._id}`,
          { withCredentials: true }
        );

        if (!cancelled) setMessages(data.messages || []);
      } catch (error) {
        if (!cancelled) console.error(error);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    setIsTyping(false);
    fetchMessages();

    return () => {
      cancelled = true;
    };
  }, [selectedUser?._id]);

  useEffect(() => {
    if (!socket || !selectedUser?._id) return;

    const handleNewMessage = async (message) => {
      const currentId = String(user?._id);
      const senderId = String(message.senderId?._id || message.senderId);
      const receiverId = String(message.receiverId?._id || message.receiverId);
      const selectedId = String(selectedUser._id);

      const belongsToChat =
        (senderId === currentId && receiverId === selectedId) ||
        (senderId === selectedId && receiverId === currentId);

      if (!belongsToChat) return;

      setMessages((previous) =>
        previous.some((item) => String(item._id) === String(message._id))
          ? previous
          : [...previous, message]
      );

      if (senderId === selectedId && receiverId === currentId) {
        try {
          const { data } = await axios.get(
            `${API}/message/${selectedId}`,
            { withCredentials: true }
          );

          setMessages(data.messages || []);
        } catch (error) {
          console.error(error);
        }
      }
    };

    socket.on("new message", handleNewMessage);
    return () => socket.off("new message", handleNewMessage);
  }, [socket, selectedUser?._id, user?._id]);

  useEffect(() => {
    if (!socket) return;

    const handleRead = ({ messageIds }) => {
      const ids = new Set(messageIds.map(String));

      setMessages((previous) =>
        previous.map((message) =>
          ids.has(String(message._id))
            ? { ...message, isRead: true }
            : message
        )
      );
    };

    const handleDeleted = ({ messageId }) => {
      setMessages((previous) =>
        previous.filter((message) => String(message._id) !== String(messageId))
      );

      setReplyingTo((previous) =>
        String(previous?._id) === String(messageId) ? null : previous
      );
    };

    const handleReaction = ({ messageId, reactions }) => {
      setMessages((previous) =>
        previous.map((message) =>
          String(message._id) === String(messageId)
            ? { ...message, reactions }
            : message
        )
      );
    };

    socket.on("messages read", handleRead);
    socket.on("message deleted", handleDeleted);
    socket.on("message reaction updated", handleReaction);

    return () => {
      socket.off("messages read", handleRead);
      socket.off("message deleted", handleDeleted);
      socket.off("message reaction updated", handleReaction);
    };
  }, [socket]);

  useEffect(() => {
    if (!socket || !selectedUser?._id) return;

    const handleTyping = ({ senderId }) => {
      if (String(senderId) === String(selectedUser._id)) {
        setIsTyping(true);
      }
    };

    const handleStopped = ({ senderId }) => {
      if (String(senderId) === String(selectedUser._id)) {
        setIsTyping(false);
      }
    };

    socket.on("user typing", handleTyping);
    socket.on("user stopped typing", handleStopped);

    return () => {
      socket.off("user typing", handleTyping);
      socket.off("user stopped typing", handleStopped);
      setIsTyping(false);
    };
  }, [socket, selectedUser?._id]);

  const handleTextChange = (e) => {
    const value = e.target.value;
    setText(value);

    if (!socket || !selectedUser?._id) return;

    clearTimeout(typingTimeoutRef.current);

    if (!value.trim()) {
      socket.emit("stop typing", { receiverId: selectedUser._id });
      return;
    }

    socket.emit("typing", { receiverId: selectedUser._id });

    typingTimeoutRef.current = setTimeout(() => {
      socket.emit("stop typing", { receiverId: selectedUser._id });
    }, 1200);
  };

  const handleReaction = async (messageId, emoji) => {
    if (reactingId) return;

    setReactingId(messageId);

    try {
      const { data } = await axios.put(
        `${API}/message/react/${messageId}`,
        { emoji },
        { withCredentials: true }
      );

      setMessages((previous) =>
        previous.map((message) =>
          String(message._id) === String(messageId)
            ? { ...message, reactions: data.reactions }
            : message
        )
      );

      setActiveReactionPicker(null);
      setActiveMessageMenu(null);
    } catch (error) {
      alert(error.response?.data?.message || "Unable to update reaction.");
    } finally {
      setReactingId(null);
    }
  };

  const handleReply = (message) => {
    setReplyingTo(message);
    setText("");
    setActiveMessageMenu(null);
    setActiveReactionPicker(null);
    setShowEmojiPicker(false);
    setTimeout(() => inputRef.current?.focus(), 100);
  };

  const removeMedia = () => {
    if (preview) URL.revokeObjectURL(preview);
    setMedia(null);
    setPreview("");
    if (fileRef.current) fileRef.current.value = "";
  };

  const handleMedia = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/") && !file.type.startsWith("video/")) {
      alert("Please select an image or video.");
      e.target.value = "";
      return;
    }

    removeMedia();
    setMedia(file);
    setPreview(URL.createObjectURL(file));
  };

  const handleSend = async (e) => {
    e.preventDefault();

    if ((!text.trim() && !media) || sending || !selectedUser?._id) return;

    clearTimeout(typingTimeoutRef.current);
    socket?.emit("stop typing", { receiverId: selectedUser._id });

    const formData = new FormData();
    formData.append("text", text.trim());

    if (media) formData.append("media", media);
    if (replyingTo?._id) formData.append("replyTo", replyingTo._id);

    setSending(true);

    try {
      const { data } = await axios.post(
        `${API}/message/send/${selectedUser._id}`,
        formData,
        { withCredentials: true }
      );

      setMessages((previous) =>
        previous.some((message) => String(message._id) === String(data._id))
          ? previous
          : [...previous, data]
      );

      window.dispatchEvent(new Event("nexora:refresh-users"));
      setText("");
      setReplyingTo(null);
      setShowEmojiPicker(false);
      removeMedia();
    } catch (error) {
      alert(error.response?.data?.message || "Unable to send message.");
    } finally {
      setSending(false);
    }
  };

  const handleDeleteMessage = async () => {
    if (!messageToDelete || deletingId) return;

    const id = messageToDelete;
    setDeletingId(id);

    try {
      await axios.delete(
        `${API}/message/delete/${id}`,
        { withCredentials: true }
      );

      setMessages((previous) =>
        previous.filter((message) => String(message._id) !== String(id))
      );

      setReplyingTo((previous) =>
        String(previous?._id) === String(id) ? null : previous
      );

      setShowDeleteModal(false);
      setMessageToDelete(null);
      setActiveMessageMenu(null);
      window.dispatchEvent(new Event("nexora:refresh-users"));
    } catch (error) {
      alert(error.response?.data?.message || "Unable to delete message.");
    } finally {
      setDeletingId(null);
    }
  };

  if (!selectedUser) {
    return (
      <div className="hidden lg:flex flex-1 items-center justify-center bg-[#EEF3F2]">
        <div className="text-center px-6">
          <div className="w-24 h-24 mx-auto rounded-3xl bg-[#DCEBE8] flex items-center justify-center">
            <MessageCircle size={42} className="text-[#087E78]" />
          </div>
          <h2 className="text-2xl font-bold text-[#183536] mt-6">
            Welcome to Nexora
          </h2>
          <p className="text-[#718482] mt-2 max-w-xs mx-auto">
            Select a contact from your conversations to start messaging.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 min-w-0 min-h-0 flex flex-col bg-[#F8FAF9] h-full text-[#263D3D]">
      <div className="h-[68px] sm:h-[76px] shrink-0 px-3 sm:px-4 md:px-6 flex items-center justify-between border-b border-[#E5ECEA] bg-white">
        <div className="flex items-center gap-3 min-w-0">
          <button
            onClick={() => setSelectedUser(null)}
            className="lg:hidden shrink-0 text-[#607775] hover:text-[#087E78]"
          >
            <ArrowLeft size={21} />
          </button>
          {selectedUser.avatar?.url ? (
            <img
              src={selectedUser.avatar.url}
              alt={selectedUser.fullName}
              className="w-10 h-10 sm:w-11 sm:h-11 rounded-full object-cover"
            />
          ) : (
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-[#DCEBE8] text-[#087E78] flex items-center justify-center font-bold">
              {selectedUser.fullName?.charAt(0).toUpperCase()}
            </div>
          )}
          <div className="min-w-0">
            <h2 className="font-semibold text-sm md:text-base text-[#183536] truncate">
              {selectedUser.fullName}
            </h2>
            <p className="text-xs mt-1">
              {isTyping ? (
                <span className="text-[#087E78] animate-pulse">Typing...</span>
              ) : isOnline(selectedUser._id) ? (
                <span className="text-green-600">Online</span>
              ) : (
                <span className="text-[#91A09E]">Offline</span>
              )}
            </p>
          </div>
        </div>
        <div className="relative shrink-0">
          <button
            onClick={() => setShowMoreMenu((value) => !value)}
            className="p-2 rounded-lg text-[#82918F] hover:text-[#087E78] hover:bg-[#F1F5F4]"
          >
            <MoreVertical size={21} />
          </button>
          {showMoreMenu && (
            <div className="absolute right-0 top-full mt-2 w-56 bg-white border border-[#E5ECEA] rounded-xl shadow-xl z-50 overflow-hidden">
              <button
                onClick={() => {
                  setShowMoreMenu(false);
                  setShowConversationSearch(true);
                  setConversationSearch("");
                }}
                className="w-full flex items-center gap-3 px-4 py-3 text-sm text-[#405755] hover:bg-[#F1F5F4]"
              >
                <Search size={17} className="text-[#087E78}" />
                Search in conversation
              </button>
            </div>
          )}
        </div>
      </div>

      {showConversationSearch && (
        <div className="shrink-0 bg-white border-b border-[#E5ECEA] p-3 sm:p-4">
          <div className="flex items-center gap-3">
            <div className="flex-1 relative min-w-0">
              <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#91A09E]" />
              <input
                autoFocus
                value={conversationSearch}
                onChange={(e) => setConversationSearch(e.target.value)}
                placeholder={`Search messages with ${selectedUser.fullName}...`}
                className="w-full bg-[#F1F5F4] border border-[#DCE7E4] rounded-xl py-3 pl-10 pr-4 text-sm outline-none focus:border-[#087E78]"
              />
            </div>
            <button onClick={closeSearch} className="p-2 text-[#82918F] hover:text-[#087E78]">
              <X size={20} />
            </button>
          </div>
          {conversationSearch.trim() && (
            <div className="mt-3">
              <p className="text-xs text-[#82918F] mb-2">
                {matchingMessages.length} matching messages
              </p>
              <div className="max-h-48 overflow-y-auto space-y-1">
                {matchingMessages.map((message) => {
                  const isMine =
                    String(message.senderId?._id || message.senderId) === String(user?._id);

                  return (
                    <button
                      key={message._id}
                      onClick={() => {
                        setActiveSearchMessageId(String(message._id));
                        document.getElementById(`message-${message._id}`)?.scrollIntoView({
                          behavior: "smooth",
                          block: "center",
                        });
                      }}
                      className="w-full text-left p-3 rounded-lg bg-[#F8FAF9] hover:bg-[#EEF3F2]"
                    >
                      <div className="flex justify-between gap-3 mb-1">
                        <span className="text-xs font-semibold text-[#087E78]">
                          {isMine ? "You" : selectedUser.fullName}
                        </span>
                        <span className="text-[10px] text-[#91A09E]">
                          {new Date(message.createdAt).toLocaleString()}
                        </span>
                      </div>
                      <p className="text-sm text-[#405755] line-clamp-2 break-words">
                        {message.text}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      <div className="flex-1 min-h-0 overflow-y-auto py-4 sm:py-5 px-4 sm:px-6 md:px-10 lg:px-20 space-y-4 sm:space-y-5">
        {loading ? (
          <div className="flex justify-center py-10">
            <div className="w-8 h-8 border-2 border-[#087E78] border-t-transparent rounded-full animate-spin" />
          </div>
        ) : messages.length === 0 ? (
          <div className="h-full flex items-center justify-center">
            <div className="text-center">
              <div className="w-16 h-16 mx-auto rounded-2xl bg-[#E5F0ED] flex items-center justify-center">
                <MessageCircle size={28} className="text-[#087E78]" />
              </div>
              <p className="text-[#82918F] text-sm mt-4">No messages yet. Say hello!</p>
            </div>
          </div>
        ) : (
          messages.map((message) => {
            const isMine =
              String(message.senderId?._id || message.senderId) === String(user?._id);

            const reactions = message.reactions || [];
            const reactionCounts = REACTIONS.map((emoji) => ({
              emoji,
              count: reactions.filter((item) => item.emoji === emoji).length,
              selected: reactions.some(
                (item) =>
                  String(item.userId) === String(user?._id) &&
                  item.emoji === emoji
              ),
            })).filter((item) => item.count > 0);

            const repliedMessage = message.replyTo;

            return (
              <div
                key={message._id}
                id={`message-${message._id}`}
                className={`flex items-end gap-2 group ${
                  isMine ? "justify-end" : "justify-start"
                } ${
                  activeSearchMessageId === String(message._id)
                    ? "ring-2 ring-[#087E78] ring-offset-4 rounded-xl"
                    : ""
                }`}
              >
                <div className="min-w-0 max-w-[92%] sm:max-w-[82%] md:max-w-[72%] lg:max-w-[65%]">
                  <div
                    className={`w-fit min-w-[85px] max-w-full rounded-2xl px-4 py-3 shadow-sm ${
                      isMine
                        ? "ml-auto bg-[#087E78] text-white rounded-br-sm"
                        : "mr-auto bg-white text-[#263D3D] border border-[#E5ECEA] rounded-bl-sm"
                    }`}
                  >
                    {repliedMessage && (
                      <div
                        className={`mb-3 rounded-lg px-3 py-2 border-l-[3px] ${
                          isMine
                            ? "bg-[#066B66] border-[#A5E8DC]"
                            : "bg-[#EEF3F2] border-[#087E78]"
                        }`}
                      >
                        <p className={`text-xs font-semibold mb-1 ${isMine ? "text-[#C5F5EA]" : "text-[#087E78]"}`}>
                          {getReplySenderName(repliedMessage)}
                        </p>
                        <p className={`text-xs leading-relaxed break-words line-clamp-2 ${isMine ? "text-teal-50" : "text-[#526B68]"}`}>
                          {getReplyText(repliedMessage)}
                        </p>
                      </div>
                    )}
                    {message.media && (
                      <a href={message.media} target="_blank" rel="noreferrer">
                        {/\.(mp4|webm|mov)(\?.*)?$/i.test(message.media) ? (
                          <video src={message.media} controls className="max-w-full max-h-64 rounded-xl mb-2" />
                        ) : (
                          <img src={message.media} alt="Shared media" className="max-w-full max-h-64 rounded-xl mb-2 object-contain" />
                        )}
                      </a>
                    )}
                    {message.text && (
                      <p className="text-sm leading-relaxed break-words whitespace-pre-wrap [overflow-wrap:anywhere]">
                        {message.text}
                      </p>
                    )}
                    <div className={`flex items-center justify-end gap-1 text-[10px] mt-2 ${isMine ? "text-teal-100" : "text-[#91A09E]"}`}>
                      <span>{formatTime(message.createdAt)}</span>
                      {isMine && (
                        <span className={message.isRead ? "text-[#B7F5E8]" : "text-teal-100"}>
                          <CheckCheck size={13} />
                        </span>
                      )}
                    </div>
                  </div>
                  {reactionCounts.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-2">
                      {reactionCounts.map((reaction) => (
                        <button
                          key={reaction.emoji}
                          onClick={() => handleReaction(message._id, reaction.emoji)}
                          disabled={reactingId === message._id}
                          className={`flex items-center gap-1 px-2 py-1 rounded-full border text-xs ${
                            reaction.selected
                              ? "bg-[#DCEBE8] border-[#087E78]"
                              : "bg-white border-[#E5ECEA] hover:border-[#087E78]"
                          }`}
                        >
                          {reaction.emoji}
                          <span className="text-[#405755]">{reaction.count}</span>
                        </button>
                      ))}
                    </div>
                  )}
                  <div className="relative flex justify-end mt-1">
                    <button
                      onClick={() => {
                        setActiveMessageMenu(
                          activeMessageMenu === message._id ? null : message._id
                        );
                        setActiveReactionPicker(null);
                      }}
                      className="w-7 h-7 flex items-center justify-center rounded-full text-[#91A09E] hover:text-[#087E78] hover:bg-[#E5F0ED]"
                    >
                      <MoreVertical size={17} />
                    </button>
                    {activeMessageMenu === message._id && (
                      <div className="fixed right-3 sm:right-6 bottom-24 z-[90] w-44 rounded-xl border border-[#E5ECEA] bg-white shadow-2xl overflow-hidden">
                        <button
                          onClick={() => {
                            setActiveReactionPicker(message._id);
                            setActiveMessageMenu(null);
                          }}
                          className="w-full flex items-center gap-3 px-3 py-2.5 text-sm text-[#405755] hover:bg-[#F1F5F4]"
                        >
                          <Heart size={16} className="text-[#087E78]" /> React
                        </button>
                        <button
                          onClick={() => handleReply(message)}
                          className="w-full flex items-center gap-3 px-3 py-2.5 text-sm text-[#405755] hover:bg-[#F1F5F4]"
                        >
                          <Reply size={16} className="text-[#087E78]" /> Reply
                        </button>
                        <button
                          onClick={() => {
                            setMessageToDelete(message._id);
                            setShowDeleteModal(true);
                            setActiveMessageMenu(null);
                          }}
                          className="w-full flex items-center gap-3 px-3 py-2.5 text-sm text-red-600 hover:bg-red-50"
                        >
                          <Trash2 size={16} /> Delete
                        </button>
                      </div>
                    )}
                    {activeReactionPicker === message._id && (
                      <div className="fixed right-3 sm:right-6 bottom-24 z-[90] flex items-center gap-1 rounded-full border border-[#E5ECEA] bg-white px-2 py-2 shadow-2xl">
                        {REACTIONS.map((emoji) => (
                          <button
                            key={emoji}
                            disabled={reactingId === message._id}
                            onClick={() => handleReaction(message._id, emoji)}
                            className="w-8 h-8 rounded-full text-lg hover:bg-[#E5F0ED]"
                          >
                            {emoji}
                          </button>
                        ))}
                        <button
                          onClick={() => setActiveReactionPicker(null)}
                          className="ml-1 text-[#91A09E]"
                        >
                          <X size={15} />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      {preview && (
        <div className="px-3 sm:px-5 md:px-10 py-2 border-t border-[#E5ECEA] bg-white">
          <div className="relative inline-block">
            {media?.type.startsWith("video/") ? (
              <video src={preview} className="w-20 h-20 object-cover rounded-xl" />
            ) : (
              <img src={preview} alt="Preview" className="w-20 h-20 object-cover rounded-xl" />
            )}
            <button onClick={removeMedia} className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1">
              <X size={14} />
            </button>
          </div>
        </div>
      )}

      <form onSubmit={handleSend} className="shrink-0 px-3 sm:px-5 md:px-10 py-3 md:py-4 border-t border-[#E5ECEA] bg-white">
        {replyingTo && (
          <div className="mb-3 flex items-center gap-3 rounded-xl border border-[#DCE7E4] bg-[#F1F5F4] p-3">
            <div className="w-1 self-stretch rounded-full bg-[#087E78]" />
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <Reply size={14} className="text-[#087E78]" />
                <span className="text-xs font-semibold text-[#087E78]">
                  Replying to {getReplySenderName(replyingTo)}
                </span>
              </div>
              <p className="text-sm text-[#526B68] truncate">
                {getReplyText(replyingTo)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setReplyingTo(null)}
              className="w-8 h-8 flex items-center justify-center text-[#82918F] hover:text-red-500"
            >
              <X size={18} />
            </button>
          </div>
        )}
        <div className="flex items-center gap-2 md:gap-3">
          <input
            type="file"
            ref={fileRef}
            onChange={handleMedia}
            accept="image/*,video/*"
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="shrink-0 text-[#82918F] hover:text-[#087E78]"
          >
            <Paperclip size={22} />
          </button>
          <div className="flex-1 min-w-0 bg-[#F1F5F4] border border-[#DCE7E4] rounded-xl flex items-center px-3 relative">
            {showEmojiPicker && (
              <div className="absolute bottom-full right-0 mb-3 z-50 shadow-2xl">
                <EmojiPicker
                  onEmojiClick={(emoji) =>
                    setText((value) => value + emoji.emoji)
                  }
                  theme="light"
                  width="320px"
                  height="350px"
                />
              </div>
            )}
            <input
              ref={inputRef}
              value={text}
              onChange={handleTextChange}
              placeholder="Write a message..."
              className="flex-1 min-w-0 bg-transparent py-3 outline-none text-sm text-[#263D3D] placeholder:text-[#91A09E]"
            />
            <button
              type="button"
              onClick={() => setShowEmojiPicker((value) => !value)}
              className="shrink-0 text-[#91A09E] hover:text-[#087E78]"
            >
              <Smile size={21} />
            </button>
          </div>
          <button
            type="submit"
            disabled={sending || (!text.trim() && !media)}
            className="w-11 h-11 shrink-0 rounded-xl bg-[#087E78] hover:bg-[#066B66] text-white disabled:opacity-40 flex items-center justify-center"
          >
            <Send size={19} />
          </button>
        </div>
      </form>

      {showDeleteModal && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-[#102D2D]/55 backdrop-blur-sm p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget && !deletingId) {
              setShowDeleteModal(false);
              setMessageToDelete(null);
            }
          }}
        >
          <div className="w-full max-w-[380px] rounded-2xl border border-[#DCE7E4] bg-white p-6 shadow-2xl">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-red-50">
              <Trash2 size={25} className="text-red-500" />
            </div>
            <h2 className="text-center text-xl font-bold text-[#183536]">
              Delete message?
            </h2>
            <p className="mt-2 text-center text-sm text-[#82918F]">
              Are you sure you want to delete this message? This action cannot be undone.
            </p>
            <div className="mt-6 flex gap-3">
              <button
                disabled={deletingId !== null}
                onClick={() => {
                  setShowDeleteModal(false);
                  setMessageToDelete(null);
                }}
                className="h-11 flex-1 rounded-xl border border-[#DCE7E4] bg-[#F1F5F4] text-sm font-semibold text-[#405755]"
              >
                Cancel
              </button>
              <button
                disabled={deletingId !== null}
                onClick={handleDeleteMessage}
                className="h-11 flex-1 flex items-center justify-center gap-2 rounded-xl bg-red-500 text-sm font-semibold text-white hover:bg-red-600 disabled:opacity-60"
              >
                {deletingId ? "Deleting..." : (
                  <>
                    <Trash2 size={16} /> Delete
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default ChatWindow;
