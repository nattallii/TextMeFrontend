import { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../utils/axios";

function useTheme() {
  const [dark, setDark] = useState(() => (localStorage.getItem("tm_theme") ?? "light") === "dark");
  const toggle = () => setDark(d => { localStorage.setItem("tm_theme", d ? "light" : "dark"); return !d; });
  return [dark, toggle];
}

function getTheme(dark) {
  return {
    dark,
    bg:           dark ? "#061E29"                : "#f0f4f5",
    card:         dark ? "#0b2a38"                : "#ffffff",
    border:       dark ? "rgba(95,149,152,0.18)"  : "rgba(29,84,109,0.14)",
    text:         dark ? "#e8f4f5"                : "#061E29",
    textMuted:    dark ? "rgba(180,215,218,0.5)"  : "rgba(6,30,41,0.4)",
    accent:       dark ? "#5F9598"                : "#1D546D",
    accentLight:  dark ? "#8dcdd0"                : "#2a7a7d",
    accentSoft:   dark ? "rgba(95,149,152,0.12)"  : "rgba(29,84,109,0.07)",
    accentBorder: dark ? "rgba(95,149,152,0.28)"  : "rgba(29,84,109,0.18)",
    cta:          "#1D546D",
    ctaHover:     "#5F9598",
    inputBorder:  dark ? "rgba(95,149,152,0.3)"   : "rgba(29,84,109,0.22)",
    inputFocus:   dark ? "#5F9598"                : "#1D546D",
    labelBg:      dark ? "#0b2a38"                : "#ffffff",
    shadow:       dark ? "0 32px 80px rgba(6,30,41,0.6)" : "0 32px 80px rgba(29,84,109,0.1)",
  };
}

const SunIcon  = () => <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>;
const MoonIcon = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>;

function LogoMark({ dark }) {
  const accent = dark ? "#5F9598" : "#1D546D";
  const bg     = dark ? "#1D546D" : "#5F9598";
  return (
    <svg width="44" height="44" viewBox="0 0 48 48" fill="none">
      <rect width="48" height="48" rx="13" fill={bg}/>
      <path d="M10 14C10 12.343 11.343 11 13 11H35C36.657 11 38 12.343 38 14V28C38 29.657 36.657 31 35 31H27L20 37V31H13C11.343 31 10 29.657 10 28V14Z" fill="white" fillOpacity="0.92"/>
      <circle cx="18" cy="21" r="2.2" fill={accent}/>
      <circle cx="24" cy="21" r="2.2" fill={accent}/>
      <circle cx="30" cy="21" r="2.2" fill={accent}/>
    </svg>
  );
}

export default function ForgotPassword() {
  const navigate = useNavigate();
  const [dark, toggleTheme] = useTheme();
  const t = getTheme(dark);

  const [email, setEmail]     = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent]       = useState(false);
  const [error, setError]     = useState("");
  const [focused, setFocused] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);

  // Countdown timer for resend button
  const startCooldown = () => {
    setResendCooldown(60);
    const interval = setInterval(() => {
      setResendCooldown(s => {
        if (s <= 1) { clearInterval(interval); return 0; }
        return s - 1;
      });
    }, 1000);
  };

  const doSend = async (emailToSend) => {
    setLoading(true); setError("");
    try {
      await api.post("/api/v1/auth/forgot-password", { email: emailToSend.trim() });
      setSent(true);
      startCooldown();
    } catch (err) {
      setError(err.response?.data?.detail || err.response?.data?.message || "Something went wrong.");
    } finally { setLoading(false); }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    await doSend(email);
  };

  const handleResend = async () => {
    if (resendCooldown > 0) return;
    await doSend(email);
  };

  return (
    <div style={{ minHeight: "100vh", background: t.bg, display: "flex", alignItems: "center", justifyContent: "center", padding: "24px", fontFamily: "'DM Sans','Helvetica Neue',sans-serif", transition: "background 0.3s", position: "relative", overflow: "hidden" }}>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } } @keyframes fadeUp { from { opacity:0; transform:translateY(12px); } to { opacity:1; transform:translateY(0); } }`}</style>

      {/* BG blobs */}
      <div style={{ position: "fixed", top: "-20%", right: "-10%", width: "500px", height: "500px", borderRadius: "50%", background: dark ? "radial-gradient(circle,rgba(95,149,152,0.07) 0%,transparent 70%)" : "radial-gradient(circle,rgba(29,84,109,0.06) 0%,transparent 70%)", pointerEvents: "none" }}/>
      <div style={{ position: "fixed", bottom: "-15%", left: "-8%", width: "400px", height: "400px", borderRadius: "50%", background: dark ? "radial-gradient(circle,rgba(29,84,109,0.1) 0%,transparent 70%)" : "radial-gradient(circle,rgba(95,149,152,0.08) 0%,transparent 70%)", pointerEvents: "none" }}/>

      {/* Theme toggle */}
      <button onClick={toggleTheme} style={{ position: "fixed", top: "20px", right: "20px", width: 38, height: 38, borderRadius: "50%", background: t.accentSoft, border: `1px solid ${t.accentBorder}`, color: t.accent, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", transition: "all 0.2s", zIndex: 100 }}
        onMouseEnter={e => e.currentTarget.style.transform = "scale(1.1)"} onMouseLeave={e => e.currentTarget.style.transform = "scale(1)"}>
        {dark ? <SunIcon/> : <MoonIcon/>}
      </button>

      <div style={{ width: "100%", maxWidth: "380px", background: t.card, border: `1px solid ${t.border}`, borderRadius: "24px", padding: "40px 36px", boxShadow: t.shadow, display: "flex", flexDirection: "column", alignItems: "center", gap: "28px", transition: "background 0.3s", animation: "fadeUp 0.4s ease" }}>

        {/* Header */}
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "14px" }}>
          <LogoMark dark={dark}/>
          <div style={{ textAlign: "center" }}>
            <h1 style={{ margin: 0, fontSize: "20px", fontWeight: 700, letterSpacing: "-0.4px", color: t.text }}>
              {sent ? "Check your email" : "Forgot password?"}
            </h1>
            <p style={{ margin: "8px 0 0", fontSize: "13px", color: t.textMuted, lineHeight: 1.55, maxWidth: "260px" }}>
              {sent
                ? <>We sent a reset link to <span style={{ color: t.accent, fontWeight: 600 }}>{email}</span>. Click the link to set a new password.</>
                : "Enter your email and we'll send you a reset link."}
            </p>
          </div>
        </div>

        {/* Sent state */}
        {sent ? (
          <div style={{ width: "100%", display: "flex", flexDirection: "column", gap: "12px" }}>
            {/* Email icon */}
            <div style={{ display: "flex", justifyContent: "center", marginBottom: "4px" }}>
              <div style={{ width: 52, height: 52, borderRadius: "50%", background: t.accentSoft, border: `1px solid ${t.accentBorder}`, display: "flex", alignItems: "center", justifyContent: "center", color: t.accent }}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
                  <polyline points="22,6 12,13 2,6"/>
                </svg>
              </div>
            </div>

            {error && (
              <div style={{ padding: "9px 14px", borderRadius: "11px", background: "rgba(229,115,115,0.08)", border: "1px solid rgba(229,115,115,0.2)", color: "#e57373", fontSize: "12px", textAlign: "center" }}>
                {error}
              </div>
            )}

            <button onClick={() => navigate("/auth")} style={{ width: "100%", padding: "13px", background: t.cta, border: "none", borderRadius: "13px", color: "#F3F4F4", fontSize: "14px", fontWeight: 600, cursor: "pointer", fontFamily: "inherit", transition: "all 0.2s" }}
              onMouseEnter={e => e.currentTarget.style.background = t.ctaHover} onMouseLeave={e => e.currentTarget.style.background = t.cta}>
              Back to Sign In
            </button>

            <button
              onClick={handleResend}
              disabled={resendCooldown > 0 || loading}
              style={{ background: "none", border: "none", color: resendCooldown > 0 ? t.textMuted : t.accent, fontSize: "12px", fontWeight: 600, cursor: resendCooldown > 0 ? "default" : "pointer", fontFamily: "inherit", padding: "4px", transition: "color 0.2s" }}
            >
              {loading ? "Sending…" : resendCooldown > 0 ? `Resend in ${resendCooldown}s` : "Resend email"}
            </button>
          </div>
        ) : (
          /* Form state */
          <form onSubmit={handleSubmit} style={{ width: "100%", display: "flex", flexDirection: "column", gap: "16px" }}>
            <div style={{ position: "relative" }}>
              <label style={{ position: "absolute", top: "-9px", left: "12px", fontSize: "11px", fontWeight: 600, letterSpacing: "0.04em", textTransform: "uppercase", color: focused ? t.inputFocus : t.textMuted, background: t.labelBg, padding: "0 4px", transition: "color 0.2s", zIndex: 1 }}>
                Email
              </label>
              <input
                type="email" value={email}
                onChange={e => { setEmail(e.target.value); setError(""); }}
                onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
                placeholder="you@example.com" required
                style={{ width: "100%", boxSizing: "border-box", background: "transparent", border: `1px solid ${focused ? t.inputFocus : t.inputBorder}`, borderRadius: "12px", padding: "13px 16px", color: t.text, fontSize: "14px", outline: "none", transition: "border-color 0.2s", fontFamily: "inherit" }}
              />
            </div>

            {error && (
              <div style={{ padding: "9px 14px", borderRadius: "11px", background: "rgba(229,115,115,0.08)", border: "1px solid rgba(229,115,115,0.2)", color: "#e57373", fontSize: "12px", textAlign: "center" }}>
                {error}
              </div>
            )}

            <button type="submit" disabled={loading || !email.trim()} style={{ width: "100%", padding: "13px", background: loading || !email.trim() ? `${t.cta}55` : t.cta, border: "none", borderRadius: "13px", color: "#F3F4F4", fontSize: "14px", fontWeight: 600, cursor: loading || !email.trim() ? "not-allowed" : "pointer", fontFamily: "inherit", transition: "all 0.2s", display: "flex", alignItems: "center", justifyContent: "center", gap: "8px" }}
              onMouseEnter={e => { if (!loading && email.trim()) e.currentTarget.style.background = t.ctaHover; }} onMouseLeave={e => { if (!loading && email.trim()) e.currentTarget.style.background = t.cta; }}>
              {loading
                ? <><div style={{ width: 14, height: 14, borderRadius: "50%", border: "2px solid rgba(255,255,255,0.3)", borderTopColor: "#fff", animation: "spin 0.8s linear infinite" }}/> Sending…</>
                : "Send Reset Link"
              }
            </button>

            <p style={{ textAlign: "center", color: t.textMuted, fontSize: "12px", margin: 0 }}>
              Remember your password?{" "}
              <button type="button" onClick={() => navigate("/auth")} style={{ background: "none", border: "none", color: t.accent, fontSize: "12px", fontWeight: 600, cursor: "pointer", fontFamily: "inherit", transition: "color 0.2s" }}
                onMouseEnter={e => e.currentTarget.style.color = t.accentLight} onMouseLeave={e => e.currentTarget.style.color = t.accent}>
                Sign in
              </button>
            </p>
          </form>
        )}
      </div>

      <p style={{ position: "fixed", bottom: "16px", color: t.textMuted, fontSize: "11px", letterSpacing: "0.03em" }}>
        TextMe © {new Date().getFullYear()}
      </p>
    </div>
  );
}