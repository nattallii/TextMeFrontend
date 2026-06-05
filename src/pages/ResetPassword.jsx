import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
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
const EyeIcon  = ({ off }) => off
  ? <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></svg>
  : <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>;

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

// Password strength: returns 0-4
function getStrength(pwd) {
  let score = 0;
  if (pwd.length >= 8)          score++;
  if (/[A-Z]/.test(pwd))        score++;
  if (/[0-9]/.test(pwd))        score++;
  if (/[^A-Za-z0-9]/.test(pwd)) score++;
  return score;
}
const strengthLabel = ["", "Weak", "Fair", "Good", "Strong"];
const strengthColor = ["", "#e57373", "#ffb74d", "#5F9598", "#4caf7d"];

export default function ResetPassword() {
  const navigate       = useNavigate();
  const [searchParams] = useSearchParams();
  const token          = searchParams.get("token") || "";

  const [dark, toggleTheme] = useTheme();
  const t = getTheme(dark);

  const [password, setPassword] = useState("");
  const [confirm, setConfirm]   = useState("");
  const [showPwd, setShowPwd]   = useState(false);
  const [loading, setLoading]   = useState(false);
  const [done, setDone]         = useState(false);
  const [error, setError]       = useState("");
  const [focused, setFocused]   = useState("");

  const mismatch  = confirm && password !== confirm;
  const strength  = getStrength(password);
  const valid     = password.length >= 8 && password === confirm && token;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!valid) return;
    setLoading(true); setError("");
    try {
      await api.post("/api/v1/auth/reset-password", { token, new_password: password });
      setDone(true);
    } catch (err) {
      const msg = err.response?.data?.detail || err.response?.data?.message || "";
      if (msg.toLowerCase().includes("expired"))
        setError("This link has expired. Please request a new one.");
      else if (msg.toLowerCase().includes("used"))
        setError("This link has already been used. Please request a new one.");
      else if (msg.toLowerCase().includes("not found"))
        setError("Invalid reset link. Please request a new one.");
      else
        setError(msg || "Something went wrong. Please try again.");
    } finally { setLoading(false); }
  };

  const inputStyle = (key) => ({
    width: "100%", boxSizing: "border-box",
    background: "transparent",
    border: `1px solid ${
      focused === key ? t.inputFocus
      : mismatch && key === "confirm" ? "rgba(229,115,115,0.5)"
      : t.inputBorder
    }`,
    borderRadius: "12px",
    padding: "13px 44px 13px 16px",
    color: t.text, fontSize: "14px",
    outline: "none", transition: "border-color 0.2s",
    fontFamily: "inherit",
  });

  return (
    <div style={{ minHeight: "100vh", background: t.bg, display: "flex", alignItems: "center", justifyContent: "center", padding: "24px", fontFamily: "'DM Sans','Helvetica Neue',sans-serif", transition: "background 0.3s", position: "relative", overflow: "hidden" }}>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } } @keyframes fadeUp { from { opacity:0; transform:translateY(12px); } to { opacity:1; transform:translateY(0); } }`}</style>

      <div style={{ position: "fixed", top: "-20%", right: "-10%", width: "500px", height: "500px", borderRadius: "50%", background: dark ? "radial-gradient(circle,rgba(95,149,152,0.07) 0%,transparent 70%)" : "radial-gradient(circle,rgba(29,84,109,0.06) 0%,transparent 70%)", pointerEvents: "none" }}/>
      <div style={{ position: "fixed", bottom: "-15%", left: "-8%", width: "400px", height: "400px", borderRadius: "50%", background: dark ? "radial-gradient(circle,rgba(29,84,109,0.1) 0%,transparent 70%)" : "radial-gradient(circle,rgba(95,149,152,0.08) 0%,transparent 70%)", pointerEvents: "none" }}/>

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
              {done ? "Password updated" : "Set new password"}
            </h1>
            <p style={{ margin: "8px 0 0", fontSize: "13px", color: t.textMuted, lineHeight: 1.55, maxWidth: "260px" }}>
              {done
                ? "Your password has been changed. All other sessions have been signed out."
                : "Choose a strong password of at least 8 characters."}
            </p>
          </div>
        </div>

        {/* ── Done ── */}
        {done && (
          <div style={{ width: "100%", display: "flex", flexDirection: "column", gap: "12px", alignItems: "center" }}>
            <div style={{ width: 52, height: 52, borderRadius: "50%", background: "rgba(76,175,125,0.12)", border: "1px solid rgba(76,175,125,0.3)", display: "flex", alignItems: "center", justifyContent: "center", color: "#4caf7d", marginBottom: "4px" }}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
            </div>
            <button onClick={() => navigate("/auth")} style={{ width: "100%", padding: "13px", background: t.cta, border: "none", borderRadius: "13px", color: "#F3F4F4", fontSize: "14px", fontWeight: 600, cursor: "pointer", fontFamily: "inherit", transition: "all 0.2s" }}
              onMouseEnter={e => e.currentTarget.style.background = t.ctaHover} onMouseLeave={e => e.currentTarget.style.background = t.cta}>
              Sign In
            </button>
          </div>
        )}

        {/* ── No token ── */}
        {!done && !token && (
          <div style={{ width: "100%", textAlign: "center", display: "flex", flexDirection: "column", gap: "12px" }}>
            <div style={{ padding: "14px", borderRadius: "12px", background: "rgba(229,115,115,0.08)", border: "1px solid rgba(229,115,115,0.2)" }}>
              <p style={{ margin: "0 0 8px", color: "#e57373", fontSize: "13px", fontWeight: 600 }}>Invalid reset link</p>
              <p style={{ margin: 0, color: "#e57373", fontSize: "12px", opacity: 0.8 }}>This link is missing the reset token. Please request a new one.</p>
            </div>
            <button onClick={() => navigate("/forgot-password")} style={{ width: "100%", padding: "13px", background: t.cta, border: "none", borderRadius: "13px", color: "#F3F4F4", fontSize: "14px", fontWeight: 600, cursor: "pointer", fontFamily: "inherit", transition: "all 0.2s" }}
              onMouseEnter={e => e.currentTarget.style.background = t.ctaHover} onMouseLeave={e => e.currentTarget.style.background = t.cta}>
              Request New Link
            </button>
          </div>
        )}

        {/* ── Form ── */}
        {!done && token && (
          <form onSubmit={handleSubmit} style={{ width: "100%", display: "flex", flexDirection: "column", gap: "16px" }}>

            {/* New password */}
            <div style={{ position: "relative" }}>
              <label style={{ position: "absolute", top: "-9px", left: "12px", fontSize: "11px", fontWeight: 600, letterSpacing: "0.04em", textTransform: "uppercase", color: focused === "pwd" ? t.inputFocus : t.textMuted, background: t.labelBg, padding: "0 4px", zIndex: 1, transition: "color 0.2s" }}>
                New Password
              </label>
              <input
                type={showPwd ? "text" : "password"}
                value={password}
                onChange={e => { setPassword(e.target.value); setError(""); }}
                onFocus={() => setFocused("pwd")} onBlur={() => setFocused("")}
                placeholder="Min. 8 characters" required
                style={inputStyle("pwd")}
              />
              <button type="button" onClick={() => setShowPwd(v => !v)} style={{ position: "absolute", right: "12px", top: "50%", transform: "translateY(-50%)", background: "none", border: "none", color: t.textMuted, cursor: "pointer", padding: "2px", display: "flex" }}>
                <EyeIcon off={showPwd}/>
              </button>
            </div>

            {/* Strength bar */}
            {password.length > 0 && (
              <div>
                <div style={{ display: "flex", gap: "4px", marginBottom: "5px" }}>
                  {[1,2,3,4].map(i => (
                    <div key={i} style={{ flex: 1, height: "3px", borderRadius: "2px", background: i <= strength ? strengthColor[strength] : dark ? "rgba(95,149,152,0.15)" : "rgba(29,84,109,0.1)", transition: "background 0.3s" }}/>
                  ))}
                </div>
                {password.length < 8
                  ? <p style={{ margin: 0, fontSize: "11px", color: "rgba(229,115,115,0.85)" }}>At least 8 characters required</p>
                  : <p style={{ margin: 0, fontSize: "11px", color: strengthColor[strength], fontWeight: 600 }}>{strengthLabel[strength]}</p>
                }
              </div>
            )}

            {/* Confirm password */}
            <div style={{ position: "relative" }}>
              <label style={{ position: "absolute", top: "-9px", left: "12px", fontSize: "11px", fontWeight: 600, letterSpacing: "0.04em", textTransform: "uppercase", color: mismatch ? "#e57373" : focused === "confirm" ? t.inputFocus : t.textMuted, background: t.labelBg, padding: "0 4px", zIndex: 1, transition: "color 0.2s" }}>
                {mismatch ? "Passwords don't match" : "Confirm Password"}
              </label>
              <input
                type={showPwd ? "text" : "password"}
                value={confirm}
                onChange={e => { setConfirm(e.target.value); setError(""); }}
                onFocus={() => setFocused("confirm")} onBlur={() => setFocused("")}
                placeholder="Repeat password" required
                style={inputStyle("confirm")}
              />
            </div>

            {error && (
              <div style={{ padding: "9px 14px", borderRadius: "11px", background: "rgba(229,115,115,0.08)", border: "1px solid rgba(229,115,115,0.2)", color: "#e57373", fontSize: "12px", textAlign: "center" }}>
                {error}
                {(error.includes("expired") || error.includes("used") || error.includes("Invalid")) && (
                  <button type="button" onClick={() => navigate("/forgot-password")} style={{ display: "block", margin: "6px auto 0", background: "none", border: "none", color: "#e57373", fontSize: "11px", fontWeight: 700, textDecoration: "underline", cursor: "pointer", fontFamily: "inherit" }}>
                    Request a new link →
                  </button>
                )}
              </div>
            )}

            <button type="submit" disabled={loading || !valid} style={{ width: "100%", padding: "13px", background: loading || !valid ? `${t.cta}55` : t.cta, border: "none", borderRadius: "13px", color: "#F3F4F4", fontSize: "14px", fontWeight: 600, cursor: loading || !valid ? "not-allowed" : "pointer", fontFamily: "inherit", transition: "all 0.2s", display: "flex", alignItems: "center", justifyContent: "center", gap: "8px" }}
              onMouseEnter={e => { if (!loading && valid) e.currentTarget.style.background = t.ctaHover; }} onMouseLeave={e => { if (!loading && valid) e.currentTarget.style.background = t.cta; }}>
              {loading
                ? <><div style={{ width: 14, height: 14, borderRadius: "50%", border: "2px solid rgba(255,255,255,0.3)", borderTopColor: "#fff", animation: "spin 0.8s linear infinite" }}/> Updating…</>
                : "Update Password"
              }
            </button>

            <p style={{ textAlign: "center", color: t.textMuted, fontSize: "12px", margin: 0 }}>
              <button type="button" onClick={() => navigate("/auth")} style={{ background: "none", border: "none", color: t.accent, fontSize: "12px", fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>
                Back to Sign In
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