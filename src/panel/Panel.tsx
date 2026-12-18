import { useCallback, useEffect, useRef, useState } from "react";
import { Navigate, NavLink, useNavigate, useParams } from "react-router-dom";
import { ArrowLeftRight, CalendarDays, House, LogOut, Receipt, Settings, Users } from "lucide-react";
import Brand from "../Brand";
import { session } from "./api";
import { Agenda, Charges, Clients, Finance, Home, SettingsPage } from "./pages";
import "./panel.css";

const pages = [
  { path: "", label: "Início", icon: House, Page: Home },
  { path: "financeiro", label: "Financeiro", icon: ArrowLeftRight, Page: Finance },
  { path: "agenda", label: "Agenda", icon: CalendarDays, Page: Agenda },
  { path: "clientes", label: "Clientes", icon: Users, Page: Clients },
  { path: "cobrancas", label: "Cobranças", icon: Receipt, Page: Charges },
  { path: "configuracoes", label: "Ajustes", icon: Settings, Page: SettingsPage },
];

export default function Panel() {
  const { page = "" } = useParams();
  const navigate = useNavigate();
  const [notice, setNotice] = useState("");
  const timer = useRef(0);
  const notify = useCallback((message: string) => { setNotice(message); clearTimeout(timer.current); timer.current = window.setTimeout(() => setNotice(""), 4000); }, []);
  useEffect(() => () => clearTimeout(timer.current), []);
  if (!session.get()) return <Navigate to="/login" replace />;
  const current = pages.find(p => p.path === page);
  if (!current) return <Navigate to="/painel" replace />;

  return <div className="app">
    <aside>
      <Brand href="/painel" />
      <nav aria-label="Painel">{pages.map(({ path, label, icon: Icon }) => <NavLink key={path} end to={`/painel${path && `/${path}`}`}><Icon size={20} aria-hidden /><span>{label}</span></NavLink>)}</nav>
      <button className="exit" onClick={() => { session.clear(); navigate("/login", { replace: true }); }}><LogOut size={18} aria-hidden />Sair</button>
    </aside>
    <main><current.Page notify={notify} /></main>
    <div className="toast" role="status">{notice && <span>{notice}</span>}</div>
  </div>;
}
