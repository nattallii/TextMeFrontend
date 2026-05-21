import { useState, useEffect } from "react";
import axios from "axios";
import BottomNav from "../components/BottomNav";
import ProfilePanel from "../components/ProfilePanel";

const _CHAT_ORIGIN = (import.meta.env.VITE_CHAT_API_URL || "http://localhost:8001").replace(/\/$/, "");
const API_URL = `${_CHAT_ORIGIN}/chat`;

const contactsApi = axios.create({ baseURL: API_URL });
contactsApi.interceptors.request.use((config) => {
  const token = localStorage.getItem("access_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// ─── Theme ────────────────────────────────────────────────────────────────────
function useTheme() {
  const [dark, setDark] = useState(() => (localStorage.getItem("tm_theme") ?? "light") === "dark");
  const toggle = () => setDark((d) => {
    localStorage.setItem("tm_theme", d ? "light" : "dark");
    return !d;
  });
  return [dark, toggle];
}

function getTheme(dark) {
  return {
    dark,
    // backgrounds — more layered in dark mode for depth
    bg:          dark ? "#07192280"            : "#f0f4f5",
    sidebar:     dark ? "#0c2233"              : "#ffffff",
    card:        dark ? "#0f2d40"              : "#ffffff",
    // borders — lighter in dark for visibility
    border:      dark ? "rgba(95,149,152,0.18)": "rgba(29,84,109,0.11)",
    // text — high contrast in dark
    text:        dark ? "#e8f4f5"              : "#061E29",
    textSub:     dark ? "#8ab8bc"              : "#1D546D",   // second-level text, teal tint in dark
    textMuted:   dark ? "rgba(180,215,218,0.5)": "rgba(6,30,41,0.38)",
    // accent family
    accent:      dark ? "#5F9598"              : "#1D546D",
    accentLight: dark ? "#8dcdd0"              : "#2a7a7d",   // lighter for labels/headings
    accentSoft:  dark ? "rgba(95,149,152,0.1)" : "rgba(29,84,109,0.07)",
    accentBorder:dark ? "rgba(95,149,152,0.25)": "rgba(29,84,109,0.16)",
    accentHover: dark ? "#7eb8bb"              : "#245f7a",
    cta:         dark ? "#1D546D"              : "#1D546D",
    ctaHover:    dark ? "#5F9598"              : "#5F9598",
    inputBorder: dark ? "rgba(95,149,152,0.25)": "rgba(29,84,109,0.18)",
    inputFocus:  dark ? "#5F9598"              : "#1D546D",
    labelBg:     dark ? "#0f2d40"              : "#ffffff",
    rowHover:    dark ? "rgba(95,149,152,0.08)": "rgba(29,84,109,0.04)",
    rowSelected: dark ? "rgba(95,149,152,0.15)": "rgba(29,84,109,0.08)",
    // divider — more visible in dark
    divider:     dark ? "rgba(95,149,152,0.12)": "rgba(29,84,109,0.07)",
    shadow:      dark ? "0 24px 64px rgba(4,14,22,0.7)": "0 24px 64px rgba(29,84,109,0.1)",
    letterColor: dark ? "#5F9598"              : "#1D546D",   // alphabet group letters
    countColor:  dark ? "#8dcdd0"              : "#1D546D",
    avatarPalettes: dark
      ? [["#1a5f6e","#0d3d4a"],["#1e6b6e","#124648"],["#17506b","#0c3347"],["#1d6358","#124039"],["#2a7a7d","#165254"]]
      : [["#1D546D","#245f7a"],["#2a7a7d","#1a5557"],["#1a5276","#1e3d6b"],["#2e6b5e","#235448"],["#5F9598","#4a8588"]],
  };
}

// ─── Icons ────────────────────────────────────────────────────────────────────
const SearchIcon  = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>;
const PlusIcon    = () => <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>;
const TrashIcon   = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4h6v2"/></svg>;
const XIcon       = () => <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>;
const PhoneIcon   = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07A19.5 19.5 0 013.07 9.81 19.79 19.79 0 01.18 1.18 2 2 0 012.18 0h3a2 2 0 012 1.72 12.84 12.84 0 00.7 2.81 2 2 0 01-.45 2.11L6.91 7.09a16 16 0 006 6l.55-.55a2 2 0 012.11-.45 12.84 12.84 0 002.81.7A2 2 0 0122 14.92z"/></svg>;
const UserIcon    = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>;
const TagIcon     = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M20.59 13.41l-7.17 7.17a2 2 0 01-2.83 0L2 12V2h10l8.59 8.59a2 2 0 010 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/></svg>;

// ─── Helpers ──────────────────────────────────────────────────────────────────
function getDisplayName(c) { return c?.label || c?.user?.username || c?.user?.phone || "Unknown"; }
function getSubtitle(c) {
  if (c?.label) return c.user?.username ? `@${c.user.username}` : c.user?.phone || "";
  return c?.user?.username ? `@${c.user.username}` : "";
}

// ─── Avatar ───────────────────────────────────────────────────────────────────
function Avatar({ name, avatar, size = 40, palettes }) {
  const initials = (name || "?").slice(0, 2).toUpperCase();
  const p = (palettes || [["#1D546D","#0e3347"]])[(name?.charCodeAt(0) || 0) % (palettes?.length || 1)];
  return (
    <div style={{
      width: size, height: size, borderRadius: "50%", flexShrink: 0,
      background: `linear-gradient(135deg, ${p[0]}, ${p[1]})`,
      display: "flex", alignItems: "center", justifyContent: "center",
      fontSize: size * 0.3, fontWeight: 700, color: "#F3F4F4",
      overflow: "hidden", boxShadow: `0 3px 12px ${p[0]}55`,
    }}>
      {avatar ? <img src={avatar} alt={name} style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : initials}
    </div>
  );
}

// ─── Contact detail panel ─────────────────────────────────────────────────────
function ContactDetail({ contact, t, onClose, onDelete }) {
  const name = getDisplayName(contact);

  const fields = [
    contact.user?.username && { label: "Username", value: `@${contact.user.username}` },
    contact.user?.phone    && { label: "Phone",    value: contact.user.phone },
    contact.label          && { label: "Label",    value: contact.label },
  ].filter(Boolean);

  return (
    <div style={{
      width: "100%", height: "100%", position: "relative",
      display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
      padding: "40px 60px",
      animation: "detailIn 0.2s ease",
    }}>
      <style>{`
        @keyframes detailIn { from { opacity:0; transform:translateX(10px); } to { opacity:1; transform:translateX(0); } }
        @keyframes spin { to { transform: rotate(360deg); } }
      `}</style>

      {/* Close */}
      <button onClick={onClose} style={{
        position: "absolute", top: "22px", right: "22px",
        width: "28px", height: "28px", borderRadius: "50%",
        background: "none", border: `1px solid ${t.border}`,
        color: t.textMuted, cursor: "pointer",
        display: "flex", alignItems: "center", justifyContent: "center",
        transition: "all 0.2s",
      }}
        onMouseEnter={e => { e.currentTarget.style.borderColor = t.accent; e.currentTarget.style.color = t.accent; }}
        onMouseLeave={e => { e.currentTarget.style.borderColor = t.border; e.currentTarget.style.color = t.textMuted; }}
      >
        <XIcon />
      </button>

      {/* Avatar + name block — left-aligned, large */}
      <div style={{ width: "100%", maxWidth: "340px", display: "flex", alignItems: "center", gap: "20px", marginBottom: "40px" }}>
        <Avatar name={name} avatar={contact.user?.avatar_url} size={88} palettes={t.avatarPalettes} />
        <div>
          <h2 style={{ color: t.text, fontSize: "22px", fontWeight: 700, margin: "0 0 4px", letterSpacing: "-0.5px" }}>
            {name}
          </h2>
          {getSubtitle({ ...contact }) && (
            <p style={{ color: t.textSub, fontSize: "14px", margin: 0 }}>{getSubtitle({ ...contact })}</p>
          )}
        </div>
      </div>

      {/* Fields — full width, generous spacing */}
      {fields.length > 0 && (
        <div style={{ width: "100%", maxWidth: "340px", display: "flex", flexDirection: "column" }}>
          {fields.map(({ label, value }, i) => (
            <div key={label} style={{
              display: "flex", justifyContent: "space-between", alignItems: "center",
              padding: "16px 0",
              borderTop: i === 0 ? `1px solid ${t.divider}` : "none",
              borderBottom: `1px solid ${t.divider}`,
            }}>
              <span style={{ fontSize: "11px", fontWeight: 700, letterSpacing: "0.07em", textTransform: "uppercase", color: t.accentLight }}>
                {label}
              </span>
              <span style={{ fontSize: "14px", color: t.text, fontWeight: 500 }}>{value}</span>
            </div>
          ))}
        </div>
      )}

      {/* Remove action — bottom left aligned */}
      <div style={{ width: "100%", maxWidth: "340px", marginTop: "28px" }}>
        <button onClick={() => { onDelete(contact.id); onClose(); }} style={{
          display: "inline-flex", alignItems: "center", gap: "6px",
          padding: "9px 18px", borderRadius: "10px",
          background: "none", border: "1px solid rgba(229,115,115,0.22)",
          color: "#e57373", fontSize: "12px", fontWeight: 600,
          cursor: "pointer", transition: "all 0.2s", fontFamily: "inherit",
          letterSpacing: "0.02em",
        }}
          onMouseEnter={e => e.currentTarget.style.background = "rgba(229,115,115,0.07)"}
          onMouseLeave={e => e.currentTarget.style.background = "none"}
        >
          <TrashIcon /> Remove contact
        </button>
      </div>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────
export default function ContactsPage() {
  const [dark, toggleTheme] = useTheme();
  const t = getTheme(dark);

  const [contacts, setContacts]   = useState([]);
  const [search, setSearch]       = useState("");
  const [loading, setLoading]     = useState(true);
  const [showAdd, setShowAdd]     = useState(false);
  const [addForm, setAddForm]     = useState({ phone: "", label: "" });
  const [adding, setAdding]       = useState(false);
  const [toast, setToast]         = useState(null);
  const [selected, setSelected]   = useState(null);
  const [focused, setFocused]     = useState("");
  const [showProfile, setShowProfile] = useState(false);

  const showToast = (msg, type = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  useEffect(() => { fetchContacts(); }, []);

  const fetchContacts = async () => {
    try {
      const { data } = await contactsApi.get("/api/v1/contacts/");
      setContacts(Array.isArray(data) ? data : data.contacts || []);
    } catch { showToast("Failed to load contacts.", "error"); }
    finally { setLoading(false); }
  };

  const handleAdd = async () => {
    if (!addForm.phone.trim()) return;
    setAdding(true);
    try {
      const { data } = await contactsApi.post("/api/v1/contacts/", {
        phone: addForm.phone.trim(),
        label: addForm.label.trim() || undefined,
      });
      setContacts((p) => [...p, data]);
      setAddForm({ phone: "", label: "" });
      setShowAdd(false);
      showToast("Contact added!");
    } catch (e) {
      const d = e?.response?.data?.detail;
      showToast(typeof d === "string" ? d : "Failed to add contact.", "error");
    } finally { setAdding(false); }
  };

  const handleDelete = async (id) => {
    try {
      await contactsApi.delete(`/api/v1/contacts/${id}`);
      setContacts((p) => p.filter((c) => c.id !== id));
      if (selected?.id === id) setSelected(null);
      showToast("Contact removed.");
    } catch { showToast("Failed to delete.", "error"); }
  };

  const filtered = contacts.filter((c) => {
    const q = search.toLowerCase();
    return (c.label || "").toLowerCase().includes(q) ||
      (c.user?.phone || "").toLowerCase().includes(q) ||
      (c.user?.username || "").toLowerCase().includes(q);
  });

  const grouped = filtered.reduce((acc, c) => {
    const key = (getDisplayName(c)[0] || "?").toUpperCase();
    (acc[key] = acc[key] || []).push(c);
    return acc;
  }, {});
  const sortedKeys = Object.keys(grouped).sort();

  return (
    <div style={{
      display: "flex", flexDirection: "column",
      height: "100vh", background: t.bg, overflow: "hidden",
      fontFamily: "'DM Sans','Helvetica Neue',sans-serif",
      color: t.text, transition: "background 0.3s, color 0.3s",
    }}>

      {/* Toast */}
      {toast && (
        <div style={{
          position: "fixed", top: "16px", left: "50%", transform: "translateX(-50%)",
          zIndex: 200, padding: "10px 18px", borderRadius: "12px",
          fontSize: "13px", fontWeight: 500,
          background: toast.type === "error" ? "rgba(229,115,115,0.12)" : t.accentSoft,
          border: `1px solid ${toast.type === "error" ? "rgba(229,115,115,0.25)" : t.accentBorder}`,
          color: toast.type === "error" ? "#e57373" : t.accent,
          boxShadow: t.shadow,
          whiteSpace: "nowrap",
        }}>
          {toast.msg}
        </div>
      )}

      {/* ── Content row ──────────────────────────────────────────────────── */}
      <div style={{ display: "flex", flex: 1, overflow: "hidden" }}>

        {/* Sidebar */}
        <div style={{
          width: "380px", flexShrink: 0,
          display: "flex", flexDirection: "column",
          borderRight: `1px solid ${t.border}`,
          background: t.sidebar,
          transition: "background 0.3s",
        }}>
          {/* Header */}
          <div style={{ padding: "22px 18px 14px" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "14px" }}>
              <h1 style={{ fontSize: "17px", fontWeight: 700, letterSpacing: "-0.3px", margin: 0, color: t.text }}>
                Contacts
              </h1>
              <button
                onClick={() => setShowAdd(true)}
                style={{
                  width: "30px", height: "30px", borderRadius: "9px",
                  background: t.cta, border: "none",
                  color: "#F3F4F4", cursor: "pointer",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  transition: "all 0.2s", flexShrink: 0,
                }}
                onMouseEnter={e => e.currentTarget.style.background = t.ctaHover}
                onMouseLeave={e => e.currentTarget.style.background = t.cta}
              >
                <PlusIcon />
              </button>
            </div>

            {/* Search */}
            <div style={{ position: "relative" }}>
              <span style={{
                position: "absolute", left: "11px", top: "50%", transform: "translateY(-50%)",
                color: focused === "search" ? t.accent : t.textMuted,
                transition: "color 0.2s", pointerEvents: "none",
              }}>
                <SearchIcon />
              </span>
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onFocus={() => setFocused("search")}
                onBlur={() => setFocused("")}
                placeholder="Search…"
                style={{
                  width: "100%", boxSizing: "border-box",
                  background: t.accentSoft,
                  border: `1px solid ${focused === "search" ? t.inputFocus : t.border}`,
                  borderRadius: "11px", padding: "8px 12px 8px 32px",
                  color: t.text, fontSize: "13px",
                  outline: "none", transition: "border-color 0.2s",
                  fontFamily: "inherit",
                }}
              />
            </div>
          </div>

          {/* Count badge */}
          {!loading && contacts.length > 0 && (
            <div style={{ padding: "0 18px 6px" }}>
              <span style={{
                display: "inline-flex", alignItems: "center",
                padding: "2px 9px", borderRadius: "20px",
                background: t.accentSoft, border: `1px solid ${t.accentBorder}`,
                fontSize: "11px", fontWeight: 600, color: t.countColor, letterSpacing: "0.03em",
              }}>
                {filtered.length}
              </span>
            </div>
          )}

          {/* Contact list */}
          <div style={{ flex: 1, overflowY: "auto", padding: "0 10px" }}>
            {loading ? (
              <div style={{ display: "flex", justifyContent: "center", marginTop: "60px" }}>
                <div style={{
                  width: "22px", height: "22px", borderRadius: "50%",
                  border: `2px solid ${t.accentSoft}`,
                  borderTopColor: t.accent,
                  animation: "spin 0.8s linear infinite",
                }} />
                <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
              </div>
            ) : filtered.length === 0 ? (
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginTop: "70px", gap: "10px", padding: "0 20px", textAlign: "center" }}>
                <div style={{
                  width: "48px", height: "48px", borderRadius: "50%",
                  background: t.accentSoft, border: `1px solid ${t.accentBorder}`,
                  display: "flex", alignItems: "center", justifyContent: "center",
                }}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={t.accent} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/>
                    <path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75"/>
                  </svg>
                </div>
                <p style={{ color: t.textMuted, fontSize: "13px", margin: 0 }}>
                  {search ? "No contacts found." : "No contacts yet.\nAdd your first one!"}
                </p>
              </div>
            ) : (
              <div style={{ paddingBottom: "12px" }}>
                {sortedKeys.map((letter) => (
                  <div key={letter}>
                    {/* Divider between letter groups */}
                {sortedKeys.indexOf(letter) > 0 && (
                  <div style={{ height: "1px", background: t.divider, margin: "8px 0 0" }} />
                )}
                {/* Letter heading */}
                    <div style={{
                      fontSize: "10px", fontWeight: 700, letterSpacing: "0.1em",
                      textTransform: "uppercase",
                      color: t.accentLight,
                      padding: "12px 8px 4px",
                    }}>
                      {letter}
                    </div>

                    {grouped[letter].map((contact, idx) => {
                      const name = getDisplayName(contact);
                      const sub  = getSubtitle(contact);
                      const isSelected = selected?.id === contact.id;
                      return (
                        <div key={contact.id}>
                          {/* Divider between contacts */}
                          {idx > 0 && (
                            <div style={{ height: "1px", background: t.divider, margin: "0 12px" }} />
                          )}
                          <div
                            onClick={() => setSelected(isSelected ? null : contact)}
                            style={{
                              display: "flex", alignItems: "center", gap: "12px",
                              padding: "10px 12px", borderRadius: "11px",
                              cursor: "pointer", transition: "all 0.15s",
                              background: isSelected ? t.rowSelected : "transparent",
                              outline: isSelected ? `1px solid ${t.accentBorder}` : "none",
                            }}
                            onMouseEnter={e => { if (!isSelected) e.currentTarget.style.background = t.rowHover; }}
                            onMouseLeave={e => { if (!isSelected) e.currentTarget.style.background = "transparent"; }}
                          >
                            <Avatar name={name} avatar={contact.user?.avatar_url} size={38} palettes={t.avatarPalettes} />
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <p style={{ margin: 0, fontSize: "13px", fontWeight: 500, color: t.text, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                                {name}
                              </p>
                              {sub && (
                                <p style={{ margin: "1px 0 0", fontSize: "11px", color: t.textSub, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                                  {sub}
                                </p>
                              )}
                            </div>
                            {isSelected && (
                              <span style={{ width: "5px", height: "5px", borderRadius: "50%", background: t.accent, flexShrink: 0 }} />
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right panel */}
        <div style={{
          flex: 1, position: "relative", overflow: "hidden",
          display: "flex", alignItems: "center", justifyContent: "center",
          background: t.bg, transition: "background 0.3s",
        }}>
          {/* Blobs */}
          <div style={{ position: "absolute", top: "-20%", right: "-8%", width: "480px", height: "480px", borderRadius: "50%", background: `radial-gradient(circle, ${t.accentSoft} 0%, transparent 70%)`, pointerEvents: "none" }} />
          <div style={{ position: "absolute", bottom: "-15%", left: "-5%",  width: "380px", height: "380px", borderRadius: "50%", background: `radial-gradient(circle, rgba(29,84,109,0.07) 0%, transparent 70%)`, pointerEvents: "none" }} />

          {selected ? (
            <ContactDetail contact={selected} t={t} onClose={() => setSelected(null)} onDelete={handleDelete} />
          ) : (
            <div style={{ textAlign: "center", position: "relative", zIndex: 1 }}>
              <div style={{
                width: "68px", height: "68px", borderRadius: "50%",
                background: t.accentSoft, border: `1px solid ${t.accentBorder}`,
                display: "flex", alignItems: "center", justifyContent: "center",
                margin: "0 auto 14px",
              }}>
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke={t.accent} strokeOpacity="0.6" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/>
                  <path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75"/>
                </svg>
              </div>
              <p style={{ color: t.text, fontSize: "15px", fontWeight: 500, margin: "0 0 5px", opacity: 0.7 }}>Your contacts</p>
              <p style={{ color: t.textMuted, fontSize: "13px", margin: 0 }}>Select one to view details</p>
            </div>
          )}
        </div>
      </div>

      {/* Profile panel */}
      {showProfile && <ProfilePanel onClose={() => setShowProfile(false)} />}

      {/* ── Full-width bottom nav ─────────────────────────────────────────── */}
      <BottomNav dark={dark} onToggleTheme={toggleTheme} onProfileClick={() => setShowProfile(true)} />

      {/* ── Add contact modal ─────────────────────────────────────────────── */}
      {showAdd && (
        <div style={{
          position: "fixed", inset: 0, zIndex: 100,
          background: dark ? "rgba(6,30,41,0.78)" : "rgba(6,30,41,0.4)",
          backdropFilter: "blur(10px)",
          display: "flex", alignItems: "center", justifyContent: "center", padding: "20px",
        }}>
          <div style={{
            width: "100%", maxWidth: "360px",
            background: t.card, border: `1px solid ${t.accentBorder}`,
            borderRadius: "20px", padding: "26px",
            boxShadow: t.shadow,
            animation: "detailIn 0.2s ease",
          }}>
            <style>{`@keyframes detailIn { from { opacity:0; transform:translateY(8px); } to { opacity:1; transform:translateY(0); } }`}</style>

            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "22px" }}>
              <h2 style={{ margin: 0, fontSize: "15px", fontWeight: 700, color: t.text }}>New Contact</h2>
              <button onClick={() => { setShowAdd(false); setAddForm({ phone: "", label: "" }); }} style={{
                width: "28px", height: "28px", borderRadius: "50%",
                background: t.accentSoft, border: `1px solid ${t.accentBorder}`,
                color: t.accent, cursor: "pointer",
                display: "flex", alignItems: "center", justifyContent: "center",
                transition: "all 0.2s",
              }}
                onMouseEnter={e => e.currentTarget.style.background = t.rowSelected}
                onMouseLeave={e => e.currentTarget.style.background = t.accentSoft}
              >
                <XIcon />
              </button>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
              {[
                { key: "phone", label: "PHONE NUMBER", placeholder: "+380" },
                { key: "label", label: "LABEL (OPTIONAL)", placeholder: "Work, Friend…" },
              ].map(({ key, label, placeholder }) => (
                <div key={key} style={{ position: "relative" }}>
                  <label style={{
                    position: "absolute", top: "-9px", left: "12px",
                    fontSize: "10px", fontWeight: 700, letterSpacing: "0.06em",
                    color: focused === key ? t.inputFocus : t.textMuted,
                    background: t.labelBg, padding: "0 4px",
                    transition: "color 0.2s", zIndex: 1,
                  }}>
                    {label}
                  </label>
                  <input
                    value={addForm[key]}
                    onChange={(e) => setAddForm((p) => ({ ...p, [key]: e.target.value }))}
                    onFocus={() => setFocused(key)}
                    onBlur={() => setFocused("")}
                    onKeyDown={(e) => e.key === "Enter" && handleAdd()}
                    placeholder={placeholder}
                    style={{
                      width: "100%", boxSizing: "border-box",
                      background: "transparent",
                      border: `1px solid ${focused === key ? t.inputFocus : t.inputBorder}`,
                      borderRadius: "12px", padding: "12px 14px",
                      color: t.text, fontSize: "14px",
                      outline: "none", transition: "border-color 0.2s",
                      fontFamily: "inherit",
                    }}
                  />
                </div>
              ))}
            </div>

            <button
              onClick={handleAdd}
              disabled={adding || !addForm.phone.trim()}
              style={{
                width: "100%", marginTop: "20px", padding: "12px",
                background: adding || !addForm.phone.trim() ? `${t.cta}55` : t.cta,
                border: "none", borderRadius: "12px",
                color: "#F3F4F4", fontSize: "14px", fontWeight: 600,
                cursor: adding || !addForm.phone.trim() ? "not-allowed" : "pointer",
                transition: "all 0.2s", fontFamily: "inherit", letterSpacing: "0.02em",
              }}
              onMouseEnter={e => { if (!adding && addForm.phone.trim()) e.currentTarget.style.background = t.ctaHover; }}
              onMouseLeave={e => { if (!adding && addForm.phone.trim()) e.currentTarget.style.background = t.cta; }}
            >
              {adding ? "Adding…" : "Add Contact"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}