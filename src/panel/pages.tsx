import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowDownLeft, ArrowUpRight, CalendarDays, Check, Copy, ExternalLink, MessageCircle, Pencil, Plus, Receipt, Repeat } from "lucide-react";
import { api, apiUrl, type ApiKey, type Appointment, type BillingSettings, type Charge, type Client, type Entry, type Kind, type Message, type Reminder, type Summary, useApi } from "./api";
import Chart from "./Chart";
import { AppointmentForm, ClientForm, EntryForm } from "./forms";
import { brl, day, isoDay, isoMonth, shortDate, time, when, whatsappLink } from "./format";
import { Dialog, Form, MonthPicker, State, Tabs } from "./ui";

export type Notify = (message: string) => void;
type PageProps = { notify: Notify };

/** Executa uma ação e mostra o resultado no aviso. */
function useAction(notify: Notify) {
  const [busy, setBusy] = useState<string | null>(null);
  return { busy, run: async (id: string, task: () => Promise<string>) => { setBusy(id); try { notify(await task()); } catch (e) { notify((e as Error).message); } finally { setBusy(null); } } };
}

const reminderLabel = { conta_a_pagar: "A pagar", conta_a_receber: "A receber", cobranca: "Mensalidade", compromisso: "Compromisso" };
const reminderIcon = { conta_a_pagar: ArrowUpRight, conta_a_receber: ArrowDownLeft, cobranca: Receipt, compromisso: CalendarDays };

export function Home({ notify }: PageProps) {
  const [month, setMonth] = useState(isoMonth());
  const summary = useApi<Summary>(`summary/?month=${month}`);
  const reminders = useApi<Reminder[]>("reminders/?days=7");
  const [form, setForm] = useState<Kind | "compromisso" | null>(null);
  const { busy, run } = useAction(notify);
  const reload = () => { summary.reload(); reminders.reload(); };
  const saved = (message: string) => { setForm(null); notify(message); reload(); };
  const settle = (r: Reminder) => run(`${r.type}-${r.id}`, async () => {
    if (r.type === "cobranca") await api(`charges/${r.id}/`, "PATCH", { status: "Pago" });
    else if (r.type === "compromisso") await api(`appointments/${r.id}/`, "PATCH", { done: true });
    else await api(`entries/${r.id}/pay/`, "POST", {});
    reload();
    return r.type === "compromisso" ? `${r.title}: concluído.` : `${r.title}: baixa registrada.`;
  });
  const s = summary.data;
  const top = s?.expenses_by_category.slice(0, 6) || [];

  return <>
    <header className="page-head"><h1>Início</h1><div className="actions">
      <button className="btn" onClick={() => setForm("despesa")}><Plus size={18} />Despesa</button>
      <button className="btn plain" onClick={() => setForm("receita")}><Plus size={18} />Receita</button>
      <button className="btn plain" onClick={() => setForm("compromisso")}><Plus size={18} />Compromisso</button>
    </div></header>

    <section className="balance">
      <MonthPicker month={month} onChange={setMonth} />
      {s ? <div className="figures">
        <div className="main"><span>Saldo do mês</span><strong>{brl(s.balance)}</strong><small>Previsto no fim do mês: {brl(s.expected_balance)}</small></div>
        <div><span>Entrou</span><strong>{brl(s.received)}</strong><small>Falta receber {brl(s.to_receive)}</small></div>
        <div><span>Saiu</span><strong>{brl(s.paid)}</strong><small>Falta pagar {brl(s.to_pay)}</small></div>
      </div> : <State error={summary.error} loading retry={summary.reload} />}
    </section>

    <div className="split">
      <section className="panel">
        <h2>Atrasados e próximos 7 dias</h2>
        {reminders.data?.length ? <ul className="list">{reminders.data.map(r => { const Icon = reminderIcon[r.type]; const id = `${r.type}-${r.id}`; return <li key={id}>
          <Icon size={20} aria-hidden className="lead" />
          <div className="grow"><strong>{r.title}</strong><small><span className={r.overdue && r.type !== "compromisso" ? "late" : ""}>{when(r.days_left)}{r.time && `, ${r.time.slice(0, 5)}`}</span> · {reminderLabel[r.type]}{r.type === "compromisso" && r.detail && ` · ${r.detail}`}</small></div>
          {r.amount && <b className="amount">{brl(r.amount)}</b>}
          <button className="btn plain small" disabled={busy === id} onClick={() => void settle(r)}>{r.type === "compromisso" ? "Concluir" : r.type === "conta_a_pagar" ? "Paguei" : "Recebi"}</button>
        </li>; })}</ul> : <State error={reminders.error} loading={!reminders.data} retry={reminders.reload} empty={<p>Nada atrasado e nada para os próximos 7 dias.</p>} />}
      </section>
      <div className="stack">
        <section className="panel"><h2>Últimos 6 meses</h2>{s && <Chart history={s.history} />}</section>
        <section className="panel"><h2>Para onde foi o dinheiro</h2>{top.length ? <ul className="bars">{top.map(c => <li key={c.category}><span>{c.category}</span><b>{brl(c.total)}</b><i style={{ width: `${Number(c.total) / Number(top[0].total) * 100}%` }} /></li>)}</ul> : s && <State empty={<p>Nenhuma despesa neste mês.</p>} />}</section>
      </div>
    </div>
    {form === "compromisso" ? <AppointmentForm onClose={() => setForm(null)} onSaved={saved} /> : form && <EntryForm kind={form} onClose={() => setForm(null)} onSaved={saved} />}
  </>;
}

type Filter = "todos" | "pagar" | "receber" | "pagos";
export function Finance({ notify }: PageProps) {
  const [month, setMonth] = useState(isoMonth());
  const [filter, setFilter] = useState<Filter>("todos");
  const [search, setSearch] = useState("");
  const [form, setForm] = useState<{ entry?: Entry; kind?: Kind } | null>(null);
  const entries = useApi<Entry[]>(`entries/?month=${month}`);
  const charges = useApi<Charge[]>(`charges/?month=${month}`);
  const { busy, run } = useAction(notify);

  // As mensalidades aparecem junto para o total bater com o Início.
  type Row = { id: string; kind: Kind; title: string; detail: string; amount: string; date: string; paid: boolean; overdue: boolean; entry?: Entry };
  const rows: Row[] | null = entries.data && charges.data ? [
    ...entries.data.map(e => ({ id: `e${e.id}`, kind: e.kind, title: e.description, detail: e.category || "Sem categoria", amount: e.amount, date: e.paid_on || e.due_date, paid: e.status === "pago", overdue: e.overdue, entry: e })),
    ...charges.data.map(c => ({ id: `c${c.id}`, kind: "receita" as Kind, title: c.client_company, detail: "Mensalidades", amount: c.amount, date: c.paid_at ? isoDay(new Date(c.paid_at)) : c.due_date, paid: c.status === "Pago", overdue: c.status === "Pendente" && c.due_date < isoDay() })),
  ].sort((a, b) => a.date.localeCompare(b.date)) : null;
  const term = search.trim().toLowerCase();
  const visible = rows?.filter(r => (filter === "todos" || (filter === "pagos" ? r.paid : !r.paid && r.kind === (filter === "pagar" ? "despesa" : "receita"))) && `${r.title} ${r.detail}`.toLowerCase().includes(term));
  const total = visible?.reduce((sum, r) => sum + (r.kind === "receita" ? 1 : -1) * Number(r.amount), 0) || 0;
  const reload = () => { entries.reload(); charges.reload(); };

  return <>
    <header className="page-head"><h1>Receitas e despesas</h1><div className="actions">
      <button className="btn" onClick={() => setForm({ kind: "despesa" })}><Plus size={18} />Despesa</button>
      <button className="btn plain" onClick={() => setForm({ kind: "receita" })}><Plus size={18} />Receita</button>
    </div></header>
    <div className="toolbar">
      <MonthPicker month={month} onChange={setMonth} />
      <Tabs label="Filtrar" value={filter} onChange={setFilter} options={[["todos", "Todos"], ["pagar", "A pagar"], ["receber", "A receber"], ["pagos", "Já pagos"]]} />
      <input type="search" aria-label="Buscar" placeholder="Buscar" value={search} onChange={e => setSearch(e.target.value)} />
    </div>
    <section className="panel">
      {visible?.length ? <><ul className="list">{visible.map(r => <li key={r.id}>
        {r.kind === "receita" ? <ArrowDownLeft size={20} className="lead" aria-label="Receita" /> : <ArrowUpRight size={20} className="lead out" aria-label="Despesa" />}
        <div className="grow"><strong>{r.title}</strong><small>{r.detail} · <span className={r.overdue ? "late" : ""}>{r.paid ? (r.kind === "receita" ? "Recebido em " : "Pago em ") : r.overdue ? "Venceu em " : "Vence em "}{shortDate(r.date)}</span>{r.entry && r.entry.recurrence !== "nenhuma" && <> · <Repeat size={13} aria-hidden /> {r.entry.recurrence}</>}{r.entry?.origin === "api" && " · via API"}</small></div>
        <b className="amount">{r.kind === "despesa" && "− "}{brl(r.amount)}</b>
        {!r.paid && r.entry && <button className="btn plain small" disabled={busy === r.id} onClick={() => void run(r.id, async () => { await api(`entries/${r.entry!.id}/pay/`, "POST", {}); reload(); return `${r.title}: baixa registrada.`; })}>{r.kind === "despesa" ? "Paguei" : "Recebi"}</button>}
        {r.entry ? <button className="icon" aria-label={`Editar ${r.title}`} onClick={() => setForm({ entry: r.entry })}><Pencil size={18} /></button> : <Link className="icon" to="/painel/cobrancas" aria-label={`Ver cobrança de ${r.title}`}><ExternalLink size={18} /></Link>}
      </li>)}</ul><p className="total">Total desta lista <b>{brl(total)}</b></p></> : <State error={entries.error || charges.error} loading={!rows} retry={reload} empty={<p>{term || filter !== "todos" ? "Nada encontrado com esse filtro." : "Nenhum lançamento neste mês."}</p>} />}
    </section>
    {form && <EntryForm {...form} onClose={() => setForm(null)} onSaved={m => { setForm(null); notify(m); reload(); }} />}
  </>;
}

export function Agenda({ notify }: PageProps) {
  const [tab, setTab] = useState<"proximos" | "anteriores">("proximos");
  const [form, setForm] = useState<{ appointment?: Appointment } | null>(null);
  const { data, error, reload } = useApi<Appointment[]>("appointments/");
  const { busy, run } = useAction(notify);
  const today = isoDay();
  const list = data?.filter(a => (!a.done && isoDay(new Date(a.starts_at)) >= today) === (tab === "proximos"));
  if (tab === "anteriores") list?.reverse();
  const days = new Map<string, Appointment[]>();
  list?.forEach(a => { const key = isoDay(new Date(a.starts_at)); days.set(key, [...(days.get(key) || []), a]); });

  return <>
    <header className="page-head"><h1>Agenda</h1><div className="actions"><button className="btn" onClick={() => setForm({})}><Plus size={18} />Compromisso</button></div></header>
    <div className="toolbar"><Tabs label="Período" value={tab} onChange={setTab} options={[["proximos", "Próximos"], ["anteriores", "Anteriores"]]} /></div>
    {days.size ? [...days].map(([key, items]) => <section className="panel agenda-day" key={key}>
      <h2>{day(key).toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" })}</h2>
      <ul className="list">{items.map(a => <li key={a.id}>
        <b className="hour">{time(a.starts_at)}</b>
        <div className="grow"><strong>{a.title}</strong><small>{[a.ends_at && `até ${time(a.ends_at)}`, a.location, a.client_company, a.done && "concluído", a.origin === "api" && "via API"].filter(Boolean).join(" · ")}</small></div>
        <button className="btn plain small" disabled={busy === String(a.id)} onClick={() => void run(String(a.id), async () => { await api(`appointments/${a.id}/`, "PATCH", { done: !a.done }); reload(); return a.done ? "Compromisso reaberto." : "Compromisso concluído."; })}>{a.done ? "Reabrir" : "Concluir"}</button>
        <button className="icon" aria-label={`Editar ${a.title}`} onClick={() => setForm({ appointment: a })}><Pencil size={18} /></button>
      </li>)}</ul>
    </section>) : <section className="panel"><State error={error} loading={!data} retry={reload} empty={<p>{tab === "proximos" ? "Nenhum compromisso marcado." : "Nada por aqui ainda."}</p>} /></section>}
    {form && <AppointmentForm {...form} onClose={() => setForm(null)} onSaved={m => { setForm(null); notify(m); reload(); }} />}
  </>;
}

const clientStatus = { Ativo: "Ativo", Onboarding: "Em implantação", Pausado: "Pausado" };
export function Clients({ notify }: PageProps) {
  const [search, setSearch] = useState("");
  const [form, setForm] = useState<{ client?: Client } | null>(null);
  const { data, error, reload } = useApi<Client[]>("clients/");
  const list = data?.filter(c => `${c.company} ${c.full_name} ${c.service}`.toLowerCase().includes(search.trim().toLowerCase()));
  const active = data?.filter(c => c.status === "Ativo") || [];

  return <>
    <header className="page-head"><div><h1>Clientes</h1>{data && <p>{active.length} {active.length === 1 ? "ativo" : "ativos"}, {brl(active.reduce((sum, c) => sum + Number(c.monthly_value), 0))} por mês</p>}</div><div className="actions"><button className="btn" onClick={() => setForm({})}><Plus size={18} />Cliente</button></div></header>
    <div className="toolbar"><input type="search" aria-label="Buscar cliente" placeholder="Buscar cliente" value={search} onChange={e => setSearch(e.target.value)} /></div>
    <section className="panel">{list?.length ? <ul className="list">{list.map(c => <li key={c.id}>
      <div className="grow"><strong>{c.company}</strong><small>{c.full_name} · {c.service}{c.billing_day && ` · cobra dia ${c.billing_day}`}</small></div>
      <span className={`tag ${c.status.toLowerCase()}`}>{clientStatus[c.status]}</span>
      <b className="amount">{brl(c.monthly_value)}</b>
      <a className="icon" href={whatsappLink(c.phone, "")} target="_blank" rel="noopener noreferrer" aria-label={`WhatsApp de ${c.company}`}><MessageCircle size={18} /></a>
      {c.system_url && <a className="icon" href={c.system_url} target="_blank" rel="noopener noreferrer" aria-label={`Abrir sistema de ${c.company}`}><ExternalLink size={18} /></a>}
      <button className="icon" aria-label={`Editar ${c.company}`} onClick={() => setForm({ client: c })}><Pencil size={18} /></button>
    </li>)}</ul> : <State error={error} loading={!data} retry={reload} empty={<p>{search ? "Nenhum cliente encontrado." : "Cadastre o primeiro cliente para começar a cobrar."}</p>} />}</section>
    {form && <ClientForm {...form} onClose={() => setForm(null)} onSaved={m => { setForm(null); notify(m); reload(); }} />}
  </>;
}

function ChargeForm({ onClose, onSaved }: { onClose: () => void; onSaved: Notify }) {
  const { data } = useApi<Client[]>("clients/");
  const [client, setClient] = useState<Client>();
  return <Dialog title="Nova cobrança" onClose={onClose}><Form onSave={async form => {
    await api("charges/", "POST", { client: client?.id, due_date: form.get("due_date"), amount: String(form.get("amount")).replace(",", ".") });
    onSaved("Cobrança criada.");
  }}>
    <label>Cliente<select required value={client?.id ?? ""} onChange={e => setClient(data?.find(c => c.id === Number(e.target.value)))}><option value="">Escolha</option>{data?.map(c => <option key={c.id} value={c.id}>{c.company}</option>)}</select></label>
    <div className="row">
      <label>Valor (R$)<input name="amount" key={client?.id} required type="number" min="0.01" step="0.01" defaultValue={client?.monthly_value} /></label>
      <label>Vencimento<input name="due_date" type="date" required defaultValue={isoDay()} /></label>
    </div>
  </Form></Dialog>;
}

const defaultSettings: BillingSettings = { pix_key: "", message_template: "Olá, {name}! A mensalidade de {value} da {company} está pendente. Chave PIX: {pix_key}. Obrigado! — Kaibez" };
export function Charges({ notify }: PageProps) {
  const [month, setMonth] = useState(isoMonth());
  const [creating, setCreating] = useState(false);
  const { data, error, reload } = useApi<Charge[]>(`charges/?month=${month}`);
  const settings = useApi<BillingSettings[]>("billing-settings/").data?.[0] || defaultSettings;
  const { busy, run } = useAction(notify);
  const sum = (status: Charge["status"]) => data?.filter(c => c.status === status).reduce((t, c) => t + Number(c.amount), 0) || 0;
  const message = (c: Charge) => Object.entries({ name: c.client_name, company: c.client_company, value: brl(c.amount), pix_key: settings.pix_key }).reduce((text, [k, v]) => text.replaceAll(`{${k}}`, v), settings.message_template);
  const setStatus = (c: Charge, status: Charge["status"]) => run(String(c.id), async () => { await api(`charges/${c.id}/`, "PATCH", { status }); reload(); return status === "Pago" ? `Pagamento de ${c.client_company} registrado.` : "Cobrança reaberta."; });

  return <>
    <header className="page-head"><div><h1>Cobranças</h1>{data && <p>{brl(sum("Pago"))} recebido, {brl(sum("Pendente"))} em aberto</p>}</div><div className="actions">
      <button className="btn" disabled={busy === "generate"} onClick={() => void run("generate", async () => { const made = await api<Charge[]>("charges/generate/", "POST", { month }); reload(); return made.length ? `${made.length} ${made.length === 1 ? "cobrança criada" : "cobranças criadas"}.` : "Todos os clientes ativos já têm cobrança neste mês."; })}>Gerar cobranças do mês</button>
      <button className="btn plain" onClick={() => setCreating(true)}><Plus size={18} />Avulsa</button>
    </div></header>
    <div className="toolbar"><MonthPicker month={month} onChange={setMonth} /></div>
    <section className="panel">{data?.length ? <ul className="list">{data.map(c => { const late = c.status === "Pendente" && c.due_date < isoDay(); return <li key={c.id}>
      <div className="grow"><strong>{c.client_company}</strong><small><span className={late ? "late" : ""}>{c.paid_at ? `Pago em ${new Date(c.paid_at).toLocaleDateString("pt-BR")}` : `${late ? "Venceu" : "Vence"} em ${shortDate(c.due_date)}`}</span> · {c.client_name}</small></div>
      <b className="amount">{brl(c.amount)}</b>
      {c.status === "Pendente" ? <><a className="btn plain small" href={whatsappLink(c.client_phone, message(c))} target="_blank" rel="noopener noreferrer"><MessageCircle size={16} />Cobrar</a><button className="btn small" disabled={busy === String(c.id)} onClick={() => void setStatus(c, "Pago")}>Recebi</button></>
        : <button className="btn plain small" disabled={busy === String(c.id)} onClick={() => void setStatus(c, "Pendente")}>Desfazer</button>}
    </li>; })}</ul> : <State error={error} loading={!data} retry={reload} empty={<p>Nenhuma cobrança neste mês. Use “Gerar cobranças do mês” para criar uma para cada cliente ativo.</p>} />}</section>
    {creating && <ChargeForm onClose={() => setCreating(false)} onSaved={m => { setCreating(false); notify(m); reload(); }} />}
  </>;
}

const messageStatus = { enviando: "Enviando", enviada: "Enviada", falhou: "Falhou", sem_confirmacao: "Sem confirmação" };
export function SettingsPage({ notify }: PageProps) {
  const billing = useApi<BillingSettings[]>("billing-settings/");
  const keys = useApi<ApiKey[]>("api-keys/");
  const messages = useApi<Message[]>("messages/");
  const [created, setCreated] = useState<ApiKey | null>(null);
  const [revoking, setRevoking] = useState<number | null>(null);
  const current = billing.data && (billing.data[0] || defaultSettings);
  const { busy, run } = useAction(notify);
  const copy = (text: string, message: string) => navigator.clipboard.writeText(text).then(() => notify(message), () => notify("Não consegui copiar. Selecione o texto e copie."));

  return <>
    <header className="page-head"><h1>Configurações</h1></header>
    <section className="panel settings">
      <div><h2>Conectar o Muse</h2><p>Crie um token e envie ao Muse junto com o endereço do Swagger. Com ele, o Muse consulta, cadastra, edita e envia WhatsApp pelo seu número. Excluir e mudar a chave PIX só dá pelo painel.</p></div>
      <div>
        <h3>Endereço do Swagger</h3>
        {[["Arquivo para o Muse", `${apiUrl}/api/schema/`], ["Página para você ver", `${apiUrl}/api/docs/`]].map(([label, url]) => <div className="copy" key={url}><span>{label}<a href={url} target="_blank" rel="noopener noreferrer">{url}</a></span><button className="icon" aria-label={`Copiar: ${label}`} onClick={() => void copy(url, "Endereço copiado.")}><Copy size={18} /></button></div>)}
        <h3>Tokens</h3>
        {keys.data?.map(k => <div className="copy" key={k.id}><span><b>{k.name}</b><small>{k.prefix}… · {k.last_used_at ? `usado em ${new Date(k.last_used_at).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}` : "nunca usado"}</small></span><button className="btn danger small" disabled={busy === `k${k.id}`} onClick={() => revoking === k.id ? void run(`k${k.id}`, async () => { await api(`api-keys/${k.id}/`, "DELETE"); setRevoking(null); keys.reload(); return "Token revogado."; }) : setRevoking(k.id)}>{revoking === k.id ? "Revogar mesmo?" : "Revogar"}</button></div>)}
        {keys.error && <State error={keys.error} retry={keys.reload} />}
        <Form saveLabel="Criar token" onSave={async form => { setCreated(await api<ApiKey>("api-keys/", "POST", { name: form.get("name") })); keys.reload(); }}><label>Nome do token<input name="name" required maxLength={80} defaultValue="Muse" /></label></Form>
      </div>
    </section>
    <section className="panel settings">
      <div><h2>Cobrança dos clientes</h2><p>Este texto já vai pronto quando você toca em “Cobrar”. O painel troca <code>{"{name}"}</code>, <code>{"{company}"}</code>, <code>{"{value}"}</code> e <code>{"{pix_key}"}</code> pelos dados do cliente.</p></div>
      {current ? <Form onSave={async form => {
        await api(current.id ? `billing-settings/${current.id}/` : "billing-settings/", current.id ? "PATCH" : "POST", { pix_key: form.get("pix_key"), message_template: form.get("message_template") });
        billing.reload(); notify("Configurações salvas.");
      }}>
        <label>Chave PIX<input name="pix_key" maxLength={160} defaultValue={current.pix_key} /></label>
        <label>Mensagem<textarea name="message_template" rows={5} required defaultValue={current.message_template} /></label>
      </Form> : <State error={billing.error} loading retry={billing.reload} />}
    </section>
    <section className="panel">
      <h2>Mensagens enviadas pelo WhatsApp</h2>
      {messages.data?.length ? <ul className="list">{messages.data.slice(0, 20).map(m => <li key={m.id}>
        <div className="grow"><strong>{m.client_company || m.phone}</strong><small>{m.text}</small>{m.error && <small className="late"><br />{m.error}</small>}</div>
        <span className={`tag ${m.status === "enviada" ? "ativo" : ""}`}>{messageStatus[m.status]}</span>
        <small>{new Date(m.created_at).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}</small>
      </li>)}</ul> : <State error={messages.error} loading={!messages.data} retry={messages.reload} empty={<p>Nenhuma mensagem enviada ainda.</p>} />}
    </section>
    {created?.token && <Dialog title="Token criado" onClose={() => setCreated(null)}><div className="form">
      <p>Copie agora. Por segurança, ele não aparece de novo.</p>
      <code className="token">{created.token}</code>
      <footer><button className="btn plain" onClick={() => setCreated(null)}>Fechar</button><button className="btn" onClick={() => void copy(created.token!, "Token copiado.")}><Check size={18} />Copiar token</button></footer>
    </div></Dialog>}
  </>;
}
