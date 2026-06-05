import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import axios from "axios";
import ProfilePanel from "../components/ProfilePanel";
import BottomNav from "../components/BottomNav";

// ─── API / WS ─────────────────────────────────────────────────────────────────
const _CHAT_ORIGIN = (import.meta.env.VITE_CHAT_API_URL || "http://localhost:8001").replace(/\/$/, "");
const API_URL = `${_CHAT_ORIGIN}/chat`;
const WS_BASE = _CHAT_ORIGIN.replace(/^http/, "ws");

const chatApi = axios.create({ baseURL: API_URL });
chatApi.interceptors.request.use((config) => {
  const token = localStorage.getItem("access_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// ─── Theme ────────────────────────────────────────────────────────────────────
function useTheme() {
  const [dark, setDark] = useState(() => (localStorage.getItem("tm_theme") ?? "light") === "dark");
  const toggle = () => setDark((d) => { localStorage.setItem("tm_theme", d ? "light" : "dark"); return !d; });
  return [dark, toggle];
}

function getTheme(dark) {
  return {
    dark,
    bg:           dark ? "#071922"               : "#f0f4f5",
    sidebar:      dark ? "#0c2233"               : "#ffffff",
    chat:         dark ? "#071922"               : "#f7fafa",
    chatBg:       dark ? "#0a2130"               : "#ffffff",
    border:       dark ? "rgba(95,149,152,0.18)" : "rgba(29,84,109,0.11)",
    text:         dark ? "#e8f4f5"               : "#061E29",
    textSub:      dark ? "#8ab8bc"               : "#1D546D",
    textMuted:    dark ? "rgba(180,215,218,0.45)": "rgba(6,30,41,0.38)",
    accent:       dark ? "#5F9598"               : "#1D546D",
    accentLight:  dark ? "#8dcdd0"               : "#2a7a7d",
    accentSoft:   dark ? "rgba(95,149,152,0.1)"  : "rgba(29,84,109,0.07)",
    accentBorder: dark ? "rgba(95,149,152,0.25)" : "rgba(29,84,109,0.16)",
    cta:          dark ? "#1D546D"               : "#1D546D",
    ctaHover:     dark ? "#5F9598"               : "#5F9598",
    inputBg:      dark ? "rgba(95,149,152,0.07)" : "rgba(29,84,109,0.05)",
    inputBorder:  dark ? "rgba(95,149,152,0.2)"  : "rgba(29,84,109,0.14)",
    inputFocus:   dark ? "#5F9598"               : "#1D546D",
    divider:      dark ? "rgba(95,149,152,0.12)" : "rgba(29,84,109,0.07)",
    shadow:       dark ? "0 24px 64px rgba(4,14,22,0.6)": "0 16px 48px rgba(29,84,109,0.09)",
    msgMine:      dark ? "#1D546D"               : "#1D546D",
    msgOther:     dark ? "#0f2d40"               : "#edf4f5",
    msgMineText:  "#F3F4F4",
    msgOtherText: dark ? "#e8f4f5"               : "#061E29",
    unreadBg:     dark ? "#5F9598"               : "#1D546D",
    activeRow:    dark ? "rgba(95,149,152,0.12)" : "rgba(29,84,109,0.07)",
    hoverRow:     dark ? "rgba(95,149,152,0.06)" : "rgba(29,84,109,0.04)",
    avatarPalettes: dark
      ? [["#1a5f6e","#0d3d4a"],["#1e6b6e","#124648"],["#17506b","#0c3347"],["#1d6358","#124039"],["#2a7a7d","#165254"]]
      : [["#1D546D","#245f7a"],["#2a7a7d","#1a5557"],["#1a5276","#1e3d6b"],["#2e6b5e","#235448"],["#5F9598","#4a8588"]],
  };
}

// ─── Helpers ──────────────────────────────────────────────────────────────────
function extractError(error) {
  const detail = error?.response?.data?.detail;
  if (Array.isArray(detail)) return detail.map((i) => i?.msg).filter(Boolean).join(", ") || "Something went wrong";
  if (typeof detail === "string") return detail;
  return error?.response?.data?.message || "Something went wrong";
}

function formatTime(ts) {
  if (!ts) return "";
  const d = new Date(ts);
  if (Number.isNaN(d.getTime())) return "";
  const diff = Date.now() - d;
  if (diff < 86_400_000) return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  if (diff < 604_800_000) return d.toLocaleDateString([], { weekday: "short" });
  return d.toLocaleDateString([], { day: "numeric", month: "short" });
}

function getContactDisplayName(c) { return c?.label || c?.user?.username || c?.user?.phone || "Unknown"; }

function buildContactsMap(contacts) {
  const map = new Map();
  contacts.forEach((c) => {
    if (c?.user?.id != null) {
      // Store under both String and Number keys so lookups always hit
      // regardless of whether the caller uses a string or number id
      map.set(String(c.user.id), c);
    }
  });
  return map;
}

function getOtherChatMemberId(chat, currentUserId) {
  if (!currentUserId) return null;
  const members = Array.isArray(chat?.members) ? chat.members : [];
  // currentUserId is always a String; compare as strings to avoid type mismatch
  const found = members.find((id) => String(id) !== String(currentUserId));
  return found != null ? String(found) : null;
}

function getChatAvatar(chat, currentUserId, byId) {
  if (!chat || chat.type === "group") return null;
  const otherId = getOtherChatMemberId(chat, currentUserId);
  if (otherId == null) return null;
  const contactAvatar = byId.get(otherId)?.user?.avatar_url;
  if (contactAvatar) return contactAvatar;
  const memberInfo = (chat.members_info || []).find((m) => String(m.id) === String(otherId));
  return memberInfo?.avatar_url || null;
}

function getSenderAvatar(senderId, byId) { return byId.get(String(senderId))?.user?.avatar_url || null; }

function getSenderName(senderId, byId, chat) {
  // Try contacts map first
  const contact = byId.get(String(senderId));
  if (contact) return contact.label || contact.user?.username || contact.user?.phone || "?";
  // Fall back to members_info on the chat object
  const info = (chat?.members_info || []).find((m) => String(m.id) === String(senderId));
  return info?.username || info?.phone || "?";
}

function getSenderAvatarFromChat(senderId, byId, chat) {
  const fromContacts = byId.get(String(senderId))?.user?.avatar_url;
  if (fromContacts) return fromContacts;
  const info = (chat?.members_info || []).find((m) => String(m.id) === String(senderId));
  return info?.avatar_url || null;
}

function getChatDisplayName(chat, currentUserId, byId) {
  if (!chat?.members) return "Private Chat";
  if (chat.name) return chat.name;
  if (chat.type === "group") return "Group Chat";
  const otherId = getOtherChatMemberId(chat, currentUserId);
  const contact = otherId != null ? byId.get(otherId) : null;
  if (contact) return contact.label || contact.user?.username || contact.user?.phone || "Private Chat";
  const memberInfo = otherId != null ? (chat.members_info || []).find((m) => String(m.id) === String(otherId)) : null;
  return memberInfo?.username || memberInfo?.phone || "Private Chat";
}

function getChatSubtitle(chat) {
  if (!chat) return "";
  if (chat.last_message) {
    const m = chat.last_message;
    if (m.startsWith("__img__") || isImageUrl(m)) return "📷 Photo";
    if (isFileUrl(m)) return "📎 File";
    return m;
  }
  return chat.type === "group" ? "Group chat" : "Private chat";
}

const IMAGE_EXTS = /\.(png|jpe?g|gif|webp|bmp|svg)(\?.*)?$/i;
const FILE_EXTS  = /\.(pdf|docx?|xlsx?|zip|txt|mp4|mov|mp3)(\?.*)?$/i;
// MinIO / S3 bucket paths that always serve images
const IMAGE_BUCKETS = /\/(chat-files|uploads|images|media|photos)\//i;

// Matches UUID-named files (no extension) from MinIO — e.g. /chat-files/995d1a97-cf1f-474f-b3fe-2e57...
const UUID_PATH = /\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isImageUrl(text) {
  if (!text) return false;
  if (text.startsWith("__img__")) return true;
  if (!text.startsWith("http")) return false;
  try {
    const u = new URL(text);
    if (IMAGE_EXTS.test(u.pathname)) return true;
    if (IMAGE_BUCKETS.test(u.pathname)) return true;
    if (UUID_PATH.test(u.pathname)) return true;   // ← catches your MinIO UUID URLs
    return false;
  } catch { return false; }
}

function getRawUrl(text) {
  let url = text?.startsWith("__img__") ? text.slice(7) : text;
  
  // Fix missing /api/v1/ in stored URLs
  if (url && url.includes("/upload/files/") && !url.includes("/api/v1/upload/")) {
    url = url.replace("/upload/files/", "/api/v1/upload/files/");
  }

  // Rewrite direct MinIO URLs to proxy
  if (url && url.includes("localhost:9000/chat-files/")) {
    const filename = url.split("/chat-files/").pop();
    return `${_CHAT_ORIGIN}/api/v1/upload/files/${filename}`;
  }
  
  return url;
}
function isFileUrl(text) {
  if (!text || !text.startsWith("http")) return false;
  try { return FILE_EXTS.test(new URL(text).pathname); } catch { return false; }
}
function getFileName(url) {
  try {
    const parts = new URL(url).pathname.split("/");
    return decodeURIComponent(parts[parts.length - 1]);
  } catch { return url; }
}

// ─── Icons ────────────────────────────────────────────────────────────────────
const SearchIcon  = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>;
const ComposeIcon = () => <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>;
const PencilIcon  = () => <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 013 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>;
const TrashIcon   = () => <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4a1 1 0 011-1h4a1 1 0 011 1v2"/></svg>;
const XIcon       = () => <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>;
const CheckIcon   = () => <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>;
const SendIcon    = () => <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>;
const AttachIcon  = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21.44 11.05l-9.19 9.19a6 6 0 01-8.49-8.49l9.19-9.19a4 4 0 015.66 5.66l-9.2 9.19a2 2 0 01-2.83-2.83l8.49-8.48"/></svg>;
const SparkleIcon = () => <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2l2.4 7.4H22l-6.2 4.5 2.4 7.4L12 17l-6.2 4.3 2.4-7.4L2 9.4h7.6z"/></svg>;
const BackIcon    = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="15 18 9 12 15 6"/></svg>;
const PersonIcon  = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>;
const GroupIcon    = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75"/></svg>;
const SettingsIcon = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z"/></svg>;
const CrownIcon    = () => <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" stroke="none"><path d="M12 2l2.5 6.5L21 7l-3.5 6 2.5 7H4l2.5-7L3 7l6.5 1.5z"/></svg>;
const UserPlusIcon = () => <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M16 21v-2a4 4 0 00-4-4H6a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="19" y1="8" x2="19" y2="14"/><line x1="22" y1="11" x2="16" y2="11"/></svg>;

// ─── Avatar ───────────────────────────────────────────────────────────────────
function Avatar({ name = "?", avatar = null, isGroup = false, size = 40, palettes }) {
  const initials = (name || "?").slice(0, 2).toUpperCase();
  const p = (palettes || [["#1D546D","#0e3347"]])[(name?.charCodeAt?.(0) || 0) % palettes.length];
  return (
    <div style={{
      width: size, height: size, borderRadius: "50%", flexShrink: 0,
      background: `linear-gradient(135deg, ${p[0]}, ${p[1]})`,
      display: "flex", alignItems: "center", justifyContent: "center",
      fontSize: size * 0.3, fontWeight: 700, color: "#F3F4F4",
      overflow: "hidden", position: "relative",
      boxShadow: `0 3px 10px ${p[0]}44`,
    }}>
      {avatar ? <img src={avatar} alt={name} style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : initials}
      {isGroup && (
        <div style={{
          position: "absolute", bottom: -1, right: -1,
          width: 13, height: 13, borderRadius: "50%",
          background: p[1], border: "2px solid currentColor",
        }} />
      )}
    </div>
  );
}

// ─── TextMe Logo ──────────────────────────────────────────────────────────────
function TextMeLogo({ t }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
      <svg width="26" height="26" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect width="32" height="32" rx="9" fill={t.cta}/>
        <path d="M6 9C6 7.895 6.895 7 8 7H24C25.105 7 26 7.895 26 9V20C26 21.105 25.105 22 24 22H18L13 26V22H8C6.895 22 6 21.105 6 20V9Z"
          fill="white" fillOpacity="0.92"/>
        <circle cx="12" cy="15" r="1.8" fill={t.cta}/>
        <circle cx="16" cy="15" r="1.8" fill={t.cta}/>
        <circle cx="20" cy="15" r="1.8" fill={t.cta}/>
      </svg>
      <span style={{ fontSize: "15px", fontWeight: 700, letterSpacing: "-0.3px", color: t.text }}>
        TextMe
      </span>
    </div>
  );
}

// ─── Create modal ─────────────────────────────────────────────────────────────
function CreateModal({ contacts, onClose, onCreate, t }) {
  const [step, setStep]               = useState("type");
  const [selectedContact, setSelected] = useState(null);
  const [groupName, setGroupName]     = useState("");
  const [selectedMembers, setMembers] = useState([]);
  const [creating, setCreating]       = useState(false);
  const [error, setError]             = useState("");
  const [focused, setFocused]         = useState("");

  const handleCreatePrivate = async () => {
    if (!selectedContact) return;
    const otherId = Number(selectedContact.user.id);
    if (!otherId) { setError("Invalid contact."); return; }
    setCreating(true); setError("");
    try {
      const { data } = await chatApi.post("/api/v1/chat/", { type: "private", member_ids: [otherId] });
      onCreate(data); onClose();
    } catch (e) { setError(extractError(e)); }
    finally { setCreating(false); }
  };

  const handleCreateGroup = async () => {
    if (!groupName.trim() || selectedMembers.length < 2) return;
    setCreating(true); setError("");
    try {
        // Coerce to Number and deduplicate — backend adds current user automatically
      const memberIds = [...new Set(
        selectedMembers
          .map((m) => Number(m.user.id))
          .filter(Boolean)
      )];
      if (memberIds.length < 2) { setError("Select at least 2 members."); setCreating(false); return; }
      const { data } = await chatApi.post("/api/v1/chat/", { type: "group", name: groupName, member_ids: memberIds });
      onCreate(data); onClose();
    } catch (e) { setError(extractError(e)); }
    finally { setCreating(false); }
  };

  const toggle = (c) => setMembers((p) => p.some((m) => m.id === c.id) ? p.filter((m) => m.id !== c.id) : [...p, c]);

  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 50, background: t.dark ? "rgba(4,14,22,0.7)" : "rgba(6,30,41,0.3)", backdropFilter: "blur(8px)", display: "flex", alignItems: "center", justifyContent: "center", padding: "20px", fontFamily: "'DM Sans','Helvetica Neue',sans-serif" }}>
      <div style={{ width: "100%", maxWidth: "380px", background: t.sidebar, border: `1px solid ${t.accentBorder}`, borderRadius: "20px", overflow: "hidden", boxShadow: t.shadow, animation: "fadeUp 0.2s ease" }}>
        <style>{`@keyframes fadeUp { from { opacity:0; transform:translateY(8px); } to { opacity:1; transform:translateY(0); } } @keyframes spin { to { transform:rotate(360deg); } }`}</style>

        {/* Header */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "20px 20px 16px" }}>
          <h2 style={{ margin: 0, fontSize: "15px", fontWeight: 700, color: t.text }}>
            {step === "type" ? "New Chat" : step === "private" ? "Private Chat" : "New Group"}
          </h2>
          <button onClick={onClose} style={{ background: "none", border: `1px solid ${t.border}`, width: 28, height: 28, borderRadius: "50%", cursor: "pointer", color: t.textMuted, display: "flex", alignItems: "center", justifyContent: "center", transition: "all 0.2s" }}
            onMouseEnter={e => { e.currentTarget.style.borderColor = t.accent; e.currentTarget.style.color = t.accent; }}
            onMouseLeave={e => { e.currentTarget.style.borderColor = t.border; e.currentTarget.style.color = t.textMuted; }}>
            <XIcon />
          </button>
        </div>

        {error && <div style={{ margin: "0 20px 12px", padding: "9px 14px", borderRadius: "10px", background: "rgba(229,115,115,0.1)", border: "1px solid rgba(229,115,115,0.2)", color: "#e57373", fontSize: "12px" }}>{error}</div>}

        {step === "type" && (
          <div style={{ padding: "0 20px 20px", display: "flex", flexDirection: "column", gap: "8px" }}>
            {[
              { key: "private", label: "Private Chat", sub: "Message one person", icon: <PersonIcon /> },
              { key: "group",   label: "Group Chat",   sub: "Create a group",     icon: <GroupIcon /> },
            ].map(({ key, label, sub, icon }) => (
              <button key={key} onClick={() => setStep(key)} style={{
                display: "flex", alignItems: "center", gap: "14px", padding: "14px 16px",
                background: t.accentSoft, border: `1px solid ${t.accentBorder}`, borderRadius: "14px",
                cursor: "pointer", transition: "all 0.2s", fontFamily: "inherit", textAlign: "left",
              }}
                onMouseEnter={e => e.currentTarget.style.background = t.dark ? "rgba(95,149,152,0.16)" : "rgba(29,84,109,0.1)"}
                onMouseLeave={e => e.currentTarget.style.background = t.accentSoft}
              >
                <div style={{ width: 36, height: 36, borderRadius: "10px", background: t.dark ? "rgba(95,149,152,0.15)" : "rgba(29,84,109,0.1)", display: "flex", alignItems: "center", justifyContent: "center", color: t.accent, flexShrink: 0 }}>{icon}</div>
                <div><p style={{ margin: 0, fontSize: "13px", fontWeight: 600, color: t.text }}>{label}</p><p style={{ margin: "2px 0 0", fontSize: "11px", color: t.textMuted }}>{sub}</p></div>
              </button>
            ))}
          </div>
        )}

        {step === "private" && (
          <div>
            <p style={{ margin: "0 20px 8px", fontSize: "10px", fontWeight: 700, letterSpacing: "0.07em", textTransform: "uppercase", color: t.accentLight }}>Select contact</p>
            <div style={{ maxHeight: "240px", overflowY: "auto" }}>
              {contacts.length === 0 ? <p style={{ padding: "24px", textAlign: "center", color: t.textMuted, fontSize: "13px" }}>No contacts yet.</p>
                : contacts.map((c) => {
                  const name = getContactDisplayName(c);
                  const isSelected = selectedContact?.id === c.id;
                  return (
                    <div key={c.id} onClick={() => setSelected(c)} style={{
                      display: "flex", alignItems: "center", gap: "11px", padding: "10px 20px",
                      cursor: "pointer", background: isSelected ? t.activeRow : "transparent", transition: "background 0.15s",
                    }}
                      onMouseEnter={e => { if (!isSelected) e.currentTarget.style.background = t.hoverRow; }}
                      onMouseLeave={e => { if (!isSelected) e.currentTarget.style.background = "transparent"; }}
                    >
                      <Avatar name={name} avatar={c.user?.avatar_url} size={36} palettes={t.avatarPalettes} />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <p style={{ margin: 0, fontSize: "13px", fontWeight: 500, color: t.text, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{name}</p>
                        {c.user?.phone && <p style={{ margin: 0, fontSize: "11px", color: t.textMuted }}>{c.user.phone}</p>}
                      </div>
                      {isSelected && <span style={{ color: t.accent }}><CheckIcon /></span>}
                    </div>
                  );
                })}
            </div>
            <div style={{ padding: "12px 20px 20px" }}>
              <button onClick={handleCreatePrivate} disabled={!selectedContact || creating} style={{
                width: "100%", padding: "11px", background: !selectedContact || creating ? `${t.cta}60` : t.cta,
                border: "none", borderRadius: "12px", color: "#F3F4F4", fontSize: "13px", fontWeight: 600,
                cursor: !selectedContact || creating ? "not-allowed" : "pointer", transition: "all 0.2s", fontFamily: "inherit",
              }}
                onMouseEnter={e => { if (selectedContact && !creating) e.currentTarget.style.background = t.ctaHover; }}
                onMouseLeave={e => { if (selectedContact && !creating) e.currentTarget.style.background = t.cta; }}
              >
                {creating ? "Creating…" : "Start Chat"}
              </button>
            </div>
          </div>
        )}

        {step === "group" && (
          <div>
            <div style={{ padding: "0 20px 12px" }}>
              <div style={{ position: "relative" }}>
                <label style={{ position: "absolute", top: "-9px", left: "12px", fontSize: "10px", fontWeight: 700, letterSpacing: "0.06em", textTransform: "uppercase", color: focused === "gname" ? t.inputFocus : t.accentLight, background: t.sidebar, padding: "0 4px", zIndex: 1, transition: "color 0.2s" }}>
                  GROUP NAME
                </label>
                <input value={groupName} onChange={(e) => setGroupName(e.target.value)}
                  onFocus={() => setFocused("gname")} onBlur={() => setFocused("")}
                  placeholder="e.g. Friends…"
                  style={{ width: "100%", boxSizing: "border-box", background: "transparent", border: `1px solid ${focused === "gname" ? t.inputFocus : t.inputBorder}`, borderRadius: "12px", padding: "11px 14px", color: t.text, fontSize: "13px", outline: "none", fontFamily: "inherit", transition: "border-color 0.2s" }} />
              </div>
              {selectedMembers.length > 0 && (
                <div style={{ display: "flex", flexWrap: "wrap", gap: "6px", marginTop: "10px" }}>
                  {selectedMembers.map((m) => (
                    <span key={m.id} style={{ display: "flex", alignItems: "center", gap: "4px", padding: "3px 10px", borderRadius: "20px", background: t.accentSoft, border: `1px solid ${t.accentBorder}`, fontSize: "11px", fontWeight: 600, color: t.accent }}>
                      {getContactDisplayName(m)}
                      <button onClick={() => toggle(m)} style={{ background: "none", border: "none", cursor: "pointer", color: t.accent, padding: 0, lineHeight: 1 }}>×</button>
                    </span>
                  ))}
                </div>
              )}
            </div>
            <div style={{ maxHeight: "200px", overflowY: "auto" }}>
              {contacts.map((c) => {
                const sel = selectedMembers.some((m) => m.id === c.id);
                const name = getContactDisplayName(c);
                return (
                  <div key={c.id} onClick={() => toggle(c)} style={{
                    display: "flex", alignItems: "center", gap: "11px", padding: "9px 20px",
                    cursor: "pointer", background: sel ? t.activeRow : "transparent", transition: "background 0.15s",
                  }}
                    onMouseEnter={e => { if (!sel) e.currentTarget.style.background = t.hoverRow; }}
                    onMouseLeave={e => { if (!sel) e.currentTarget.style.background = "transparent"; }}
                  >
                    <Avatar name={name} avatar={c.user?.avatar_url} size={34} palettes={t.avatarPalettes} />
                    <p style={{ flex: 1, margin: 0, fontSize: "13px", fontWeight: 500, color: t.text }}>{name}</p>
                    <div style={{ width: 18, height: 18, borderRadius: "50%", border: `1.5px solid ${sel ? t.cta : t.inputBorder}`, background: sel ? t.cta : "transparent", display: "flex", alignItems: "center", justifyContent: "center", transition: "all 0.15s" }}>
                      {sel && <CheckIcon />}
                    </div>
                  </div>
                );
              })}
            </div>
            <div style={{ padding: "12px 20px 20px" }}>
              <button onClick={handleCreateGroup} disabled={!groupName.trim() || selectedMembers.length < 2 || creating} style={{
                width: "100%", padding: "11px", background: !groupName.trim() || selectedMembers.length < 2 || creating ? `${t.cta}60` : t.cta,
                border: "none", borderRadius: "12px", color: "#F3F4F4", fontSize: "13px", fontWeight: 600,
                cursor: !groupName.trim() || selectedMembers.length < 2 || creating ? "not-allowed" : "pointer", transition: "all 0.2s", fontFamily: "inherit",
              }}>
                {creating ? "Creating…" : `Create Group${selectedMembers.length > 0 ? ` (${selectedMembers.length})` : ""}`}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── GroupSettingsPanel ───────────────────────────────────────────────────────
function GroupSettingsPanel({ chat: initialChat, currentUserId, contactsByUserId, t, onClose, onUpdated }) {
  // Local copy so avatar/name updates show immediately without waiting for parent
  const [chatData, setChatData]   = useState(initialChat);
  const [name, setName]           = useState(initialChat.name || "");
  const [editName, setEditName]   = useState(false);
  const [renaming, setRenaming]   = useState(false);
  const [adding, setAdding]       = useState(false);
  const [removing, setRemoving]   = useState(null);
  const [uploading, setUploading] = useState(false);
  const [showContactPicker, setShowContactPicker] = useState(false);
  const [error, setError]         = useState("");
  const [toast, setToast]         = useState("");
  const [visible, setVisible]     = useState(false);
  const fileRef = useRef(null);

  useEffect(() => { requestAnimationFrame(() => setVisible(true)); }, []);

  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(""), 3000); };
  const handleClose = () => { setVisible(false); setTimeout(onClose, 280); };

  const propagate = (updated) => {
    if (updated) {
      setChatData(updated);
      onUpdated?.(updated);
    } else {
      onUpdated?.();
    }
  };

  const handleRename = async () => {
    if (!name.trim() || name.trim() === chatData.name) { setEditName(false); return; }
    setRenaming(true);
    try {
      const { data } = await chatApi.patch(`/api/v1/chat/${chatData.id}`, { name: name.trim() });
      propagate({ ...chatData, name: name.trim() });
      showToast("Renamed!"); setEditName(false);
    } catch { setError("Failed to rename."); }
    finally { setRenaming(false); }
  };

  const handleAddFromContacts = async (contactUserId) => {
    setAdding(true); setError("");
    try {
      const { data } = await chatApi.post(`/api/v1/chat/${chatData.id}/members`, { user_id: Number(contactUserId) });
      // Refresh chat
      const res = await chatApi.get(`/api/v1/chat/${chatData.id}`);
      propagate(res.data);
      setShowContactPicker(false);
      showToast("Member added!");
    } catch (e) {
      const d = e?.response?.data?.detail;
      setError(typeof d === "string" ? d : "Failed to add member.");
    } finally { setAdding(false); }
  };

  const handleRemoveMember = async (userId) => {
    setRemoving(userId);
    try {
      await chatApi.delete(`/api/v1/chat/${chatData.id}/members/${userId}`);
      const res = await chatApi.get(`/api/v1/chat/${chatData.id}`);
      propagate(res.data);
      showToast("Removed.");
    } catch { setError("Failed to remove member."); }
    finally { setRemoving(null); }
  };

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0]; if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData(); fd.append("file", file);
      const { data } = await chatApi.patch(`/api/v1/chat/${chatData.id}/avatar`, fd, { headers: { "Content-Type": "multipart/form-data" } });
      // data is full chat object — update local state immediately
      const newChat = { ...chatData, avatar_url: data.avatar_url || data.url };
      setChatData(newChat);
      onUpdated?.(newChat);
      showToast("Avatar updated!");
    } catch { setError("Failed to upload."); }
    finally { setUploading(false); e.target.value = ""; }
  };

  const members = chatData.members || [];
  const isAdmin = String(chatData.created_by) === String(currentUserId);

  // Contacts not already in the group
  const availableContacts = [...contactsByUserId.entries()]
    .map(([uid, c]) => ({ uid, c }))
    .filter(({ uid }) => !members.some(m => String(m) === String(uid)));

  return (
    <>
      <style>{`@keyframes gspin { to { transform:rotate(360deg); } }`}</style>
      <div onClick={handleClose} style={{ position:"fixed", inset:0, zIndex:300, background: t.dark?"rgba(4,14,22,0.45)":"rgba(6,30,41,0.2)", backdropFilter:"blur(3px)", opacity:visible?1:0, transition:"opacity 0.28s ease" }} />
      <div style={{ position:"fixed", top:0, right:0, bottom:0, zIndex:301, width:"340px", background:t.sidebar, borderLeft:`1px solid ${t.border}`, boxShadow:t.shadow, display:"flex", flexDirection:"column", fontFamily:"'DM Sans','Helvetica Neue',sans-serif", transform:visible?"translateX(0)":"translateX(100%)", transition:"transform 0.28s cubic-bezier(0.4,0,0.2,1)", overflowY:"auto" }}>

        {toast && <div style={{ position:"absolute", top:12, left:"50%", transform:"translateX(-50%)", zIndex:10, padding:"7px 16px", borderRadius:"10px", fontSize:"12px", fontWeight:500, whiteSpace:"nowrap", background:t.accentSoft, border:`1px solid ${t.accentBorder}`, color:t.accent }}>{toast}</div>}

        <div style={{ padding:"24px 20px", display:"flex", flexDirection:"column" }}>
          {/* Header */}
          <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:"24px" }}>
            <h2 style={{ margin:0, fontSize:"15px", fontWeight:700, color:t.text }}>Group Settings</h2>
            <button onClick={handleClose} style={{ width:28, height:28, borderRadius:"50%", background:"none", border:`1px solid ${t.border}`, color:t.textMuted, cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center", transition:"all 0.2s" }} onMouseEnter={e=>{e.currentTarget.style.borderColor=t.accent;e.currentTarget.style.color=t.accent;}} onMouseLeave={e=>{e.currentTarget.style.borderColor=t.border;e.currentTarget.style.color=t.textMuted;}}>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
            </button>
          </div>

          {/* Avatar + name */}
          <div style={{ display:"flex", flexDirection:"column", alignItems:"center", paddingBottom:"20px", borderBottom:`1px solid ${t.divider}`, marginBottom:"20px", gap:"12px" }}>
            <div style={{ position:"relative", cursor:isAdmin?"pointer":"default" }} onClick={()=>isAdmin&&fileRef.current?.click()}>
              <Avatar name={chatData.name||"Group"} avatar={chatData.avatar_url} isGroup size={72} palettes={t.avatarPalettes} />
              {isAdmin && <div style={{ position:"absolute", bottom:0, right:0, width:24, height:24, borderRadius:"50%", background:t.cta, border:`2px solid ${t.sidebar}`, display:"flex", alignItems:"center", justifyContent:"center", color:"#fff" }}><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z"/><circle cx="12" cy="13" r="4"/></svg></div>}
              {uploading && <div style={{ position:"absolute", inset:0, borderRadius:"50%", background:"rgba(0,0,0,0.5)", display:"flex", alignItems:"center", justifyContent:"center" }}><div style={{ width:20, height:20, borderRadius:"50%", border:"2px solid rgba(255,255,255,0.3)", borderTopColor:"#fff", animation:"gspin 0.8s linear infinite" }}/></div>}
            </div>
            <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp,image/gif" style={{ display:"none" }} onChange={handleAvatarUpload} />

            {editName ? (
              <div style={{ display:"flex", gap:"6px", width:"100%" }}>
                <input value={name} onChange={e=>setName(e.target.value)} onKeyDown={e=>{if(e.key==="Enter")handleRename();if(e.key==="Escape"){setEditName(false);setName(chatData.name||"");}}} autoFocus style={{ flex:1, background:t.inputBg, border:`1px solid ${t.inputFocus}`, borderRadius:"10px", padding:"8px 12px", color:t.text, fontSize:"14px", outline:"none", fontFamily:"inherit" }}/>
                <button onClick={handleRename} disabled={renaming} style={{ padding:"8px 14px", borderRadius:"10px", background:t.cta, border:"none", color:"#F3F4F4", fontSize:"12px", fontWeight:600, cursor:"pointer", fontFamily:"inherit" }}>{renaming?"…":"Save"}</button>
              </div>
            ) : (
              <div style={{ display:"flex", alignItems:"center", gap:"8px" }}>
                <p style={{ margin:0, fontSize:"15px", fontWeight:700, color:t.text }}>{chatData.name||"Group"}</p>
                {isAdmin && <button onClick={()=>setEditName(true)} style={{ background:"none", border:"none", cursor:"pointer", color:t.textMuted, padding:"2px", display:"flex", transition:"color 0.15s" }} onMouseEnter={e=>e.currentTarget.style.color=t.accent} onMouseLeave={e=>e.currentTarget.style.color=t.textMuted}><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 013 3L7 19l-4 1 1-4L16.5 3.5z"/></svg></button>}
              </div>
            )}
            <p style={{ margin:0, fontSize:"11px", color:t.textMuted }}>{members.length} members</p>
          </div>

          {error && <div style={{ padding:"8px 12px", borderRadius:"10px", background:"rgba(229,115,115,0.08)", border:"1px solid rgba(229,115,115,0.2)", color:"#e57373", fontSize:"12px", marginBottom:"14px" }}>{error}</div>}

          {/* Add from contacts */}
          {isAdmin && (
            <div style={{ marginBottom:"20px" }}>
              <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:"8px" }}>
                <p style={{ margin:0, fontSize:"10px", fontWeight:700, letterSpacing:"0.07em", textTransform:"uppercase", color:t.accentLight }}>Add Member</p>
                <button onClick={()=>setShowContactPicker(v=>!v)} style={{ fontSize:"11px", fontWeight:600, color:t.accent, background:"none", border:"none", cursor:"pointer", padding:"2px 6px", fontFamily:"inherit" }}>
                  {showContactPicker ? "Cancel" : "From contacts ▾"}
                </button>
              </div>

              {showContactPicker && (
                <div style={{ background:t.inputBg, border:`1px solid ${t.border}`, borderRadius:"12px", overflow:"hidden", maxHeight:"200px", overflowY:"auto" }}>
                  {availableContacts.length === 0 ? (
                    <p style={{ padding:"16px", textAlign:"center", color:t.textMuted, fontSize:"12px", margin:0 }}>All contacts are already in the group</p>
                  ) : availableContacts.map(({ uid, c }, i) => {
                    const cName = c.label || c.user?.username || c.user?.phone || "Unknown";
                    const cAvatar = c.user?.avatar_url || null;
                    return (
                      <div key={uid}>
                        {i > 0 && <div style={{ height:"1px", background:t.divider }}/>}
                        <div style={{ display:"flex", alignItems:"center", gap:"10px", padding:"9px 14px", cursor:"pointer", transition:"background 0.15s" }}
                          onMouseEnter={e=>e.currentTarget.style.background=t.rowHover||t.accentSoft}
                          onMouseLeave={e=>e.currentTarget.style.background="transparent"}
                          onClick={()=>handleAddFromContacts(uid)}
                        >
                          <Avatar name={cName} avatar={cAvatar} size={32} palettes={t.avatarPalettes}/>
                          <div style={{ flex:1, minWidth:0 }}>
                            <p style={{ margin:0, fontSize:"13px", fontWeight:500, color:t.text, whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>{cName}</p>
                            {c.user?.phone && <p style={{ margin:0, fontSize:"11px", color:t.textMuted }}>{c.user.phone}</p>}
                          </div>
                          {adding && <div style={{ width:14, height:14, borderRadius:"50%", border:`2px solid ${t.accentSoft}`, borderTopColor:t.accent, animation:"gspin 0.8s linear infinite", flexShrink:0 }}/>}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Members list */}
          <div>
            <p style={{ margin:"0 0 8px", fontSize:"10px", fontWeight:700, letterSpacing:"0.07em", textTransform:"uppercase", color:t.accentLight }}>Members</p>
            {members.map((memberId, i) => {
              const mId = String(memberId);
              const contact = contactsByUserId.get(mId);
              const info = (chatData.members_info||[]).find(m=>String(m.id)===mId);
              const mName = contact?.label||contact?.user?.username||info?.username||info?.phone||`User ${mId}`;
              const mAvatar = contact?.user?.avatar_url||info?.avatar_url||null;
              const isOwner = String(chatData.created_by)===mId;
              const isMe = String(currentUserId)===mId;
              return (
                <div key={mId}>
                  {i>0 && <div style={{ height:"1px", background:t.divider, margin:"0 2px" }}/>}
                  <div style={{ display:"flex", alignItems:"center", gap:"10px", padding:"10px 2px" }}>
                    <Avatar name={mName} avatar={mAvatar} size={36} palettes={t.avatarPalettes}/>
                    <div style={{ flex:1, minWidth:0 }}>
                      <div style={{ display:"flex", alignItems:"center", gap:"5px" }}>
                        <p style={{ margin:0, fontSize:"13px", fontWeight:500, color:t.text, whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>{mName}{isMe?" (you)":""}</p>
                        {isOwner && <span style={{ fontSize:"9px", fontWeight:700, letterSpacing:"0.05em", textTransform:"uppercase", color:"#f5a623", background:"rgba(245,166,35,0.12)", border:"1px solid rgba(245,166,35,0.25)", borderRadius:"5px", padding:"1px 5px", flexShrink:0 }}>admin</span>}
                      </div>
                      {info?.phone && <p style={{ margin:0, fontSize:"11px", color:t.textMuted }}>{info.phone}</p>}
                    </div>
                    {isAdmin&&!isMe&&!isOwner && (
                      <button onClick={()=>handleRemoveMember(memberId)} disabled={removing===memberId} style={{ width:26, height:26, borderRadius:"50%", background:"none", border:"1px solid rgba(229,115,115,0.22)", color:"#e57373", cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center", transition:"all 0.15s", flexShrink:0 }} onMouseEnter={e=>e.currentTarget.style.background="rgba(229,115,115,0.1)"} onMouseLeave={e=>e.currentTarget.style.background="none"}>
                        {removing===memberId?<div style={{ width:10, height:10, borderRadius:"50%", border:"1.5px solid rgba(229,115,115,0.3)", borderTopColor:"#e57373", animation:"gspin 0.8s linear infinite" }}/>:<svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </>
  );
}

// ─── ImageMessage — Telegram-style image with overlaid timestamp ──────────────
function ImageMessage({ src, isMine, isEdited, time, t }) {
  console.log("Final img src:", src); // add this
  const [failed, setFailed] = useState(false);
  const [lightbox, setLightbox] = useState(false);

  if (failed) {
    return (
      <a
        href={src}
        target="_blank"
        rel="noreferrer"
        style={{
          display: "flex", alignItems: "center", gap: "8px",
          textDecoration: "none",
          color: isMine ? "rgba(243,244,244,0.9)" : "inherit",
        }}
      >
        <div style={{
          width: 32, height: 32, borderRadius: "8px", flexShrink: 0,
          background: isMine ? "rgba(255,255,255,0.15)" : "rgba(95,149,152,0.15)",
          display: "flex", alignItems: "center", justifyContent: "center",
        }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/>
            <polyline points="21 15 16 10 5 21"/>
          </svg>
        </div>
        <div style={{ minWidth: 0 }}>
          <p style={{ margin: 0, fontSize: "12px", fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", maxWidth: "180px" }}>
            {getFileName(src)}
          </p>
          <p style={{ margin: 0, fontSize: "10px", opacity: 0.6 }}>Open image ↗</p>
        </div>
      </a>
    );
  }

  return (
    // Wrapper with relative positioning so timestamp overlays the image
    <div style={{ position: "relative", display: "inline-block", lineHeight: 0 }}>
      {/* Lightbox overlay */}
      {lightbox && (
        <div
          onClick={() => setLightbox(false)}
          style={{
            position: "fixed", inset: 0, zIndex: 1000,
            background: "rgba(0,0,0,0.85)", backdropFilter: "blur(6px)",
            display: "flex", alignItems: "center", justifyContent: "center",
            cursor: "zoom-out",
            animation: "fadeIn 0.15s ease",
          }}
        >
          <style>{`@keyframes fadeIn { from { opacity:0; } to { opacity:1; } }`}</style>
          <img
            src={src}
            alt="image"
            onClick={e => e.stopPropagation()}
            style={{
              maxWidth: "90vw", maxHeight: "90vh",
              crossOrigin: "anonymous",
              borderRadius: "12px",
              objectFit: "contain",
              boxShadow: "0 32px 80px rgba(0,0,0,0.6)",
              cursor: "default",
            }}
          />
          {/* Close button */}
          <button
            onClick={() => setLightbox(false)}
            style={{
              position: "fixed", top: "20px", right: "20px",
              width: 36, height: 36, borderRadius: "50%",
              background: "rgba(255,255,255,0.15)", border: "none",
              color: "#fff", cursor: "pointer",
              display: "flex", alignItems: "center", justifyContent: "center",
              backdropFilter: "blur(4px)",
              transition: "background 0.2s",
            }}
            onMouseEnter={e => e.currentTarget.style.background = "rgba(255,255,255,0.25)"}
            onMouseLeave={e => e.currentTarget.style.background = "rgba(255,255,255,0.15)"}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
              <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
          {/* Open in tab */}
          <a
            href={src}
            target="_blank"
            rel="noreferrer"
            onClick={e => e.stopPropagation()}
            style={{
              position: "fixed", top: "20px", right: "66px",
              width: 36, height: 36, borderRadius: "50%",
              background: "rgba(255,255,255,0.15)",
              color: "#fff", cursor: "pointer",
              display: "flex", alignItems: "center", justifyContent: "center",
              backdropFilter: "blur(4px)", textDecoration: "none",
              transition: "background 0.2s",
            }}
            onMouseEnter={e => e.currentTarget.style.background = "rgba(255,255,255,0.25)"}
            onMouseLeave={e => e.currentTarget.style.background = "rgba(255,255,255,0.15)"}
            title="Open in new tab"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6"/>
              <polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>
            </svg>
          </a>
        </div>
      )}

      <img
        src={src}
        alt="image"
        style={{
          maxWidth: "280px", maxHeight: "320px",
          minWidth: "140px", minHeight: "80px",
          borderRadius: "inherit",
          crossOrigin: "anonymous",
          display: "block",
          objectFit: "cover",
          cursor: "zoom-in",
        }}
        onClick={() => setLightbox(true)}
        onError={() => setFailed(true)}
      />
      {/* Gradient overlay at bottom for readability */}
      <div style={{
        position: "absolute", bottom: 0, left: 0, right: 0,
        height: "36px",
        borderRadius: "0 0 inherit inherit",
        background: "linear-gradient(to top, rgba(0,0,0,0.45) 0%, transparent 100%)",
        pointerEvents: "none",
      }} />
      {/* Timestamp overlaid bottom-right */}
      <div style={{
        position: "absolute", bottom: "5px", right: "8px",
        display: "flex", alignItems: "center", gap: "4px",
        pointerEvents: "none",
      }}>
        {isEdited && (
          <span style={{ fontSize: "10px", color: "rgba(255,255,255,0.85)", fontStyle: "italic" }}>edited</span>
        )}
        <span style={{ fontSize: "10px", color: "rgba(255,255,255,0.9)", fontWeight: 500, lineHeight: 1 }}>{time}</span>
      </div>
    </div>
  );
}

// ─── ChatWindow ───────────────────────────────────────────────────────────────
function ChatWindow({ chat, currentUserId, contactsByUserId, setChats, messages, setMessages, onBack, onlineUsers = new Set(), t, onAddContact }) {
  const [input, setInput]         = useState("");
  const [loading, setLoading]     = useState(true);
  const [sending, setSending]     = useState(false);
  const [error, setError]         = useState("");
  const [deleting, setDeleting]   = useState(false);
  const [editingMsgId, setEditId] = useState(null);
  const [editInput, setEditInput] = useState("");
  const [editSaving, setEditSave] = useState(false);
  const [hoveredId, setHovered]   = useState(null);
  const [ctxMenu, setCtxMenu]         = useState(null);
  const [confirmDialog, setConfirm]   = useState(null);
  const [showSettings, setShowSettings] = useState(false);
  const [typingUsers, setTypingUsers] = useState(new Set());
  const [addingContact, setAddingContact] = useState(false);
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [aiLoading, setAiLoading]       = useState(false);
  const [aiReplies, setAiReplies]       = useState(null); // [str, str, str]
  const [uploading, setUploading]       = useState(false);
  const fileInputRef = useRef(null);
  const typingTimers = useRef({});
  const bottomRef   = useRef(null);
  const textareaRef = useRef(null);
  const wsRef       = useRef(null);

  useEffect(() => {
    if (!chat?.id) return;
    const token = localStorage.getItem("access_token");
    if (!token) return;
    const ws = new WebSocket(`${WS_BASE}/ws/chat/${chat.id}?token=${token}`);
    wsRef.current = ws;
    ws.onopen  = () => {};
    ws.onerror = () => {};
    ws.onclose = () => {};
    ws.onmessage = (event) => {
      try {
        const { type, data } = JSON.parse(event.data);
        if (type === "new_message" && data) {
          setMessages((prev) => { if (prev.some((m) => String(m.id) === String(data.id))) return prev; return [...prev, data]; });
          setChats((prev) => prev.map((c) => String(c.id) === String(data.chat_id) ? { ...c, last_message: data.content, last_message_at: data.created_at, unread_count: 0 } : c));
          // Reset Redis counter — user is actively reading this chat
          chatApi.post(`/api/v1/chat/${data.chat_id}/read`).catch(() => {});
        }
        if (type === "message_edited" && data) {
          setMessages((prev) => prev.map((m) => String(m.id) === String(data.id) ? { ...m, content: data.content, is_edited: true } : m));
        }
        if (type === "message_deleted" && data) {
          setMessages((prev) => prev.filter((m) => String(m.id) !== String(data.message_id ?? data.id)));
        }
        if (type === "typing" && data && String(data.user_id) !== String(currentUserId)) {
          const uid = String(data.user_id);
          if (data.is_typing) {
            setTypingUsers((prev) => new Set([...prev, uid]));
            clearTimeout(typingTimers.current[uid]);
            typingTimers.current[uid] = setTimeout(() => setTypingUsers((prev) => { const s = new Set(prev); s.delete(uid); return s; }), 1000);
          } else {
            clearTimeout(typingTimers.current[uid]);
            setTypingUsers((prev) => { const s = new Set(prev); s.delete(uid); return s; });
          }
        }
      } catch {}
    };
    return () => { if (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING) ws.close(); };
  }, [chat?.id, currentUserId, setChats, setMessages]);

  useEffect(() => {
    if (!chat?.id) return;
    let alive = true;
    const load = async () => {
      setLoading(true); setError("");
      try {
        const { data } = await chatApi.get(`/api/v1/chat/${chat.id}/history`);
        const list = Array.isArray(data) ? data : data?.messages || [];
        if (!alive) return;
        const history = list.filter((m) => !m?.is_deleted).map((m) => ({ ...m, id: String(m.id) }));
        setMessages((prev) => { const map = new Map(); [...prev, ...history].forEach((m) => map.set(String(m.id), m)); return Array.from(map.values()); });
        list.filter((m) => String(m.sender_id) !== String(currentUserId) && !m.is_read)
            .forEach((m) => chatApi.post(`/api/v1/chat/messages/${m.id}/read`).catch(() => {}));
        setChats((prev) => prev.map((c) => String(c.id) === String(chat.id) ? { ...c, unread_count: 0 } : c));
      } catch (e) { if (!alive) return; setError(extractError(e)); setMessages([]); }
      finally { if (alive) setLoading(false); }
    };
    load();
    return () => { alive = false; };
  }, [chat?.id, currentUserId, setChats, setMessages]);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);

  const handleSend = async () => {
    const content = input.trim();
    if (!content || sending) return;
    setSending(true);
    try {
      await chatApi.post(`/api/v1/chat/${chat.id}/messages`, { content });
      setInput(""); setError("");
      if (textareaRef.current) textareaRef.current.style.height = "auto";
    } catch (e) { if (e?.response) setError(extractError(e)); }
    finally { setSending(false); }
  };

  const startEdit  = (msg) => { setEditId(String(msg.id)); setEditInput(msg.content); };
  const cancelEdit = ()    => { setEditId(null); setEditInput(""); };
  const saveEdit   = async (msgId) => {
    const content = editInput.trim();
    if (!content) return;
    setEditSave(true);
    try {
      const { data } = await chatApi.patch(`/api/v1/chat/${chat.id}/messages/${msgId}`, { content });
      setMessages((prev) => prev.map((m) => String(m.id) === String(msgId) ? { ...m, content: data.content ?? content, is_edited: true } : m));
      cancelEdit();
    } catch (e) { setError(extractError(e)); }
    finally { setEditSave(false); }
  };

  const handleDeleteMessage = (msgId) => {
    setConfirm({
      title: "Delete message",
      message: "This message will be permanently deleted.",
      onConfirm: async () => {
        try { await chatApi.delete(`/api/v1/chat/${chat.id}/messages/${msgId}`); setMessages((prev) => prev.filter((m) => String(m.id) !== String(msgId))); }
        catch (e) { setError(extractError(e)); }
      },
    });
  };

  const handleDeleteChat = () => {
    if (!chat?.id || deleting) return;
    setConfirm({
      title: "Delete chat",
      message: "All messages will be permanently deleted.",
      onConfirm: async () => {
        setDeleting(true);
        try { await chatApi.delete(`/api/v1/chat/${chat.id}`); setChats((prev) => prev.filter((c) => String(c.id) !== String(chat.id))); onBack(); }
        catch (e) { setError(extractError(e)); }
        finally { setDeleting(false); }
      },
    });
  };

  // ── AI smart reply ──────────────────────────────────────────────────────────
  const handleAIReply = async () => {
    // Find the last message NOT sent by the current user
    const lastIncoming = [...messages].reverse().find(
      (m) => String(m.sender_id) !== String(currentUserId)
    );
    if (!lastIncoming) return;
    setAiLoading(true);
    setAiReplies(null);
    try {
      const { data } = await chatApi.post("/api/v1/ai/smart-reply", {
        message: lastIncoming.content,
      });
      setAiReplies(data.replies || []);
    } catch { /* silent */ }
    finally { setAiLoading(false); }
  };

  // ── File / photo upload ──────────────────────────────────────────────────────
const handleFileUpload = async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  setUploading(true);
  try {
    const fd = new FormData();
    fd.append("file", file);
    const { data } = await chatApi.post("/api/v1/upload/", fd, {
      headers: { "Content-Type": "multipart/form-data" },
    });

    let url = data.url || data.file_url || data.path || "";

    // Make relative URL absolute
    if (url && !url.startsWith("http")) {
      url = `${_CHAT_ORIGIN}${url.startsWith("/") ? "" : "/"}${url}`;
    }

    if (!url) { setError("Upload failed: no URL returned"); return; }

    const isImage = file.type.startsWith("image/");
    const content = isImage ? `__img__${url}` : url;

    await chatApi.post(`/api/v1/chat/${chat.id}/messages`, { content });
  } catch (err) { setError(extractError(err)); }
  finally { setUploading(false); e.target.value = ""; }
};

  const handleAddContact = async () => {
    const otherId = getOtherChatMemberId(chat, currentUserId);
    if (!otherId) return;
    // Find phone from members_info
    const info = (chat.members_info || []).find((m) => String(m.id) === String(otherId));
    const phone = info?.phone;
    if (!phone) return;
    setAddingContact(true);
    try {
      await chatApi.post("/api/v1/contacts/", { phone });
      onAddContact?.(); // refresh contacts in parent
      setBannerDismissed(true);
    } catch (e) {
      // Contact may already exist — dismiss anyway
      setBannerDismissed(true);
    } finally {
      setAddingContact(false);
    }
  };

  if (!chat) return null;

  const otherId = chat.type !== "group" ? getOtherChatMemberId(chat, currentUserId) : null;
  const isOnline = otherId != null && onlineUsers.has(String(otherId));
  const isTyping = otherId != null && typingUsers.has(String(otherId));

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%", overflow: "hidden", background: t.chatBg, fontFamily: "'DM Sans','Helvetica Neue',sans-serif" }}>
      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", gap: "12px", padding: "12px 18px", borderBottom: `1px solid ${t.border}`, background: t.chatBg, flexShrink: 0 }}>
        <button
          onClick={onBack}
          title="Back to chats"
          style={{
            background: "none", border: `1px solid ${t.border}`,
            width: 28, height: 28, borderRadius: "50%",
            cursor: "pointer", color: t.textMuted,
            display: "flex", alignItems: "center", justifyContent: "center",
            flexShrink: 0, transition: "all 0.2s",
          }}
          onMouseEnter={e => { e.currentTarget.style.borderColor = t.accent; e.currentTarget.style.color = t.accent; }}
          onMouseLeave={e => { e.currentTarget.style.borderColor = t.border; e.currentTarget.style.color = t.textMuted; }}
        >
          <BackIcon />
        </button>
        <Avatar name={getChatDisplayName(chat, currentUserId, contactsByUserId)} avatar={getChatAvatar(chat, currentUserId, contactsByUserId)} isGroup={chat.type === "group"} size={38} palettes={t.avatarPalettes} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <p style={{ margin: 0, fontSize: "14px", fontWeight: 600, color: t.text, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
            {getChatDisplayName(chat, currentUserId, contactsByUserId)}
          </p>
          {chat.type !== "group" ? (
            <div style={{ display: "flex", alignItems: "center", gap: "5px", marginTop: "1px" }}>
              <span style={{ width: 5, height: 5, borderRadius: "50%", background: isOnline ? "#4caf7d" : t.textMuted, flexShrink: 0 }} />
              <p style={{ margin: 0, fontSize: "11px", color: isTyping ? t.accent : isOnline ? "#4caf7d" : t.textMuted, fontStyle: isTyping ? "italic" : "normal" }}>
                {isTyping ? "typing…" : isOnline ? "online" : "offline"}
              </p>
            </div>
          ) : (
            <p style={{ margin: 0, fontSize: "11px", color: t.textMuted }}>group</p>
          )}
        </div>
        {chat.type === "group" && (
          <button
            onClick={() => setShowSettings(true)}
            title="Group settings"
            style={{
              width: 30, height: 30, borderRadius: "9px",
              background: showSettings ? t.accentSoft : "none",
              border: `1px solid ${showSettings ? t.accentBorder : t.border}`,
              color: showSettings ? t.accent : t.textMuted,
              cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center",
              transition: "all 0.2s", flexShrink: 0,
            }}
            onMouseEnter={e => { e.currentTarget.style.background = t.accentSoft; e.currentTarget.style.borderColor = t.accentBorder; e.currentTarget.style.color = t.accent; }}
            onMouseLeave={e => { if (!showSettings) { e.currentTarget.style.background = "none"; e.currentTarget.style.borderColor = t.border; e.currentTarget.style.color = t.textMuted; } }}
          >
            <SettingsIcon />
          </button>
        )}
        <button onClick={handleDeleteChat} disabled={deleting} style={{
          padding: "6px 12px", borderRadius: "9px",
          background: "rgba(229,115,115,0.07)", border: "1px solid rgba(229,115,115,0.2)",
          color: "#e57373", fontSize: "11px", fontWeight: 600, cursor: deleting ? "not-allowed" : "pointer",
          transition: "all 0.2s", fontFamily: "inherit", opacity: deleting ? 0.5 : 1,
        }}
          onMouseEnter={e => e.currentTarget.style.background = "rgba(229,115,115,0.13)"}
          onMouseLeave={e => e.currentTarget.style.background = "rgba(229,115,115,0.07)"}
        >
          {deleting ? "Deleting…" : "Delete"}
        </button>
      </div>

      {/* Add-to-contacts banner */}
      {chat.type === "private" && !bannerDismissed && otherId && !contactsByUserId.has(String(otherId)) && (
        <div style={{
          display: "flex", alignItems: "center", justifyContent: "space-between",
          padding: "10px 18px",
          background: t.accentSoft,
          borderBottom: `1px solid ${t.accentBorder}`,
          flexShrink: 0,
          gap: "12px",
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: "8px", minWidth: 0 }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={t.accentLight} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
              <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/>
              <line x1="19" y1="8" x2="19" y2="14"/><line x1="22" y1="11" x2="16" y2="11"/>
            </svg>
            <p style={{ margin: 0, fontSize: "12px", color: t.textSub || t.accent, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
              This user is not in your contacts
            </p>
          </div>
          <div style={{ display: "flex", gap: "6px", flexShrink: 0 }}>
            <button
              onClick={handleAddContact}
              disabled={addingContact}
              style={{
                padding: "5px 12px", borderRadius: "8px",
                background: t.cta, border: "none",
                color: "#F3F4F4", fontSize: "11px", fontWeight: 600,
                cursor: addingContact ? "not-allowed" : "pointer",
                transition: "all 0.2s", fontFamily: "inherit",
                opacity: addingContact ? 0.6 : 1,
                whiteSpace: "nowrap",
              }}
              onMouseEnter={e => { if (!addingContact) e.currentTarget.style.background = t.ctaHover; }}
              onMouseLeave={e => { if (!addingContact) e.currentTarget.style.background = t.cta; }}
            >
              {addingContact ? "Adding…" : "Add contact"}
            </button>
            <button
              onClick={() => setBannerDismissed(true)}
              style={{
                width: 26, height: 26, borderRadius: "50%",
                background: "none", border: `1px solid ${t.accentBorder}`,
                color: t.textMuted, cursor: "pointer",
                display: "flex", alignItems: "center", justifyContent: "center",
                transition: "all 0.2s", flexShrink: 0,
              }}
              onMouseEnter={e => { e.currentTarget.style.borderColor = t.accent; e.currentTarget.style.color = t.accent; }}
              onMouseLeave={e => { e.currentTarget.style.borderColor = t.accentBorder; e.currentTarget.style.color = t.textMuted; }}
            >
              <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
              </svg>
            </button>
          </div>
        </div>
      )}

      {/* Messages */}
      <div style={{ flex: 1, overflowY: "auto", overflowX: "hidden", padding: "16px 18px", minHeight: 0, display: "flex", flexDirection: "column", gap: "4px" }}>
        {loading ? (
          <div style={{ display: "flex", justifyContent: "center", marginTop: "40px" }}>
            <div style={{ width: 22, height: 22, borderRadius: "50%", border: `2px solid ${t.accentSoft}`, borderTopColor: t.accent, animation: "spin 0.8s linear infinite" }} />
          </div>
        ) : messages.length === 0 ? (
          <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "8px", opacity: 0.4 }}>
            <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke={t.accent} strokeWidth="1.2"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/></svg>
            <p style={{ margin: 0, fontSize: "13px", color: t.textMuted }}>No messages yet. Say hi!</p>
          </div>
        ) : (
          messages.map((msg) => {
  console.log("msg.content:", msg.content); // add temporarily
            const isMine    = String(msg.sender_id) === String(currentUserId);
            const isEditing = editingMsgId === String(msg.id);
            return (
              <div key={msg.id} style={{ display: "flex", justifyContent: isMine ? "flex-end" : "flex-start" }}
                onContextMenu={(e) => {
                  if (!isMine) return;
                  e.preventDefault();
                  setCtxMenu({ msgId: String(msg.id), x: e.clientX, y: e.clientY, msg });
                }}>
                <div style={{ display: "flex", alignItems: "flex-end", gap: "8px", maxWidth: "72%", flexDirection: isMine ? "row-reverse" : "row" }}>
                  {!isMine && <Avatar
                    name={getSenderName(msg.sender_id, contactsByUserId, chat)}
                    avatar={getSenderAvatarFromChat(msg.sender_id, contactsByUserId, chat)}
                    size={28} palettes={t.avatarPalettes}
                  />}
                  <div style={{ position: "relative" }}>

                    {isEditing ? (
                      <div style={{ display: "flex", flexDirection: "column", gap: "6px", minWidth: "200px" }}>
                        <textarea value={editInput} onChange={(e) => setEditInput(e.target.value)}
                          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); saveEdit(msg.id); } if (e.key === "Escape") cancelEdit(); }}
                          autoFocus rows={2}
                          style={{ background: t.sidebar, border: `1px solid ${t.inputFocus}`, borderRadius: "12px", padding: "8px 12px", color: t.text, fontSize: "13px", outline: "none", resize: "none", fontFamily: "inherit" }} />
                        <div style={{ display: "flex", gap: "6px", justifyContent: "flex-end" }}>
                          <button onClick={cancelEdit} style={{ padding: "5px 12px", borderRadius: "8px", border: `1px solid ${t.border}`, background: "none", color: t.textMuted, fontSize: "11px", fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>Cancel</button>
                          <button onClick={() => saveEdit(msg.id)} disabled={editSaving} style={{ padding: "5px 12px", borderRadius: "8px", border: "none", background: t.cta, color: "#F3F4F4", fontSize: "11px", fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>
                            {editSaving ? "…" : "Save"}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div style={{
                        padding: isImageUrl(msg.content) ? "0" : isFileUrl(msg.content) ? "9px 12px" : "9px 13px",
                        borderRadius: isMine ? "14px 14px 3px 14px" : "14px 14px 14px 3px",
                        background: isMine ? t.msgMine : t.msgOther,
                        color: isMine ? t.msgMineText : t.msgOtherText,
                        fontSize: "13px", lineHeight: 1.5,
                        wordBreak: "break-word", whiteSpace: "pre-wrap", overflowWrap: "anywhere",
                        boxShadow: isMine ? `0 2px 8px ${t.cta}30` : "none",
                        overflow: "hidden",
                      }}>
                        {isImageUrl(msg.content) ? (
                          <ImageMessage
                            src={getRawUrl(msg.content)} 
                            isMine={isMine}
                            isEdited={msg.is_edited}
                            time={formatTime(msg.created_at)}
                            t={t}
                          />
                        ) : isFileUrl(msg.content) ? (
                          <div>
                            <a
                              href={getRawUrl(msg.content)}
                              target="_blank"
                              rel="noreferrer"
                              style={{
                                display: "flex", alignItems: "center", gap: "8px",
                                textDecoration: "none",
                                color: isMine ? "rgba(243,244,244,0.9)" : "inherit",
                              }}
                            >
                              <div style={{
                                width: 32, height: 32, borderRadius: "8px", flexShrink: 0,
                                background: isMine ? "rgba(255,255,255,0.15)" : "rgba(95,149,152,0.15)",
                                display: "flex", alignItems: "center", justifyContent: "center",
                              }}>
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                  <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/>
                                  <polyline points="14 2 14 8 20 8"/>
                                </svg>
                              </div>
                              <div style={{ minWidth: 0 }}>
                                <p style={{ margin: 0, fontSize: "12px", fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", maxWidth: "180px" }}>
                                  {getFileName(msg.content)}
                                </p>
                                <p style={{ margin: 0, fontSize: "10px", opacity: 0.6 }}>File</p>
                              </div>
                            </a>
                            <div style={{ display: "flex", alignItems: "center", gap: "5px", marginTop: "6px", justifyContent: isMine ? "flex-end" : "flex-start" }}>
                              {msg.is_edited && <span style={{ fontSize: "10px", opacity: 0.55, fontStyle: "italic" }}>edited</span>}
                              <span style={{ fontSize: "10px", opacity: 0.55 }}>{formatTime(msg.created_at)}</span>
                            </div>
                          </div>
                        ) : (
                          <div>
                            <p style={{ margin: 0 }}>{msg.content}</p>
                            <div style={{ display: "flex", alignItems: "center", gap: "5px", marginTop: "3px", justifyContent: isMine ? "flex-end" : "flex-start" }}>
                              {msg.is_edited && <span style={{ fontSize: "10px", opacity: 0.55, fontStyle: "italic" }}>edited</span>}
                              <span style={{ fontSize: "10px", opacity: 0.55 }}>{formatTime(msg.created_at)}</span>
                            </div>
                          </div>
                        )}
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

      {error && <div style={{ padding: "4px 18px 8px", fontSize: "11px", color: "#e57373", flexShrink: 0 }}>{error}</div>}

      {/* Group settings panel */}
      {showSettings && (
        <GroupSettingsPanel
          chat={chat}
          currentUserId={currentUserId}
          contactsByUserId={contactsByUserId}
          t={t}
          onClose={() => setShowSettings(false)}
          onUpdated={(updated) => {
            if (updated) setChats(prev => prev.map(c => String(c.id) === String(chat.id) ? { ...c, ...updated } : c));
            else chatApi.get("/api/v1/chat/").then(r => setChats(Array.isArray(r.data) ? r.data : [])).catch(() => {});
          }}
        />
      )}

      {/* Confirm dialog */}
      {confirmDialog && (
        <>
          <div onClick={() => setConfirm(null)} style={{ position: "fixed", inset: 0, zIndex: 998, background: t.dark ? "rgba(4,14,22,0.55)" : "rgba(6,30,41,0.2)", backdropFilter: "blur(4px)" }} />
          <div style={{
            position: "fixed", zIndex: 999,
            top: "50%", left: "50%", transform: "translate(-50%, -50%)",
            background: t.sidebar, border: `1px solid ${t.accentBorder}`,
            borderRadius: "16px", padding: "24px 24px 20px",
            boxShadow: t.shadow, minWidth: "280px",
            fontFamily: "'DM Sans','Helvetica Neue',sans-serif",
            animation: "fadeUp 0.15s ease",
          }}>
            <h3 style={{ margin: "0 0 6px", fontSize: "15px", fontWeight: 700, color: t.text }}>{confirmDialog.title}</h3>
            <p style={{ margin: "0 0 20px", fontSize: "13px", color: t.textMuted, lineHeight: 1.5 }}>{confirmDialog.message}</p>
            <div style={{ display: "flex", gap: "8px", justifyContent: "flex-end" }}>
              <button
                onClick={() => setConfirm(null)}
                style={{ padding: "8px 16px", borderRadius: "10px", border: `1px solid ${t.border}`, background: "none", color: t.textMuted, fontSize: "13px", fontWeight: 600, cursor: "pointer", fontFamily: "inherit", transition: "all 0.15s" }}
                onMouseEnter={e => { e.currentTarget.style.borderColor = t.accent; e.currentTarget.style.color = t.accent; }}
                onMouseLeave={e => { e.currentTarget.style.borderColor = t.border; e.currentTarget.style.color = t.textMuted; }}
              >
                Cancel
              </button>
              <button
                onClick={() => { confirmDialog.onConfirm(); setConfirm(null); }}
                style={{ padding: "8px 16px", borderRadius: "10px", border: "none", background: "rgba(229,115,115,0.12)", color: "#e57373", fontSize: "13px", fontWeight: 600, cursor: "pointer", fontFamily: "inherit", transition: "all 0.15s", border: "1px solid rgba(229,115,115,0.25)" }}
                onMouseEnter={e => e.currentTarget.style.background = "rgba(229,115,115,0.2)"}
                onMouseLeave={e => e.currentTarget.style.background = "rgba(229,115,115,0.12)"}
              >
                Delete
              </button>
            </div>
          </div>
        </>
      )}

      {/* Right-click context menu for own messages */}
      {ctxMenu && (
        <div
          onClick={() => setCtxMenu(null)}
          style={{ position: "fixed", inset: 0, zIndex: 998 }}
        />
      )}
      {ctxMenu && (
        <div style={{
          position: "fixed", zIndex: 999,
          left: Math.min(ctxMenu.x, window.innerWidth - 150),
          top: Math.min(ctxMenu.y, window.innerHeight - 100),
          background: t.sidebar, border: `1px solid ${t.border}`,
          borderRadius: "12px", overflow: "hidden",
          boxShadow: t.shadow, minWidth: "130px",
          fontFamily: "'DM Sans','Helvetica Neue',sans-serif",
          animation: "fadeUp 0.12s ease",
        }}>
          <button
            onClick={() => { startEdit(ctxMenu.msg); setCtxMenu(null); }}
            style={{
              width: "100%", padding: "10px 16px",
              background: "none", border: "none",
              display: "flex", alignItems: "center", gap: "10px",
              color: t.text, fontSize: "13px", fontWeight: 500,
              cursor: "pointer", fontFamily: "inherit", textAlign: "left",
              transition: "background 0.15s",
            }}
            onMouseEnter={e => e.currentTarget.style.background = t.accentSoft}
            onMouseLeave={e => e.currentTarget.style.background = "none"}
          >
            <PencilIcon /> Edit
          </button>
          <div style={{ height: "1px", background: t.divider }} />
          <button
            onClick={() => { handleDeleteMessage(ctxMenu.msgId); setCtxMenu(null); }}
            style={{
              width: "100%", padding: "10px 16px",
              background: "none", border: "none",
              display: "flex", alignItems: "center", gap: "10px",
              color: "#e57373", fontSize: "13px", fontWeight: 500,
              cursor: "pointer", fontFamily: "inherit", textAlign: "left",
              transition: "background 0.15s",
            }}
            onMouseEnter={e => e.currentTarget.style.background = "rgba(229,115,115,0.08)"}
            onMouseLeave={e => e.currentTarget.style.background = "none"}
          >
            <TrashIcon /> Delete
          </button>
        </div>
      )}

      {/* AI suggestions */}
      {aiReplies && aiReplies.length > 0 && (
        <div style={{
          flexShrink: 0, padding: "8px 16px",
          display: "flex", gap: "6px", flexWrap: "wrap",
          borderTop: `1px solid ${t.border}`,
          background: t.chatBg,
          animation: "fadeUp 0.15s ease",
        }}>
          <span style={{ fontSize: "10px", fontWeight: 700, letterSpacing: "0.06em", textTransform: "uppercase", color: t.accentLight, alignSelf: "center", marginRight: "2px" }}>
            AI
          </span>
          {aiReplies.map((reply, i) => (
            <button
              key={i}
              onClick={() => { setInput(reply); setAiReplies(null); }}
              style={{
                padding: "5px 12px", borderRadius: "20px",
                background: t.accentSoft, border: `1px solid ${t.accentBorder}`,
                color: t.accent, fontSize: "12px", fontWeight: 500,
                cursor: "pointer", fontFamily: "inherit",
                transition: "all 0.15s", textAlign: "left",
                maxWidth: "220px", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis",
              }}
              onMouseEnter={e => e.currentTarget.style.background = t.dark ? "rgba(95,149,152,0.2)" : "rgba(29,84,109,0.12)"}
              onMouseLeave={e => e.currentTarget.style.background = t.accentSoft}
              title={reply}
            >
              {reply}
            </button>
          ))}
          <button
            onClick={() => setAiReplies(null)}
            style={{
              width: 24, height: 24, borderRadius: "50%",
              background: "none", border: `1px solid ${t.border}`,
              color: t.textMuted, cursor: "pointer",
              display: "flex", alignItems: "center", justifyContent: "center",
              flexShrink: 0, alignSelf: "center", marginLeft: "auto",
              transition: "all 0.15s",
            }}
            onMouseEnter={e => { e.currentTarget.style.borderColor = t.accent; e.currentTarget.style.color = t.accent; }}
            onMouseLeave={e => { e.currentTarget.style.borderColor = t.border; e.currentTarget.style.color = t.textMuted; }}
          >
            <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
          </button>
        </div>
      )}

      {/* Input */}
      <div style={{ flexShrink: 0, padding: "10px 16px 12px", borderTop: `1px solid ${t.border}`, background: t.chatBg }}>
        {/* Hidden file input */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*,video/*,.pdf,.doc,.docx,.txt"
          style={{ display: "none" }}
          onChange={handleFileUpload}
        />

        <div style={{ display: "flex", alignItems: "flex-end", gap: "8px", background: t.inputBg, border: `1px solid ${t.inputBorder}`, borderRadius: "16px", padding: "8px 8px 8px 6px" }}>

          {/* Attach button — left side */}
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            title="Attach file"
            style={{
              width: 32, height: 32, borderRadius: "50%", border: "none", flexShrink: 0,
              background: "none", color: uploading ? t.textMuted : t.accent,
              cursor: uploading ? "not-allowed" : "pointer",
              display: "flex", alignItems: "center", justifyContent: "center",
              transition: "all 0.2s", marginBottom: "1px", opacity: uploading ? 0.5 : 1,
            }}
            onMouseEnter={e => { if (!uploading) e.currentTarget.style.background = t.accentSoft; }}
            onMouseLeave={e => { e.currentTarget.style.background = "none"; }}
          >
            {uploading
              ? <div style={{ width: 14, height: 14, borderRadius: "50%", border: `2px solid ${t.accentSoft}`, borderTopColor: t.accent, animation: "spin 0.8s linear infinite" }} />
              : <AttachIcon />
            }
          </button>

          <textarea ref={textareaRef} value={input}
            onChange={(e) => {
              setInput(e.target.value);
              if (wsRef.current?.readyState === WebSocket.OPEN) {
                wsRef.current.send(JSON.stringify({ type: "typing", data: { is_typing: true } }));
                clearTimeout(wsRef.current._typingTimer);
                wsRef.current._typingTimer = setTimeout(() => {
                  if (wsRef.current?.readyState === WebSocket.OPEN)
                    wsRef.current.send(JSON.stringify({ type: "typing", data: { is_typing: false } }));
                }, 800);
              }
            }}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSend(); } }}
            onInput={(e) => { e.target.style.height = "auto"; e.target.style.height = `${e.target.scrollHeight}px`; }}
            placeholder="Write a message…" rows={1}
            style={{ flex: 1, background: "transparent", border: "none", color: t.text, fontSize: "13px", outline: "none", resize: "none", maxHeight: "120px", lineHeight: 1.5, minHeight: "20px", fontFamily: "inherit" }}
          />

          {/* AI reply button */}
          <button
            onClick={handleAIReply}
            disabled={aiLoading || messages.filter(m => String(m.sender_id) !== String(currentUserId)).length === 0}
            title="Smart reply"
            style={{
              width: 32, height: 32, borderRadius: "50%", border: "none", flexShrink: 0,
              background: aiReplies ? t.accentSoft : "none",
              color: aiLoading ? t.textMuted : t.accentLight,
              cursor: aiLoading ? "not-allowed" : "pointer",
              display: "flex", alignItems: "center", justifyContent: "center",
              transition: "all 0.2s", marginBottom: "1px",
            }}
            onMouseEnter={e => { if (!aiLoading) e.currentTarget.style.background = t.accentSoft; }}
            onMouseLeave={e => { if (!aiReplies) e.currentTarget.style.background = "none"; }}
          >
            {aiLoading
              ? <div style={{ width: 14, height: 14, borderRadius: "50%", border: `2px solid ${t.accentSoft}`, borderTopColor: t.accentLight, animation: "spin 0.8s linear infinite" }} />
              : <SparkleIcon />
            }
          </button>

          {/* Send button */}
          <button onClick={handleSend} disabled={!input.trim() || sending}
            style={{
              width: 32, height: 32, borderRadius: "50%", border: "none", flexShrink: 0,
              background: !input.trim() || sending ? `${t.cta}40` : t.cta,
              color: "#F3F4F4", cursor: !input.trim() || sending ? "not-allowed" : "pointer",
              display: "flex", alignItems: "center", justifyContent: "center",
              transition: "all 0.2s", marginBottom: "1px",
            }}
            onMouseEnter={e => { if (input.trim() && !sending) e.currentTarget.style.background = t.ctaHover; }}
            onMouseLeave={e => { if (input.trim() && !sending) e.currentTarget.style.background = t.cta; }}
          >
            <SendIcon />
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── ChatsPage ────────────────────────────────────────────────────────────────
export default function ChatsPage() {
  const [dark, toggleTheme] = useTheme();
  const t = getTheme(dark);

  const token = localStorage.getItem("access_token");
  let currentUserId = null;
  try {
    if (token) {
      const payload = JSON.parse(atob(token.split(".")[1]));
      // Always normalise to a string — members from the server are numbers,
      // so we use String() everywhere for comparison. Never use == or !=.
      const raw = payload.sub ?? payload.user_id ?? payload.id;
      currentUserId = raw != null ? String(raw) : null;
    }
  } catch {}

  const [chats, setChats]           = useState([]);
  const [contacts, setContacts]     = useState([]);
  const [search, setSearch]         = useState("");
  const [loading, setLoading]       = useState(true);
  const [activeChat, setActiveChat] = useState(null);
  const [messages, setMessages]     = useState([]);
  const [showModal, setShowModal]   = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [toast, setToast]           = useState(null);
  const [onlineUsers, setOnlineUsers] = useState(new Set());
  const [searchFocused, setSearchFocused] = useState(false);

  const activeChatRef = useRef(activeChat);
  useEffect(() => { activeChatRef.current = activeChat; }, [activeChat]);

  const showToast = useCallback((msg, type = "success") => {
    setToast({ msg, type });
    window.clearTimeout(showToast._t);
    showToast._t = window.setTimeout(() => setToast(null), 3000);
  }, []);

  // Global WS
  useEffect(() => {
    if (!token) return;
    let ws, reconnectTimer, pingInterval;
    let dead = false;
    const connect = () => {
      const currentToken = localStorage.getItem("access_token");
      if (!currentToken) { dead = true; return; }
      ws = new WebSocket(`${WS_BASE}/ws/user?token=${currentToken}`);
      ws.onopen = () => {
        pingInterval = setInterval(() => { if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ type: "ping" })); }, 30_000);
      };
      ws.onmessage = (event) => {
        try {
          const { type, data } = JSON.parse(event.data);
          if (type === "new_chat" && data) {
            setChats((prev) => { if (prev.some((c) => String(c.id) === String(data.id))) return prev; return [{ ...data, unread_count: data.unread_count ?? 0 }, ...prev]; });
            return;
          }
          if (type === "new_message" && data) {
            const isActive = String(activeChatRef.current?.id) === String(data.chat_id);
            // Only update last_message preview — unread badge is managed
            // exclusively by unread_update events from the server.
            // Manual increment here would double-count with unread_update.
            setChats((prev) => prev.map((c) => {
              if (String(c.id) !== String(data.chat_id)) return c;
              return { ...c, last_message: data.content, last_message_at: data.created_at };
            }));
            if (isActive) setMessages((prev) => { if (prev.some((m) => String(m.id) === String(data.id))) return prev; return [...prev, data]; });
            return;
          }
          if (type === "unread_update" && data) {
            setChats((prev) => prev.map((c) => {
              if (String(c.id) !== String(data.chat_id)) return c;
              // If the chat is open right now — always 0, user is reading
              if (String(activeChatRef.current?.id) === String(data.chat_id)) return { ...c, unread_count: 0 };
              // Otherwise trust server count (it's the absolute value from Redis)
              return { ...c, unread_count: data.count ?? 0 };
            }));
          }
          if (type === "user_status" && data) {
            setOnlineUsers((prev) => { const next = new Set(prev); if (data.online) next.add(String(data.user_id)); else next.delete(String(data.user_id)); return next; });
          }
          if (type === "online_users" && Array.isArray(data)) {
            setOnlineUsers(new Set(data.map(String)));
          }
        } catch {}
      };
      ws.onerror = () => {};
      ws.onclose = (e) => {
        clearInterval(pingInterval);
        if (!dead && e.code !== 1000) { reconnectTimer = setTimeout(connect, 3000); }
      };
    };
    connect();
    return () => { dead = true; clearInterval(pingInterval); clearTimeout(reconnectTimer); if (ws && (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING)) ws.close(1000); };
  }, []); // eslint-disable-line

  useEffect(() => {
    let alive = true;
    const load = async () => {
      try {
        setLoading(true);
        const [cr, co] = await Promise.all([chatApi.get("/api/v1/chat/"), chatApi.get("/api/v1/contacts/")]);
        if (!alive) return;
        setChats(Array.isArray(cr.data) ? cr.data : cr.data?.chats || []);
        setContacts(Array.isArray(co.data) ? co.data : co.data?.contacts || []);
      } catch (e) { if (!alive) return; showToast(extractError(e), "error"); }
      finally { if (alive) setLoading(false); }
    };
    load();
    return () => { alive = false; };
  }, [showToast]);

  useEffect(() => {
    const id = setInterval(async () => {
      try {
        const { data } = await chatApi.get("/api/v1/chat/");
        const serverList = Array.isArray(data) ? data : [];
        const activeChatId = activeChatRef.current?.id;
        setChats((prev) => serverList.map((serverChat) => {
          const isActive = String(serverChat.id) === String(activeChatId);
          if (isActive) return { ...serverChat, unread_count: 0 };
          const localChat = prev.find((c) => String(c.id) === String(serverChat.id));
          const localCount = localChat?.unread_count ?? serverChat.unread_count ?? 0;
          const serverCount = serverChat.unread_count ?? 0;
          // If user already cleared this badge locally (0), keep it 0
          // even if server still reports > 0 (Redis may not have caught up yet)
          // If we locally cleared (0), keep 0 — Redis may not have caught up yet
          if (localCount === 0) return { ...serverChat, unread_count: 0 };
          // Otherwise use server count (source of truth)
          return { ...serverChat, unread_count: serverCount };
        }));
      } catch {}
    }, 5000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (!activeChat) return;
    const updated = chats.find((c) => String(c.id) === String(activeChat.id));
    if (!updated) return;
    if (updated.last_message !== activeChat.last_message || updated.last_message_at !== activeChat.last_message_at || updated.name !== activeChat.name)
      setActiveChat(updated);
  }, [chats]); // eslint-disable-line

  useEffect(() => { setMessages([]); }, [activeChat?.id]);

  const contactsByUserId = useMemo(() => buildContactsMap(contacts), [contacts]);

  const filteredChats = useMemo(() => {
    const filtered = chats.filter((chat) => {
      const otherId = getOtherChatMemberId(chat, currentUserId);
      const contact = otherId != null ? contactsByUserId.get(otherId) : null;
      const name = (contact?.label || contact?.user?.username || contact?.user?.phone || getChatDisplayName(chat, currentUserId, contactsByUserId)).toLowerCase();
      return name.includes(search.toLowerCase());
    });
    // Sort: unread chats first, then by last_message_at desc
    return filtered.sort((a, b) => {
      const aUnread = (a.unread_count ?? 0) > 0 ? 1 : 0;
      const bUnread = (b.unread_count ?? 0) > 0 ? 1 : 0;
      if (bUnread !== aUnread) return bUnread - aUnread;
      const aTime = a.last_message_at ? new Date(a.last_message_at).getTime() : 0;
      const bTime = b.last_message_at ? new Date(b.last_message_at).getTime() : 0;
      return bTime - aTime;
    });
  }, [chats, search, currentUserId, contactsByUserId]);

  const handleChatCreated = async (createdChat) => {
    setChats((prev) => { if (prev.some((c) => String(c.id) === String(createdChat.id))) return prev; return [{ ...createdChat, unread_count: 0 }, ...prev]; });
    setActiveChat({ ...createdChat, unread_count: 0 });
    setMessages([]);
    try {
      const [chatsRes, contactsRes] = await Promise.all([chatApi.get("/api/v1/chat/"), chatApi.get("/api/v1/contacts/")]);
      const list = Array.isArray(chatsRes.data) ? chatsRes.data : [];
      setChats(list.map((c) => ({ ...c, unread_count: String(c.id) === String(createdChat.id) ? 0 : (c.unread_count ?? 0) })));
      setContacts(Array.isArray(contactsRes.data) ? contactsRes.data : contactsRes.data?.contacts || []);
      const full = list.find((c) => String(c.id) === String(createdChat.id));
      if (full) setActiveChat({ ...full, unread_count: 0 });
    } catch {}
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100dvh", background: t.bg, fontFamily: "'DM Sans','Helvetica Neue',sans-serif", color: t.text, transition: "background 0.3s", overflow: "hidden" }}>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } } @keyframes fadeUp { from { opacity:0; transform:translateY(5px); } to { opacity:1; transform:translateY(0); } }`}</style>

      {/* Toast */}
      {toast && (
        <div style={{ position: "fixed", top: "16px", left: "50%", transform: "translateX(-50%)", zIndex: 200, padding: "9px 18px", borderRadius: "12px", fontSize: "13px", fontWeight: 500, whiteSpace: "nowrap", background: toast.type === "error" ? "rgba(229,115,115,0.12)" : t.accentSoft, border: `1px solid ${toast.type === "error" ? "rgba(229,115,115,0.25)" : t.accentBorder}`, color: toast.type === "error" ? "#e57373" : t.accent, boxShadow: t.shadow }}>
          {toast.msg}
        </div>
      )}

      {/* Content row */}
      <div style={{ display: "flex", flex: 1, overflow: "hidden" }}>

        {/* Sidebar — always visible */}
        <div style={{
          width: "320px", flexShrink: 0,
          display: "flex",
          flexDirection: "column",
          borderRight: `1px solid ${t.border}`,
          background: t.sidebar,
          transition: "background 0.3s",
        }}>
          {/* Header */}
          <div style={{ padding: "20px 18px 14px" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "14px" }}>
              <TextMeLogo t={t} />
              <button
                onClick={() => setShowModal(true)}
                style={{ width: 30, height: 30, borderRadius: "9px", background: t.cta, border: "none", color: "#F3F4F4", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", transition: "all 0.2s" }}
                onMouseEnter={e => e.currentTarget.style.background = t.ctaHover}
                onMouseLeave={e => e.currentTarget.style.background = t.cta}
              >
                <ComposeIcon />
              </button>
            </div>

            {/* Search */}
            <div style={{ position: "relative" }}>
              <span style={{ position: "absolute", left: 11, top: "50%", transform: "translateY(-50%)", color: searchFocused ? t.accent : t.textMuted, transition: "color 0.2s", pointerEvents: "none" }}>
                <SearchIcon />
              </span>
              <input value={search} onChange={(e) => setSearch(e.target.value)}
                onFocus={() => setSearchFocused(true)} onBlur={() => setSearchFocused(false)}
                placeholder="Search…"
                style={{ width: "100%", boxSizing: "border-box", background: t.inputBg, border: `1px solid ${searchFocused ? t.inputFocus : t.border}`, borderRadius: "11px", padding: "8px 12px 8px 32px", color: t.text, fontSize: "13px", outline: "none", transition: "border-color 0.2s", fontFamily: "inherit" }}
              />
            </div>
          </div>

          {/* Chat list */}
          <div style={{ flex: 1, overflowY: "auto" }}>
            {loading ? (
              <div style={{ display: "flex", justifyContent: "center", marginTop: "50px" }}>
                <div style={{ width: 22, height: 22, borderRadius: "50%", border: `2px solid ${t.accentSoft}`, borderTopColor: t.accent, animation: "spin 0.8s linear infinite" }} />
              </div>
            ) : filteredChats.length === 0 ? (
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginTop: "70px", gap: "10px", padding: "0 24px", textAlign: "center" }}>
                <div style={{ width: 48, height: 48, borderRadius: "50%", background: t.accentSoft, border: `1px solid ${t.accentBorder}`, display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={t.accent} strokeOpacity="0.6" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/></svg>
                </div>
                <p style={{ color: t.textMuted, fontSize: "13px", margin: 0 }}>{search ? "No chats found." : "No chats yet."}</p>
              </div>
            ) : (
              <div style={{ padding: "0 8px 8px" }}>
                {filteredChats.map((chat) => {
                  const isActive = activeChat?.id === chat.id;
                  const name = getChatDisplayName(chat, currentUserId, contactsByUserId);
                  const avatar = getChatAvatar(chat, currentUserId, contactsByUserId);
                  return (
                    <div key={chat.id} onClick={() => {
                      setActiveChat(chat);
                      // Zero badge immediately so it doesn't linger until poll
                      if ((chat.unread_count ?? 0) > 0) {
                        setChats((prev) => prev.map((c) =>
                          String(c.id) === String(chat.id) ? { ...c, unread_count: 0 } : c
                        ));
                      }
                    }} style={{
                      display: "flex", alignItems: "center", gap: "11px",
                      padding: "9px 10px", borderRadius: "12px", marginBottom: "1px",
                      cursor: "pointer", transition: "background 0.15s",
                      background: isActive ? t.activeRow : "transparent",
                      outline: isActive ? `1px solid ${t.accentBorder}` : "none",
                    }}
                      onMouseEnter={e => { if (!isActive) e.currentTarget.style.background = t.hoverRow; }}
                      onMouseLeave={e => { if (!isActive) e.currentTarget.style.background = "transparent"; }}
                    >
                      <Avatar name={name} avatar={avatar} isGroup={chat.type === "group"} size={40} palettes={t.avatarPalettes} />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                          <p style={{ margin: 0, fontSize: "13px", fontWeight: 600, color: t.text, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{name}</p>
                          {chat.last_message_at && <span style={{ fontSize: "10px", color: t.textMuted, flexShrink: 0, marginLeft: "8px" }}>{formatTime(chat.last_message_at)}</span>}
                        </div>
                        <p style={{ margin: "1px 0 0", fontSize: "11px", color: t.textMuted, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{getChatSubtitle(chat)}</p>
                      </div>
                      {chat.unread_count > 0 && (
                        <div style={{ flexShrink: 0, minWidth: 18, height: 18, borderRadius: "9px", background: t.unreadBg, display: "flex", alignItems: "center", justifyContent: "center", padding: "0 5px" }}>
                          <span style={{ fontSize: "10px", fontWeight: 700, color: "#F3F4F4" }}>{chat.unread_count > 9 ? "9+" : chat.unread_count}</span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Main pane — always visible alongside sidebar */}
        <div style={{ flex: 1, display: "flex", flexDirection: "column", minHeight: 0, overflow: "hidden", background: t.chatBg }}>
          {activeChat ? (
            <ChatWindow
              chat={activeChat}
              currentUserId={currentUserId}
              contactsByUserId={contactsByUserId}
              setChats={setChats}
              messages={messages}
              setMessages={setMessages}
              onBack={() => setActiveChat(null)}
              onlineUsers={onlineUsers}
              t={t}
              onAddContact={async () => {
                try {
                  const { data } = await chatApi.get("/api/v1/contacts/");
                  setContacts(Array.isArray(data) ? data : data?.contacts || []);
                } catch {}
              }}
            />
          ) : (
            <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", position: "relative", overflow: "hidden" }}>
              {/* Ambient */}
              <div style={{ position: "absolute", top: "-20%", right: "-10%", width: "500px", height: "500px", borderRadius: "50%", background: `radial-gradient(circle, ${t.accentSoft} 0%, transparent 70%)`, pointerEvents: "none" }} />
              <div style={{ position: "absolute", bottom: "-15%", left: "-8%",  width: "400px", height: "400px", borderRadius: "50%", background: `radial-gradient(circle, rgba(29,84,109,0.06) 0%, transparent 70%)`, pointerEvents: "none" }} />
              <div style={{ textAlign: "center", position: "relative", zIndex: 1 }}>
                <div style={{ width: 64, height: 64, borderRadius: "50%", background: t.accentSoft, border: `1px solid ${t.accentBorder}`, display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 14px" }}>
                  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke={t.accent} strokeOpacity="0.55" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/></svg>
                </div>
                <p style={{ color: t.text, fontSize: "14px", fontWeight: 500, margin: "0 0 4px", opacity: 0.65 }}>Select a chat</p>
                <p style={{ color: t.textMuted, fontSize: "12px", margin: 0 }}>or start a new one with the compose icon</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Profile panel (slide-in) */}
      {showProfile && <ProfilePanel onClose={() => setShowProfile(false)} />}

      {/* Full-width bottom nav */}
      <BottomNav dark={dark} onToggleTheme={toggleTheme} onProfileClick={() => setShowProfile((v) => !v)} />

      {/* Create modal */}
      {showModal && <CreateModal contacts={contacts} onClose={() => setShowModal(false)} onCreate={handleChatCreated} t={t} />}
    </div>
  );
}