import { type FormEvent, type ReactNode, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { isoMonth, monthName, moveMonth } from "./format";

export function Dialog({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = ref.current; d?.showModal(); return () => d?.close(); }, []);
  return <dialog ref={ref} aria-label={title} onCancel={e => { e.preventDefault(); onClose(); }}>
    <header><h2>{title}</h2><button type="button" className="icon" onClick={onClose} aria-label="Fechar"><X size={20} /></button></header>
    {children}
  </dialog>;
}

/** Formulário com envio, erro e botão de excluir em dois toques. */
export function Form({ onSave, onDelete, saveLabel = "Salvar", children }: { onSave: (form: FormData) => Promise<void>; onDelete?: () => Promise<void>; saveLabel?: string; children: ReactNode }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [confirming, setConfirming] = useState(false);
  async function run(task: () => Promise<void>) {
    setBusy(true); setError("");
    try { await task(); } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  }
  function submit(event: FormEvent<HTMLFormElement>) { event.preventDefault(); const data = new FormData(event.currentTarget); void run(() => onSave(data)); }
  return <form className="form" onSubmit={submit}>
    {children}
    {error && <p className="error" role="alert">{error}</p>}
    <footer>
      {onDelete && <button type="button" className="btn danger" disabled={busy} onClick={() => confirming ? void run(onDelete) : setConfirming(true)}>{confirming ? "Excluir mesmo?" : "Excluir"}</button>}
      <button className="btn" disabled={busy}>{busy ? "Salvando…" : saveLabel}</button>
    </footer>
  </form>;
}

export function MonthPicker({ month, onChange }: { month: string; onChange: (month: string) => void }) {
  return <div className="month">
    <button className="icon" onClick={() => onChange(moveMonth(month, -1))} aria-label="Mês anterior"><ChevronLeft size={20} /></button>
    <strong aria-live="polite">{monthName(month)}</strong>
    <button className="icon" onClick={() => onChange(moveMonth(month, 1))} aria-label="Próximo mês"><ChevronRight size={20} /></button>
    {month !== isoMonth() && <button className="link" onClick={() => onChange(isoMonth())}>Mês atual</button>}
  </div>;
}

export function Tabs<T extends string>({ value, options, onChange, label }: { value: T; options: [T, string][]; onChange: (value: T) => void; label: string }) {
  return <div className="tabs" role="group" aria-label={label}>{options.map(([id, text]) => <button key={id} aria-pressed={id === value} onClick={() => onChange(id)}>{text}</button>)}</div>;
}

export function State({ error, loading, empty, retry }: { error?: string; loading?: boolean; empty?: ReactNode; retry?: () => void }) {
  if (error) return <div className="state" role="alert"><p>{error}</p>{retry && <button className="btn plain small" onClick={retry}>Tentar de novo</button>}</div>;
  if (loading) return <div className="state"><p>Carregando…</p></div>;
  return empty ? <div className="state">{empty}</div> : null;
}
