import { useState } from "react";
import { api, type Appointment, type Categories, type Client, type Entry, type Kind, useApi } from "./api";
import { brl, isoDay, maskMoney, maskPhone, readMoney, toLocalInput } from "./format";
import { Dialog, Form } from "./ui";

type Props = { onClose: () => void; onSaved: (message: string) => void };
const money = (value?: string) => ({ inputMode: "numeric" as const, defaultValue: brl(value || 0), onInput: (e: React.FormEvent<HTMLInputElement>) => { e.currentTarget.value = maskMoney(e.currentTarget.value); }, onFocus: (e: React.FocusEvent<HTMLInputElement>) => e.currentTarget.select() });

export function EntryForm({ entry, kind: initialKind = "despesa", onClose, onSaved }: Props & { entry?: Entry; kind?: Kind }) {
  const [kind, setKind] = useState<Kind>(entry?.kind || initialKind);
  const [paid, setPaid] = useState(entry ? entry.status === "pago" : false);
  const categories = useApi<Categories>("categories/").data;
  const income = kind === "receita";

  async function save(form: FormData) {
    const body = {
      kind, description: form.get("description"), amount: readMoney(form.get("amount")), category: form.get("category"), due_date: form.get("due_date"),
      status: paid ? "pago" : "pendente", ...(paid ? { paid_on: form.get("paid_on") } : {}), recurrence: form.get("recurrence"), remind_days_before: Number(form.get("remind") ?? entry?.remind_days_before ?? 3), notes: form.get("notes"),
    };
    await api(entry ? `entries/${entry.id}/` : "entries/", entry ? "PATCH" : "POST", body);
    onSaved(entry ? "Lançamento atualizado." : income ? "Receita cadastrada." : "Despesa cadastrada.");
  }

  return <Dialog title={entry ? "Editar lançamento" : income ? "Nova receita" : "Nova despesa"} onClose={onClose}>
    <Form onSave={save} onDelete={entry && (async () => { await api(`entries/${entry.id}/`, "DELETE"); onSaved("Lançamento excluído."); })}>
      <div className="tabs wide" role="group" aria-label="Tipo">{(["despesa", "receita"] as Kind[]).map(k => <button type="button" key={k} aria-pressed={k === kind} onClick={() => setKind(k)}>{k === "despesa" ? "Despesa" : "Receita"}</button>)}</div>
      <label>Descrição<input name="description" required maxLength={200} defaultValue={entry?.description} placeholder={income ? "Ex.: site da padaria" : "Ex.: conta de luz"} /></label>
      <div className="row">
        <label>Valor<input name="amount" required {...money(entry?.amount)} /></label>
        <label>Vencimento<input name="due_date" type="date" required defaultValue={entry?.due_date || isoDay()} /></label>
      </div>
      <label>Categoria<input name="category" maxLength={60} list="categories" defaultValue={entry?.category} placeholder="Escolha ou escreva" /></label>
      <datalist id="categories">{categories?.[kind].map(c => <option key={c} value={c} />)}</datalist>
      <label className="check"><input type="checkbox" checked={paid} onChange={e => setPaid(e.target.checked)} />{income ? "Já recebi" : "Já paguei"}</label>
      {paid && <label>{income ? "Recebido em" : "Pago em"}<input name="paid_on" type="date" required defaultValue={entry?.paid_on || isoDay()} /></label>}
      <div className="row">
        <label>Repete<select name="recurrence" defaultValue={entry?.recurrence || "nenhuma"}><option value="nenhuma">Não repete</option><option value="semanal">Toda semana</option><option value="mensal">Todo mês</option><option value="anual">Todo ano</option></select></label>
        {!paid && <label>Lembrar<select name="remind" defaultValue={entry?.remind_days_before ?? 3}>{[...new Set([0, 1, 3, 7, 15, entry?.remind_days_before ?? 3])].sort((a, b) => a - b).map(n => <option key={n} value={n}>{n === 0 ? "No dia" : n === 1 ? "1 dia antes" : `${n} dias antes`}</option>)}</select></label>}
      </div>
      <label>Observações<textarea name="notes" rows={2} defaultValue={entry?.notes} /></label>
    </Form>
  </Dialog>;
}

const LEADS: [number, string][] = [[0, "Na hora"], [30, "30 minutos antes"], [60, "1 hora antes"], [180, "3 horas antes"], [1440, "1 dia antes"], [4320, "3 dias antes"]];

export function AppointmentForm({ appointment, onClose, onSaved }: Props & { appointment?: Appointment }) {
  const clients = useApi<Client[]>("clients/").data;
  const lead = appointment?.remind_minutes_before ?? 60;
  const leads = LEADS.some(([n]) => n === lead) ? LEADS : [...LEADS, [lead, `${lead} minutos antes`] as [number, string]];

  async function save(form: FormData) {
    const iso = (name: string) => form.get(name) ? new Date(String(form.get(name))).toISOString() : null;
    const body = { title: form.get("title"), starts_at: iso("starts_at"), ends_at: iso("ends_at"), location: form.get("location"), client: Number(form.get("client")) || null, remind_minutes_before: Number(form.get("remind")), notes: form.get("notes") };
    await api(appointment ? `appointments/${appointment.id}/` : "appointments/", appointment ? "PATCH" : "POST", body);
    onSaved(appointment ? "Compromisso atualizado." : "Compromisso cadastrado.");
  }

  return <Dialog title={appointment ? "Editar compromisso" : "Novo compromisso"} onClose={onClose}>
    <Form onSave={save} onDelete={appointment && (async () => { await api(`appointments/${appointment.id}/`, "DELETE"); onSaved("Compromisso excluído."); })}>
      <label>Título<input name="title" required maxLength={200} defaultValue={appointment?.title} placeholder="Ex.: reunião com a Ana" /></label>
      <div className="row">
        <label>Começa<input name="starts_at" type="datetime-local" required defaultValue={appointment ? toLocalInput(appointment.starts_at) : ""} /></label>
        <label>Termina (opcional)<input name="ends_at" type="datetime-local" defaultValue={appointment?.ends_at ? toLocalInput(appointment.ends_at) : ""} /></label>
      </div>
      <label>Local ou link<input name="location" maxLength={300} defaultValue={appointment?.location} /></label>
      <div className="row">
        <label>Cliente (opcional)<select name="client" key={clients ? "ready" : "loading"} defaultValue={appointment?.client ?? ""}><option value="">Nenhum</option>{clients ? clients.map(c => <option key={c.id} value={c.id}>{c.company}</option>) : appointment?.client && <option value={appointment.client}>{appointment.client_company}</option>}</select></label>
        <label>Lembrar<select name="remind" defaultValue={lead}>{leads.map(([n, text]) => <option key={n} value={n}>{text}</option>)}</select></label>
      </div>
      <label>Observações<textarea name="notes" rows={2} defaultValue={appointment?.notes} /></label>
    </Form>
  </Dialog>;
}

const SERVICES = ["Software sob medida", "Automação", "Agente de IA", "Integrações"];

export function ClientForm({ client, onClose, onSaved }: Props & { client?: Client }) {
  async function save(form: FormData) {
    const body = { company: form.get("company"), full_name: form.get("full_name"), phone: form.get("phone"), email: String(form.get("email")).trim() || null, service: form.get("service"), status: form.get("status"), monthly_value: readMoney(form.get("monthly_value")), billing_day: Number(form.get("billing_day")) || null, system_url: form.get("system_url") };
    await api(client ? `clients/${client.id}/` : "clients/", client ? "PATCH" : "POST", body);
    onSaved(client ? "Cliente atualizado." : "Cliente cadastrado.");
  }
  const services = client && !SERVICES.includes(client.service) ? [client.service, ...SERVICES] : SERVICES;
  return <Dialog title={client ? "Editar cliente" : "Novo cliente"} onClose={onClose}>
    <Form onSave={save}>
      <div className="row">
        <label>Empresa<input name="company" required maxLength={160} defaultValue={client?.company} /></label>
        <label>Responsável<input name="full_name" required maxLength={160} defaultValue={client?.full_name} /></label>
      </div>
      <div className="row">
        <label>WhatsApp<input name="phone" required inputMode="tel" defaultValue={client?.phone} placeholder="(84) 99999-9999" onInput={e => { e.currentTarget.value = maskPhone(e.currentTarget.value); }} /></label>
        <label>E-mail (opcional)<input name="email" type="email" defaultValue={client?.email || ""} /></label>
      </div>
      <div className="row">
        <label>Serviço<select name="service" defaultValue={client?.service}>{services.map(s => <option key={s}>{s}</option>)}</select></label>
        <label>Situação<select name="status" defaultValue={client?.status || "Ativo"}><option value="Ativo">Ativo</option><option value="Onboarding">Em implantação</option><option value="Pausado">Pausado</option></select></label>
      </div>
      <div className="row">
        <label>Mensalidade<input name="monthly_value" {...money(client?.monthly_value)} /></label>
        <label>Dia da cobrança<input name="billing_day" type="number" min={1} max={31} defaultValue={client?.billing_day ?? ""} /></label>
      </div>
      <label>Link do sistema (opcional)<input name="system_url" type="url" defaultValue={client?.system_url} placeholder="https://" /></label>
    </Form>
  </Dialog>;
}
