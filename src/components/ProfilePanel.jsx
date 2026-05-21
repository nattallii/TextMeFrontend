import { useEffect, useRef, useState } from "react";
import axios from "axios";

const profileApi = axios.create({
  baseURL: import.meta.env.VITE_PROFILE_API_URL || "http://localhost:8002",
});
profileApi.interceptors.request.use((config) => {
  const token = localStorage.getItem("access_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// ─── Theme helper (reads from localStorage, same key as other pages) ──────────
function getTheme(dark) {
  return {
    dark,
    panel:        dark ? "#0c2233"               : "#ffffff",
    overlay:      dark ? "rgba(4,14,22,0.55)"    : "rgba(6,30,41,0.25)",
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
    divider:      dark ? "rgba(95,149,152,0.12)" : "rgba(29,84,109,0.07)",
    shadow:       dark ? "0 0 64px rgba(4,14,22,0.7)": "0 0 48px rgba(29,84,109,0.12)",
    avatarPalettes: dark
      ? [["#1a5f6e","#0d3d4a"],["#1e6b6e","#124648"],["#17506b","#0c3347"],["#1d6358","#124039"],["#2a7a7d","#165254"]]
      : [["#1D546D","#245f7a"],["#2a7a7d","#1a5557"],["#1a5276","#1e3d6b"],["#2e6b5e","#235448"],["#5F9598","#4a8588"]],
  };
}

// ─── Icons ────────────────────────────────────────────────────────────────────
const XIcon     = () => <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>;
const EditIcon  = () => <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>;
const CheckIcon = () => <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>;
const CancelIcon= () => <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>;

// ─── Avatar ───────────────────────────────────────────────────────────────────
function Avatar({ name, avatarUrl, size, palettes }) {
  const initials = (name || "?").slice(0, 2).toUpperCase();
  const p = (palettes || [["#1D546D","#0e3347"]])[(name?.charCodeAt(0) || 0) % palettes.length];
  return (
    <div style={{
      width: size, height: size, borderRadius: "50%", flexShrink: 0,
      background: `linear-gradient(135deg, ${p[0]}, ${p[1]})`,
      display: "flex", alignItems: "center", justifyContent: "center",
      fontSize: size * 0.32, fontWeight: 700, color: "#F3F4F4",
      overflow: "hidden", boxShadow: `0 6px 20px ${p[0]}50`,
    }}>
      {avatarUrl
        ? <img src={avatarUrl} alt={name} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
        : initials}
    </div>
  );
}

// ─── ProfilePanel ─────────────────────────────────────────────────────────────
export default function ProfilePanel({ onClose }) {
  const dark = (localStorage.getItem("tm_theme") ?? "light") === "dark";
  const t = getTheme(dark);

  const [profile, setProfile]   = useState(null);
  const [loading, setLoading]   = useState(true);
  const [editing, setEditing]   = useState(false);
  const [form, setForm]         = useState({ username: "", bio: "" });
  const [saving, setSaving]     = useState(false);
  const [uploading, setUploading] = useState(false);
  const [toast, setToast]       = useState(null);
  const [focused, setFocused]   = useState("");
  const [visible, setVisible]   = useState(false);

  const fileRef    = useRef(null);
  const toastTimer = useRef(null);

  // Trigger slide-in on mount
  useEffect(() => { requestAnimationFrame(() => setVisible(true)); }, []);

  const showToast = (msg, type = "success") => {
    setToast({ msg, type });
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 3000);
  };

  useEffect(() => {
    fetchProfile();
    return () => clearTimeout(toastTimer.current);
  }, []);

  const fetchProfile = async () => {
    try {
      const { data } = await profileApi.get("/api/v1/profile/");
      setProfile(data);
      setForm({ username: data.username || "", bio: data.bio || "" });
    } catch { showToast("Failed to load profile.", "error"); }
    finally { setLoading(false); }
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      const { data } = await profileApi.patch("/api/v1/profile/", form);
      setProfile(data);
      setEditing(false);
      showToast("Saved!");
    } catch { showToast("Failed to update.", "error"); }
    finally { setSaving(false); }
  };

  const handleAvatarChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setUploading(true);
      const fd = new FormData();
      fd.append("file", file);
      const { data } = await profileApi.patch("/api/v1/profile/avatar", fd, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setProfile((p) => ({ ...p, avatar_url: data.avatar_url }));
      showToast("Avatar updated!");
    } catch { showToast("Failed to upload.", "error"); }
    finally { setUploading(false); e.target.value = ""; }
  };

  const cancelEdit = () => {
    setEditing(false);
    setForm({ username: profile?.username || "", bio: profile?.bio || "" });
  };

  // Slide out then call onClose
  const handleClose = () => {
    setVisible(false);
    setTimeout(onClose, 280);
  };

  const infoRows = profile ? [
    { label: "Username", value: profile.username ? `@${profile.username}` : "—" },
    { label: "Phone",    value: profile.phone    || "—" },
    { label: "Email",    value: profile.email    || "—" },
  ] : [];

  return (
    <>
      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        .cam-wrap:hover .cam-ovl { opacity: 1 !important; }
      `}</style>

      {/* Backdrop */}
      <div
        onClick={handleClose}
        style={{
          position: "fixed", inset: 0, zIndex: 300,
          background: t.overlay,
          backdropFilter: "blur(3px)",
          opacity: visible ? 1 : 0,
          transition: "opacity 0.28s ease",
        }}
      />

      {/* Panel */}
      <div style={{
        position: "fixed", top: 0, right: 0, bottom: 0, zIndex: 301,
        width: "360px",
        background: t.panel,
        borderLeft: `1px solid ${t.border}`,
        boxShadow: t.shadow,
        display: "flex", flexDirection: "column",
        fontFamily: "'DM Sans','Helvetica Neue',sans-serif",
        transform: visible ? "translateX(0)" : "translateX(100%)",
        transition: "transform 0.28s cubic-bezier(0.4,0,0.2,1)",
        overflowY: "auto",
      }}>

        {/* Toast inside panel */}
        {toast && (
          <div style={{
            position: "absolute", top: "12px", left: "50%", transform: "translateX(-50%)",
            zIndex: 10, padding: "8px 16px", borderRadius: "10px",
            fontSize: "12px", fontWeight: 500, whiteSpace: "nowrap",
            background: toast.type === "error" ? "rgba(229,115,115,0.12)" : t.accentSoft,
            border: `1px solid ${toast.type === "error" ? "rgba(229,115,115,0.25)" : t.accentBorder}`,
            color: toast.type === "error" ? "#e57373" : t.accent,
          }}>
            {toast.msg}
          </div>
        )}

        {loading ? (
          <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center" }}>
            <div style={{ width: 22, height: 22, borderRadius: "50%", border: `2px solid ${t.accentSoft}`, borderTopColor: t.accent, animation: "spin 0.8s linear infinite" }} />
          </div>
        ) : (
          <div style={{ padding: "28px 24px", display: "flex", flexDirection: "column", gap: "0", flex: 1 }}>

            {/* Close button */}
            <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: "24px" }}>
              <button
                onClick={handleClose}
                style={{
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
            </div>

            {/* Avatar */}
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", paddingBottom: "24px", borderBottom: `1px solid ${t.divider}`, marginBottom: "4px" }}>
              <div
                className="cam-wrap"
                onClick={() => fileRef.current?.click()}
                style={{ position: "relative", cursor: "pointer", marginBottom: "12px" }}
              >
                <Avatar name={profile?.username} avatarUrl={profile?.avatar_url} size={68} palettes={t.avatarPalettes} />
                <div className="cam-ovl" style={{
                  position: "absolute", inset: 0, borderRadius: "50%",
                  background: "rgba(6,30,41,0.5)",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  opacity: 0, transition: "opacity 0.2s",
                }}>
                  {uploading
                    ? <div style={{ width: 16, height: 16, borderRadius: "50%", border: "2px solid rgba(255,255,255,0.3)", borderTopColor: "#fff", animation: "spin 0.8s linear infinite" }} />
                    : <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z"/><circle cx="12" cy="13" r="4"/></svg>
                  }
                </div>
                {/* Camera badge */}
                <div style={{
                  position: "absolute", bottom: 1, right: 1,
                  width: "18px", height: "18px", borderRadius: "50%",
                  background: t.panel, border: `1px solid ${t.border}`,
                  display: "flex", alignItems: "center", justifyContent: "center",
                  color: t.accent, pointerEvents: "none",
                }}>
                  <svg width="8" height="8" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z"/><circle cx="12" cy="13" r="4"/></svg>
                </div>
              </div>
              <input ref={fileRef} type="file" accept="image/*" style={{ display: "none" }} onChange={handleAvatarChange} />

              <h2 style={{ margin: "0 0 3px", fontSize: "16px", fontWeight: 700, letterSpacing: "-0.3px", color: t.text, textAlign: "center" }}>
                {profile?.username || "Unknown"}
              </h2>
              {profile?.bio && (
                <p style={{ margin: "0 0 8px", fontSize: "12px", color: t.textSub, textAlign: "center", lineHeight: 1.5 }}>
                  {profile.bio}
                </p>
              )}
              <div style={{ display: "flex", alignItems: "center", gap: "5px" }}>
                <span style={{ width: "5px", height: "5px", borderRadius: "50%", background: "#4caf7d", boxShadow: "0 0 5px #4caf7d" }} />
                <span style={{ fontSize: "10px", color: "#4caf7d", fontWeight: 600, letterSpacing: "0.05em", textTransform: "uppercase" }}>online</span>
              </div>
            </div>

            {/* Info rows */}
            <div style={{ paddingTop: "4px", marginBottom: "20px" }}>
              {infoRows.map(({ label, value }, i) => (
                <div key={label}>
                  {i > 0 && <div style={{ height: "1px", background: t.divider, margin: "0 2px" }} />}
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 4px" }}>
                    <span style={{ fontSize: "10px", fontWeight: 700, letterSpacing: "0.07em", textTransform: "uppercase", color: t.accentLight }}>
                      {label}
                    </span>
                    <span style={{ fontSize: "13px", color: t.text, fontWeight: 500 }}>{value}</span>
                  </div>
                </div>
              ))}
            </div>

            {/* Edit form (inline) */}
            {editing ? (
              <div style={{ marginBottom: "12px" }}>
                <div style={{
                  background: dark ? "rgba(95,149,152,0.05)" : "rgba(29,84,109,0.04)",
                  border: `1px solid ${t.border}`,
                  borderRadius: "14px", overflow: "hidden",
                  marginBottom: "12px",
                }}>
                  {[
                    { key: "username", label: "USERNAME", placeholder: "john_doe" },
                    { key: "bio", label: "BIO", placeholder: "Something about you…", multiline: true },
                  ].map(({ key, label, placeholder, multiline }, i) => (
                    <div key={key}>
                      {i > 0 && <div style={{ height: "1px", background: t.divider }} />}
                      <div style={{ padding: "12px 16px" }}>
                        <label style={{
                          display: "block", fontSize: "10px", fontWeight: 700,
                          letterSpacing: "0.07em", textTransform: "uppercase",
                          color: focused === key ? t.accent : t.accentLight,
                          marginBottom: "6px", transition: "color 0.2s",
                        }}>
                          {label}
                        </label>
                        {multiline ? (
                          <textarea
                            value={form[key]}
                            onChange={(e) => setForm((p) => ({ ...p, [key]: e.target.value }))}
                            onFocus={() => setFocused(key)}
                            onBlur={() => setFocused("")}
                            rows={3}
                            placeholder={placeholder}
                            style={{
                              width: "100%", boxSizing: "border-box",
                              background: "transparent", border: "none",
                              color: t.text, fontSize: "13px",
                              outline: "none", resize: "none",
                              fontFamily: "inherit", lineHeight: 1.6,
                            }}
                          />
                        ) : (
                          <input
                            value={form[key]}
                            onChange={(e) => setForm((p) => ({ ...p, [key]: e.target.value }))}
                            onFocus={() => setFocused(key)}
                            onBlur={() => setFocused("")}
                            placeholder={placeholder}
                            style={{
                              width: "100%", boxSizing: "border-box",
                              background: "transparent", border: "none",
                              color: t.text, fontSize: "13px",
                              outline: "none", fontFamily: "inherit",
                            }}
                          />
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                <div style={{ display: "flex", gap: "8px" }}>
                  <button
                    onClick={handleSave}
                    disabled={saving}
                    style={{
                      flex: 1, padding: "10px",
                      background: saving ? `${t.cta}70` : t.cta,
                      border: "none", borderRadius: "10px",
                      display: "flex", alignItems: "center", justifyContent: "center", gap: "6px",
                      color: "#F3F4F4", fontSize: "13px", fontWeight: 600,
                      cursor: saving ? "not-allowed" : "pointer",
                      transition: "all 0.2s", fontFamily: "inherit",
                    }}
                    onMouseEnter={e => { if (!saving) e.currentTarget.style.background = t.ctaHover; }}
                    onMouseLeave={e => { if (!saving) e.currentTarget.style.background = t.cta; }}
                  >
                    <CheckIcon /> {saving ? "Saving…" : "Save"}
                  </button>
                  <button
                    onClick={cancelEdit}
                    style={{
                      width: "42px", padding: "10px",
                      background: "none", border: `1px solid ${t.border}`,
                      borderRadius: "10px",
                      display: "flex", alignItems: "center", justifyContent: "center",
                      color: t.textMuted, cursor: "pointer",
                      transition: "all 0.2s",
                    }}
                    onMouseEnter={e => { e.currentTarget.style.borderColor = t.accent; e.currentTarget.style.color = t.accent; }}
                    onMouseLeave={e => { e.currentTarget.style.borderColor = t.border; e.currentTarget.style.color = t.textMuted; }}
                  >
                    <CancelIcon />
                  </button>
                </div>
              </div>
            ) : (
              <button
                onClick={() => setEditing(true)}
                style={{
                  width: "100%", padding: "10px",
                  background: t.accentSoft, border: `1px solid ${t.accentBorder}`,
                  borderRadius: "10px",
                  display: "flex", alignItems: "center", justifyContent: "center", gap: "6px",
                  color: t.accent, fontSize: "13px", fontWeight: 600,
                  cursor: "pointer", transition: "all 0.2s", fontFamily: "inherit",
                }}
                onMouseEnter={e => e.currentTarget.style.background = dark ? "rgba(95,149,152,0.17)" : "rgba(29,84,109,0.12)"}
                onMouseLeave={e => e.currentTarget.style.background = t.accentSoft}
              >
                <EditIcon /> Edit profile
              </button>
            )}

          </div>
        )}
      </div>
    </>
  );
}