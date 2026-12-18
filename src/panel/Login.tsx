import { type FormEvent, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import Brand from "../Brand";
import { login, session } from "./api";
import "./panel.css";

export default function Login() {
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  if (session.get()) return <Navigate to="/painel" replace />;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true); setError("");
    try { await login(String(form.get("username")), String(form.get("password"))); navigate("/painel", { replace: true }); }
    catch (e) { setError((e as Error).message); setBusy(false); }
  }

  return <main className="login">
    <form onSubmit={submit} className="form">
      <Brand />
      <h1>Entrar no painel</h1>
      <label>Usuário<input name="username" required autoComplete="username" /></label>
      <label>Senha<input name="password" type="password" required autoComplete="current-password" /></label>
      {error && <p className="error" role="alert">{error}</p>}
      <button className="btn large" disabled={busy}>{busy ? "Entrando…" : "Entrar"}</button>
    </form>
  </main>;
}
