import { useEffect, useMemo, useRef, useState } from "react";
import axios from "axios";
import ProfilePanel from "../components/ProfilePanel";
import BottomNav from "../components/BottomNav";

const API_URL = import.meta.env.VITE_CHAT_API_URL || "http://localhost:8001";

const chatApi = axios.create({
  baseURL: API_URL,
});


chatApi.interceptors.request.use((config) => {
  const token = localStorage.getItem("access_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

function extractError(error) {
  const detail = error?.response?.data?.detail;

  if (Array.isArray(detail)) {
    return detail.map((item) => item?.msg).filter(Boolean).join(", ") || "Something went wrong";
  }

  if (typeof detail === "string") {
    return detail;
  }

  return error?.response?.data?.message || "Something went wrong";
}

function formatTime(ts) {
  if (!ts) return "";
  const d = new Date(ts);
  if (Number.isNaN(d.getTime())) return "";

  const now = new Date();
  const diff = now - d;
  if (diff < 86400000) return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  if (diff < 604800000) return d.toLocaleDateString([], { weekday: "short" });
  return d.toLocaleDateString([], { day: "numeric", month: "short" });
}

function getContactDisplayName(contact) {
  return contact?.label || contact?.user?.username || contact?.user?.phone || "Unknown";
}

function buildContactsMap(contacts) {
  const map = new Map();

  contacts.forEach((contact) => {
    const userId = contact?.user?.id;

    if (userId != null) {
      map.set(userId, contact);
    }
  });

  return map;
}

function getOtherChatMemberId(chat, currentUserId) {
  const members = Array.isArray(chat?.members)
    ? chat.members
    : [];

  return (
    members.find((id) => String(id) !== String(currentUserId)) ??
    null
  );
}

function getChatAvatar(
  chat,
  currentUserId,
  contactsByUserId
) {
  if (!chat) return null;

  if (chat.type === "group") {
    return null;
  }

  const otherId = getOtherChatMemberId(
    chat,
    currentUserId
  );

  const contact =
    otherId != null
      ? contactsByUserId.get(otherId)
      : null;

  return contact?.user?.avatar_url || null;
}

function getSenderAvatar(
  senderId,
  contactsByUserId
) {
  const contact =
    contactsByUserId.get(senderId);

  return contact?.user?.avatar_url || null;
}

function getChatDisplayName(
  chat,
  currentUserId,
  contactsByUserId
) {
  if (!chat || !chat.members) {
  return "Private Chat";
}

  if (chat.name) {
    return chat.name;
  }

  if (chat.type === "group") {
    return "Group Chat";
  }

  const otherId = getOtherChatMemberId(
    chat,
    currentUserId
  );

  const contact =
    otherId != null
      ? contactsByUserId.get(otherId)
      : null;

  if (contact) {
    return (
      contact.label ||
      contact.user?.username ||
      contact.user?.phone ||
      "Private Chat"
    );
  }

  return "Private Chat";
}

function getChatSubtitle(chat) {
  if (!chat) return "";
  if (chat.last_message) return chat.last_message;
  return chat.type === "group" ? "Group chat" : "Private chat";
}

function Avatar({ name = "?", avatar = null, isGroup = false, size = "md" }) {
  const initials = (name || "?").slice(0, 2).toUpperCase();

  const sizes = {
    sm: "w-8 h-8 text-[11px]",
    md: "w-11 h-11 text-sm",
    lg: "w-12 h-12 text-base",
  };

  const colors = [
    "from-violet-600 to-violet-800",
    "from-blue-600 to-blue-800",
    "from-emerald-600 to-emerald-800",
    "from-rose-600 to-rose-800",
    "from-amber-600 to-amber-800",
  ];

  const color = colors[(name?.charCodeAt?.(0) || 0) % colors.length];

  return (
    <div className={`${sizes[size]} rounded-full bg-gradient-to-br ${color} flex items-center justify-center font-bold text-white flex-shrink-0 relative overflow-hidden`}>
      {avatar ? (
        <img src={avatar} alt={name} className="w-full h-full object-cover" />
      ) : (
        initials
      )}
      {isGroup && (
        <span className="absolute -bottom-0.5 -right-0.5 w-4 h-4 bg-[#17212b] rounded-full flex items-center justify-center border border-violet-500/30" />
      )}
    </div>
  );
}

function SearchIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="11" cy="11" r="8" />
      <line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
  );
}

function EditIcon() {
  return (
    <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7" />
      <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" />
    </svg>
  );
}

function XIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

function SendIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="22" y1="2" x2="11" y2="13" />
      <polygon points="22 2 15 22 11 13 2 9 22 2" />
    </svg>
  );
}

function PersonIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  );
}

function GroupIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75" />
    </svg>
  );
}

function BackIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="15 18 9 12 15 6" />
    </svg>
  );
}

function DotBackground() {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      <svg width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern id="dots" x="0" y="0" width="40" height="40" patternUnits="userSpaceOnUse">
            <circle cx="20" cy="20" r="1.2" fill="#7c3aed" opacity="0.18" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#dots)" />
      </svg>
    </div>
  );
}

function CreateModal({ contacts, onClose, onCreate }) {
  const [step, setStep] = useState("type");
  const [selectedContact, setSelectedContact] = useState(null);
  const [groupName, setGroupName] = useState("");
  const [selectedMembers, setSelectedMembers] = useState([]);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");

  const handleCreatePrivate = async () => {
    if (!selectedContact) return;
    setCreating(true);
    setError("");

    try {
      const { data } = await chatApi.post("/api/v1/chat/", {
        type: "private",
        member_ids: [selectedContact.user.id],
      });
      onCreate(data);
      onClose();
    } catch (e) {
      setError(extractError(e));
    } finally {
      setCreating(false);
    }
  };

  const handleCreateGroup = async () => {
    if (!groupName.trim() || selectedMembers.length < 2) return;
    setCreating(true);
    setError("");

    try {
      const { data } = await chatApi.post("/api/v1/chat/", {
        type: "group",
        name: groupName,
        member_ids: selectedMembers.map((m) => m.user.id),
      });
      onCreate(data);
      onClose();
    } catch (e) {
      setError(extractError(e));
    } finally {
      setCreating(false);
    }
  };

  const toggleMember = (contact) => {
    setSelectedMembers((prev) =>
      prev.some((m) => m.id === contact.id)
        ? prev.filter((m) => m.id !== contact.id)
        : [...prev, contact]
    );
  };

  return (
    <div className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm flex items-end justify-center sm:items-center">
      <div className="w-full max-w-md bg-[#1c1c2e] border border-white/5 rounded-t-2xl sm:rounded-2xl shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 pt-5 pb-3">
          <h2 className="text-white font-semibold text-base">
            {step === "type" ? "New Chat" : step === "private" ? "New Private Chat" : "New Group"}
          </h2>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-300">
            <XIcon />
          </button>
        </div>

        {error && (
          <div className="mx-6 mb-3 px-4 py-2.5 bg-red-500/10 border border-red-500/20 rounded-xl text-red-400 text-xs">
            {error}
          </div>
        )}

        {step === "type" && (
          <div className="px-6 pb-6 space-y-3 mt-2">
            <button
              onClick={() => setStep("private")}
              className="w-full flex items-center gap-4 p-4 bg-white/5 hover:bg-violet-600/10 border border-white/5 hover:border-violet-500/30 rounded-xl transition-all"
            >
              <div className="w-10 h-10 rounded-full bg-violet-600/20 flex items-center justify-center text-violet-400">
                <PersonIcon />
              </div>
              <div className="text-left">
                <p className="text-white text-sm font-medium">Private Chat</p>
                <p className="text-gray-500 text-xs">Message one person</p>
              </div>
            </button>

            <button
              onClick={() => setStep("group")}
              className="w-full flex items-center gap-4 p-4 bg-white/5 hover:bg-violet-600/10 border border-white/5 hover:border-violet-500/30 rounded-xl transition-all"
            >
              <div className="w-10 h-10 rounded-full bg-violet-600/20 flex items-center justify-center text-violet-400">
                <GroupIcon />
              </div>
              <div className="text-left">
                <p className="text-white text-sm font-medium">Group Chat</p>
                <p className="text-gray-500 text-xs">Create a group with multiple people</p>
              </div>
            </button>
          </div>
        )}

        {step === "private" && (
          <div className="pb-6">
            <p className="text-gray-500 text-xs px-6 mb-2">Select a contact</p>
            <div className="max-h-64 overflow-y-auto">
              {contacts.length === 0 ? (
                <p className="text-gray-600 text-xs text-center py-8">No contacts yet.</p>
              ) : (
                contacts.map((c) => {
                  const displayName = getContactDisplayName(c);
                  const subtitle = c.label ? (c.user?.username ? `@${c.user.username}` : c.user?.phone) : c.user?.phone;

                  return (
                    <button
                      key={c.id}
                      onClick={() => setSelectedContact(c)}
                      className={`w-full flex items-center gap-3 px-6 py-3 transition-all ${selectedContact?.id === c.id ? "bg-violet-600/20" : "hover:bg-white/5"}`}
                    >
                      <Avatar
                        name={displayName}
                        avatar={c.user?.avatar_url}
                        size="md"
                      />
                      <div className="flex-1 text-left min-w-0">
                        <p className="text-white text-sm truncate">{displayName}</p>
                        {subtitle && <p className="text-gray-500 text-xs truncate">{subtitle}</p>}
                      </div>
                      {selectedContact?.id === c.id && (
                        <span className="text-violet-400 flex-shrink-0">
                          <CheckIcon />
                        </span>
                      )}
                    </button>
                  );
                })
              )}
            </div>
            <div className="px-6 mt-3">
              <button
                onClick={handleCreatePrivate}
                disabled={!selectedContact || creating}
                className="w-full bg-violet-600 hover:bg-violet-500 disabled:opacity-40 text-white font-semibold py-3 rounded-xl text-sm transition-all"
              >
                {creating ? "Creating…" : "Start Chat"}
              </button>
            </div>
          </div>
        )}

        {step === "group" && (
          <div className="pb-6">
            <div className="px-6 mb-3">
              <div className="relative">
                <label className="absolute -top-2.5 left-3 text-xs text-violet-400 bg-[#1c1c2e] px-1 font-medium">Group name</label>
                <input
                  value={groupName}
                  onChange={(e) => setGroupName(e.target.value)}
                  placeholder="e.g. Friends…"
                  className="w-full bg-transparent border border-gray-600 focus:border-violet-500 rounded-xl px-4 py-3 text-white text-sm outline-none transition-all"
                />
              </div>

              {selectedMembers.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-3">
                  {selectedMembers.map((m) => (
                    <span key={m.id} className="flex items-center gap-1 px-2.5 py-1 bg-violet-600/20 border border-violet-500/30 rounded-full text-violet-300 text-xs font-medium">
                      {getContactDisplayName(m)}
                      <button onClick={() => toggleMember(m)} className="ml-0.5 leading-none">×</button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="max-h-48 overflow-y-auto">
              {contacts.map((c) => {
                const sel = selectedMembers.some((m) => m.id === c.id);
                const displayName = getContactDisplayName(c);
                const subtitle = c.label ? (c.user?.username ? `@${c.user.username}` : c.user?.phone) : c.user?.phone;

                return (
                  <button
                    key={c.id}
                    onClick={() => toggleMember(c)}
                    className={`w-full flex items-center gap-3 px-6 py-3 transition-all ${sel ? "bg-violet-600/20" : "hover:bg-white/5"}`}
                  >
                    <Avatar
                      name={displayName}
                      avatar={c.user?.avatar_url}
                      size="md"
                    />
                    <div className="flex-1 text-left min-w-0">
                      <p className="text-white text-sm truncate">{displayName}</p>
                      {subtitle && <p className="text-gray-500 text-xs truncate">{subtitle}</p>}
                    </div>
                    <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all flex-shrink-0 ${sel ? "bg-violet-600 border-violet-600" : "border-gray-600"}`}>
                      {sel && <span className="text-white"><CheckIcon /></span>}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="px-6 mt-3">
              <button
                onClick={handleCreateGroup}
                disabled={!groupName.trim() || selectedMembers.length < 2 || creating}
                className="w-full bg-violet-600 hover:bg-violet-500 disabled:opacity-40 text-white font-semibold py-3 rounded-xl text-sm transition-all"
              >
                {creating ? "Creating…" : `Create Group${selectedMembers.length > 0 ? ` (${selectedMembers.length})` : ""}`}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function ChatWindow({
  chat,
  currentUserId,
  contactsByUserId,
  setChats,
  messages,
  setMessages,
  onBack,
}) {
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [deleting, setDeleting] = useState(false);

  const bottomRef = useRef(null);
  const textareaRef = useRef(null);
  const wsRef = useRef(null);


  useEffect(() => {
  if (!chat?.id) return;

  const token = localStorage.getItem("access_token");

  if (!token) return;

  const ws = new WebSocket(
    `ws://localhost:8001/ws/chat/${chat.id}?token=${token}`
  );

  wsRef.current = ws;

  ws.onopen = () => {
    console.log("CHAT WS CONNECTED:", chat.id);
  };

  ws.onmessage = (event) => {
    try {
      const payload = JSON.parse(event.data);

      console.log("CHAT WS:", payload);

      // =========================
      // NEW MESSAGE
      // =========================

      if (
        payload.type === "new_message" &&
        payload.data
      ) {
        const msg = payload.data;

        setMessages((prev) => {
          const exists = prev.some(
            (m) => String(m.id) === String(msg.id)
          );

          if (exists) return prev;

          return [...prev, msg];
        });

        setChats((prev) =>
          prev.map((c) => {
            if (String(c.id) !== String(msg.chat_id)) {
              return c;
            }

            const isMine =
              String(msg.sender_id) ===
              String(currentUserId);

            return {
              ...c,
              last_message: msg.content,
              last_message_at: msg.created_at,
              unread_count: isMine
                ? c.unread_count
                : 0,
            };
          })
        );
      }

      // =========================
      // TYPING
      // =========================

        if (
          payload.type === "typing" &&
          payload.data
        ) {
          console.log("typing:", payload.data);
        }

        // =========================
        // READ
        // =========================

        if (
          payload.type === "message_read" &&
          payload.data
        ) {
          console.log("message read:", payload.data);
        }
      } catch (e) {
        console.error(e);
      }
    };

    ws.onerror = (e) => {
      console.error("CHAT WS ERROR", e);
    };

    ws.onclose = () => {
      console.log("CHAT WS CLOSED");
    };

    return () => {
      if (
        ws.readyState === WebSocket.OPEN ||
        ws.readyState === WebSocket.CONNECTING
      ) {
        ws.close();
      }
    };
  }, [chat?.id, currentUserId]);


  useEffect(() => {
    if (!chat?.id) return;

    let alive = true;

    const loadMessages = async () => {
      try {
        setLoading(true);
        setError("");

        const { data } = await chatApi.get(`/api/v1/chat/${chat.id}/history`);
        const list = Array.isArray(data) ? data : data?.messages || [];

        if (!alive) return;

        setMessages((prev) => {

  const history = list
    .filter((m) => !m?.is_deleted)
    .map((m) => ({
      ...m,
      id: String(m.id),
    }));

  const map = new Map();

  [...prev, ...history].forEach((m) => {
    map.set(String(m.id), m);
  });

  return Array.from(map.values());
});
    list.forEach((msg) => {

  if (
    String(msg.sender_id) !== String(currentUserId) &&
    wsRef.current &&
    wsRef.current.readyState === WebSocket.OPEN
  ) {

    wsRef.current.send(
      JSON.stringify({
        type: "message_read",
        data: {
          message_id: msg.id,
        },
      })
    );
  }
});

        setChats?.((prev) =>
  prev.map((c) =>
    String(c.id) === String(chat.id)
      ? { ...c, unread_count: 0 }
      : c
  )
);
      } catch (e) {
        if (!alive) return;
        setError(extractError(e));
        setMessages([]);
      } finally {
        if (alive) setLoading(false);
      }
    };

    loadMessages();

    return () => {
      alive = false;
    };
  }, [chat?.id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);



const handleSend = async () => {
  const content = input.trim();

  if (!content || sending) return;

  try {
    setSending(true);

    await chatApi.post(
      `/api/v1/chat/${chat.id}/messages`,
      {
        content,
      }
    );

    setError("");

    setInput("");

    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }

  } catch (e) {

    console.error(e);

    if (e?.response) {
      setError(extractError(e));
    }

  } finally {
    setSending(false);
  }
};

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleDeleteChat = async () => {
    if (!chat?.id || deleting) return;

    const confirmed = window.confirm("Delete this chat?");
    if (!confirmed) return;

    try {
      setDeleting(true);
      setError("");

      await chatApi.delete(`/api/v1/chat/${chat.id}`);

      window.location.reload();
    } catch (e) {
      setError(extractError(e));
    } finally {
      setDeleting(false);
    }
  };

  if (!chat) return null;

  return (
  <div className="flex flex-col h-full min-h-0 overflow-hidden relative">

      {/* Header */}
      <div className="flex items-center gap-3 px-5 py-3.5 border-b border-white/5 bg-[#1c1c2e]/60 backdrop-blur-sm flex-shrink-0 z-10">
        <button
          onClick={onBack}
          className="text-gray-500 hover:text-gray-300 transition-colors md:hidden"
        >
          <BackIcon />
        </button>

        <Avatar
          name={getChatDisplayName(chat, currentUserId, contactsByUserId)}
          avatar={getChatAvatar(chat, currentUserId, contactsByUserId)}
          isGroup={chat.type === "group"}
          size="lg"
        />

        <div className="flex-1 min-w-0">
          <p className="text-white font-semibold text-sm truncate">
            {getChatDisplayName(chat, currentUserId, contactsByUserId)}
          </p>
          <p className="text-gray-500 text-xs">
            {chat.type === "group" ? "group" : "private chat"}
          </p>
        </div>

        <button
          onClick={handleDeleteChat}
          disabled={deleting}
          className="px-3 py-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 text-red-400 text-xs font-medium transition-all disabled:opacity-50"
        >
          {deleting ? "Deleting..." : "Delete"}
        </button>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden px-4 md:px-6 py-4 pb-4 space-y-2">

        {loading ? (
          <div className="flex justify-center mt-10">
            <div className="w-6 h-6 rounded-full border-2 border-violet-500 border-t-transparent animate-spin" />
          </div>
        ) : messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full gap-2 opacity-50">
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#7c3aed" strokeWidth="1.2">
              <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z" />
            </svg>
            <p className="text-gray-500 text-sm">No messages yet. Say hi!</p>
          </div>
        ) : (
          messages.map((msg) => {
            // FIX: String() comparison prevents type mismatch (string vs number)
            const isMine = String(msg.sender_id) === String(currentUserId);
            console.log("[msg]", msg.id, "sender_id:", msg.sender_id, "currentUserId:", currentUserId, "isMine:", isMine);

            return (
              <div
                key={msg.id}
                className={`flex ${isMine ? "justify-end" : "justify-start"}`}
              >
                <div
  className={`flex items-end gap-2 max-w-full ${
    isMine ? "flex-row-reverse" : "flex-row"
  }`}
>
                  {!isMine && (
                    <Avatar
                      name="User"
                      avatar={getSenderAvatar(msg.sender_id, contactsByUserId)}
                      size="sm"
                    />
                  )}

                  <div
                  className={`w-fit max-w-[100%] md:max-w-[100%] min-w-[100px] break-words whitespace-pre-wrap [overflow-wrap:anywhere] px-4 py-2.5 rounded-2xl text-sm leading-relaxed ${                      isMine
                        ? "bg-violet-600 text-white rounded-br-sm"
                        : "bg-[#2a2a3e] text-gray-100 rounded-bl-sm border border-white/5"
                    }`}
                  >
                   <p className="whitespace-pre-wrap break-words [overflow-wrap:anywhere]">
  {msg.content}
</p>

                    <p
                      className={`text-[10px] mt-1 ${
                        isMine ? "text-violet-300/70 text-right" : "text-gray-500"
                      }`}
                    >
                      {formatTime(msg.created_at)}
                    </p>
                  </div>
                </div>
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      {error && (
        <div className="px-4 pb-2 text-red-400 text-xs flex-shrink-0">
          {error}
        </div>
      )}

      {/* Input bar<div className="px-4 py-3 border-t border-white/5 bg-[#1c1c2e]/95 backdrop-blur-sm flex-shrink-0  bottom-0 z-[400]"> — flex-shrink-0 keeps it always visible at bottom */}
      
        <div className="flex items-end gap-2 bg-[#111827] mb-18 ml-2 mr-6 border border-white/10 rounded-2xl px-4 py-3 min-h-[56px] w-full">
          <textarea
            ref={textareaRef}
            value={input}
            onChange={(e) => {
              setInput(e.target.value);

              if (
  wsRef.current &&
  wsRef.current.readyState === WebSocket.OPEN
) {
  wsRef.current.send(
    JSON.stringify({
      type: "typing",
      data: {
        is_typing: true,
      },
    })
  );
}
            }}
            onKeyDown={handleKeyDown}
            placeholder="Write a message…"
            rows={1}
          className="flex-1 w-full bg-transparent text-white text-base placeholder:text-gray-500 outline-none resize-none max-h-32 leading-relaxed min-h-[24px] overflow-y-auto"            style={{ height: "auto", width: "100%" }}
            onInput={(e) => {
              e.target.style.height = "auto";
              e.target.style.height = `${e.target.scrollHeight}px`;
            }}
          />
          <button
            onClick={handleSend}
            disabled={!input.trim() || sending}
            className="w-8 h-8 rounded-full bg-violet-600 hover:bg-violet-500 disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center text-white transition-all flex-shrink-0 mb-0.5"
          >
            <SendIcon />
          </button>
        </div>
      </div>
    //  </div>
  );
}

export default function ChatsPage() {
  const token = localStorage.getItem("access_token");

let currentUserId = null;

try {
  if (token) {
    const payload = JSON.parse(atob(token.split(".")[1]));

    currentUserId =
      payload.sub ||
      payload.user_id ||
      payload.id;
  }
} catch (e) {
  console.error("Failed to parse token", e);
}
  console.log("[ChatsPage] currentUserId from localStorage:", currentUserId);

  const [chats, setChats] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [activeChat, setActiveChat] = useState(null);
  const [messages, setMessages] = useState([]);  
  const [showModal, setShowModal] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [toast, setToast] = useState(null);

useEffect(() => {

  const interval = setInterval(async () => {

    try {

      const res = await chatApi.get(
        "/api/v1/chat/"
      );

      const chatsList = Array.isArray(res.data)
        ? res.data
        : [];

      setChats(chatsList);

    } catch (e) {

      console.error(e);
    }

  }, 1000);

  return () => clearInterval(interval);

}, []);


  const contactsByUserId = useMemo(
    () => buildContactsMap(contacts),
    [contacts]
  );

  useEffect(() => {
  setMessages([]);
}, [activeChat?.id]);

useEffect(() => {

  if (!activeChat) return;

  const updated = chats.find(
    (c) =>
      String(c.id) === String(activeChat.id)
  );

  if (updated && updated !== activeChat) {
    setActiveChat(updated);
  }

}, [chats]);


  const showToast = (msg, type = "success") => {
    setToast({ msg, type });
    window.clearTimeout(showToast._t);
    showToast._t = window.setTimeout(() => setToast(null), 3000);
  };

  useEffect(() => {
    let alive = true;

    const loadData = async () => {
      try {
        setLoading(true);

        const [chatsRes, contactsRes] = await Promise.all([
          chatApi.get("/api/v1/chat/"),
          chatApi.get("/api/v1/contacts/"),
        ]);

        const chatsList = Array.isArray(chatsRes.data)
          ? chatsRes.data
          : chatsRes.data?.chats || [];

        const contactsList = Array.isArray(contactsRes.data)
          ? contactsRes.data
          : contactsRes.data?.contacts || [];

        if (!alive) return;

        setChats(chatsList);
        setContacts(contactsList);
      } catch (e) {
        if (!alive) return;
        showToast(extractError(e), "error");
      } finally {
        if (alive) setLoading(false);
      }
    };

    loadData();

    return () => {
      alive = false;
    };
  }, []);


 


  const filteredChats = useMemo(() => {
    return chats.filter((chat) => {
      const otherId = getOtherChatMemberId(chat, currentUserId);

      const contact =
        otherId != null
          ? contactsByUserId.get(otherId)
          : null;

      const name = (
        contact?.label ||
        contact?.user?.username ||
        contact?.user?.phone ||
        getChatDisplayName(chat, currentUserId, contactsByUserId)
      ).toLowerCase();

      return name.includes(search.toLowerCase());
    });
  }, [chats, search, currentUserId, contactsByUserId]);

  const handleChatCreated = async (createdChat) => {

  try {

    const res = await chatApi.get(
      "/api/v1/chat/"
    );

    const chatsList = Array.isArray(res.data)
      ? res.data
      : [];

    setChats(chatsList);

    const fullChat = chatsList.find(
      (c) =>
        String(c.id) === String(createdChat.id)
    );

    if (fullChat) {
      setActiveChat(fullChat);
    }

    setMessages([]);

  } catch (e) {

    console.error(e);
  }
};

  return (
    <div className="flex h-[100dvh] bg-[#17212b] overflow-hidden">
      {toast && (
        <div
          className={`fixed top-4 left-1/2 -translate-x-1/2 z-50 px-5 py-2.5 rounded-xl text-sm font-medium shadow-xl ${
            toast.type === "error"
              ? "bg-red-500/20 border border-red-500/30 text-red-300"
              : "bg-violet-500/20 border border-violet-500/30 text-violet-300"
          }`}
        >
          {toast.msg}
        </div>
      )}

      {/* Sidebar */}
      <div
        className={`flex-shrink-0 w-80 xl:w-96 flex flex-col border-r border-white/5 bg-[#17212b] ${
          activeChat ? "hidden md:flex" : "flex"
        }`}
      >
        <div className="px-4 pt-5 pb-3 flex-shrink-0">
          <div className="flex items-center justify-between mb-4">
            <h1 className="text-white text-lg font-bold tracking-tight">Chats</h1>
            <button
              onClick={() => setShowModal(true)}
              className="w-8 h-8 rounded-full bg-violet-600 hover:bg-violet-500 flex items-center justify-center text-white transition-all shadow-lg shadow-violet-900/40"
            >
              <EditIcon />
            </button>
          </div>

          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">
              <SearchIcon />
            </span>
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search…"
              className="w-full bg-[#1c1c2e] border border-white/5 rounded-xl pl-9 pr-4 py-2 text-white text-sm placeholder-gray-600 outline-none focus:border-violet-500/50 transition-all"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {loading ? (
            <div className="flex justify-center mt-10">
              <div className="w-6 h-6 rounded-full border-2 border-violet-500 border-t-transparent animate-spin" />
            </div>
          ) : filteredChats.length === 0 ? (
            <div className="flex flex-col items-center mt-16 gap-2 px-8 text-center">
              <div className="w-12 h-12 rounded-full bg-violet-600/10 flex items-center justify-center">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#7c3aed" strokeWidth="1.5">
                  <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z" />
                </svg>
              </div>
              <p className="text-gray-500 text-xs">{search ? "No chats found." : "No chats yet."}</p>
            </div>
          ) : (
            filteredChats.map((chat) => (
              <button
                key={chat.id}
                onClick={() => setActiveChat(chat)}
                
                className={`w-full flex items-center gap-3 px-4 py-3 transition-colors text-left ${
                  activeChat?.id === chat.id
                    ? "bg-violet-600/15 border-r-2 border-violet-500"
                    : "hover:bg-white/3"
                }`}
              >
                <Avatar
                  name={getChatDisplayName(chat, currentUserId, contactsByUserId)}
                  avatar={getChatAvatar(chat, currentUserId, contactsByUserId)}
                  isGroup={chat.type === "group"}
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <p className="text-white text-sm font-semibold truncate">
                      {getChatDisplayName(chat, currentUserId, contactsByUserId)}
                    </p>
                    {chat.last_message_at && (
                      <span className="text-gray-600 text-[11px] flex-shrink-0 ml-2">
                        {formatTime(chat.last_message_at)}
                      </span>
                    )}
                  </div>
                  <p className="text-gray-500 text-xs truncate mt-0.5">{getChatSubtitle(chat)}</p>
                </div>
                {chat.unread_count > 0 && (
                  <span className="flex-shrink-0 min-w-5 h-5 px-1 rounded-full bg-violet-600 flex items-center justify-center text-white text-[10px] font-bold">
                    {chat.unread_count > 9 ? "9+" : chat.unread_count}
                  </span>
                )}
              </button>
            ))
          )}
        </div>

        <div className="flex-shrink-0">
          <BottomNav onProfileClick={() => setShowProfile((v) => !v)} />
        </div>
      </div>

<div
  className={`flex-1 flex flex-col relative min-h-0 h-[100dvh] overflow-hidden ${    
          !activeChat ? "hidden md:flex" : "flex"
        }`}
      >
        {activeChat ? (
          <ChatWindow
  chat={activeChat}
  currentUserId={currentUserId}
  contactsByUserId={contactsByUserId}
  setChats={setChats}
  messages={messages}
  setMessages={setMessages}
  onBack={() => setActiveChat(null)}
/>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center relative">
            <DotBackground />
            <div className="relative z-10 flex flex-col items-center gap-3 text-center">
              <div className="w-20 h-20 rounded-full bg-violet-600/10 border border-violet-500/20 flex items-center justify-center">
                <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="#7c3aed" strokeWidth="1.2">
                  <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z" />
                </svg>
              </div>
              <p className="text-white/80 text-base font-medium">Select a chat to start messaging</p>
              <p className="text-gray-600 text-sm">or create a new one with the pencil icon</p>
            </div>
          </div>
        )}
      </div>

      {showProfile && (
        <div className="flex-shrink-0 w-72 xl:w-80 border-l border-white/5">
          <ProfilePanel onClose={() => setShowProfile(false)} />
        </div>
      )}

      {showModal && (
        <CreateModal
          contacts={contacts}
          onClose={() => setShowModal(false)}
          onCreate={handleChatCreated}
        />
      )}
    </div>
  );
}