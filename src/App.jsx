import { useState } from 'react'
import './App.css'
import AuthPage from "./pages/AuthPage";
//import ChatsPage from "./pages/ChatsPage";
import Chat from "./pages/Chat";
import ContactsPage from "./pages/ContactsPage";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import VerifyEmail from "./pages/VerifyEmail";

import { Routes, Route, useNavigate } from "react-router-dom";

function App() {
  return (
    <Routes>
      <Route path="/" element={<AuthWrapper />} />
      <Route path="/verify" element={<VerifyEmail />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password"  element={<ResetPassword />} />
      <Route path="/chats" element={<Chat/>} />
      <Route path="/contacts" element={<ContactsPage />} />
    </Routes>
  );
}

function AuthWrapper() {
  const navigate = useNavigate();

  return (
    <AuthPage
      onAuthenticated={() => navigate("/chats")}
      onVerify={(data) => {
        localStorage.setItem("verify_email", data.email || "");
        navigate("/verify");
      }}
    />
  );
}

export default App;




