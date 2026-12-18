import { useCallback, useEffect, useState } from "react";

export const apiUrl = (import.meta.env.VITE_API_URL || "http://localhost:8000").replace(/\/$/, "");
const TOKEN = "kaibez_auth_token";

export const session = {
  get: () => sessionStorage.getItem(TOKEN),
  set: (token: string) => sessionStorage.setItem(TOKEN, token),
  clear: () => sessionStorage.removeItem(TOKEN),
};

export type Kind = "receita" | "despesa";
export type Entry = { id: number; kind: Kind; description: string; amount: string; category: string; due_date: string; status: "pendente" | "pago"; paid_on: string | null; recurrence: "nenhuma" | "semanal" | "mensal" | "anual"; remind_days_before: number; notes: string; origin: "painel" | "api"; overdue: boolean };
export type Appointment = { id: number; title: string; starts_at: string; ends_at: string | null; location: string; notes: string; client: number | null; client_company: string | null; remind_minutes_before: number; done: boolean; origin: "painel" | "api" };
export type Client = { id: number; full_name: string; company: string; email: string | null; phone: string; service: string; status: "Ativo" | "Onboarding" | "Pausado"; monthly_value: string; system_url: string; billing_day: number | null };
export type Charge = { id: number; client: number; client_company: string; client_name: string; client_phone: string; due_date: string; amount: string; status: "Pendente" | "Pago"; paid_at: string | null };
export type BillingSettings = { id?: number; pix_key: string; message_template: string };
export type ApiKey = { id: number; name: string; prefix: string; created_at: string; last_used_at: string | null; token?: string };
export type Message = { id: number; phone: string; client_company: string | null; text: string; status: "enviando" | "enviada" | "falhou" | "sem_confirmacao"; error: string; origin: "painel" | "api"; created_at: string };
export type Reminder = { type: "conta_a_pagar" | "conta_a_receber" | "cobranca" | "compromisso"; id: number; title: string; date: string; time: string | null; amount: string | null; days_left: number; overdue: boolean; detail: string };
export type Summary = { month: string; received: string; to_receive: string; paid: string; to_pay: string; balance: string; expected_balance: string; active_clients: number; monthly_contracts: string; expenses_by_category: { category: string; total: string }[]; history: { month: string; income: string; expense: string }[] };
export type Categories = Record<Kind, string[]>;

function firstMessage(details: unknown): string | null {
  if (typeof details === "string") return details;
  if (details && typeof details === "object") for (const value of Object.values(details)) { const found = firstMessage(value); if (found) return found; }
  return null;
}

export async function api<T>(path: string, method = "GET", body?: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${apiUrl}/api/${path}`, {
      method,
      headers: { Authorization: `Token ${session.get()}`, ...(body === undefined ? {} : { "Content-Type": "application/json" }) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch { throw new Error("Sem conexão com a API. Verifique sua internet e tente de novo."); }
  if (response.status === 401) { session.clear(); window.location.assign("/login"); throw new Error("Sua sessão expirou. Entre de novo."); }
  if (response.status === 204) return undefined as T;
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new Error((response.status < 500 && firstMessage(data)) || "Algo deu errado na API. Tente de novo.");
  return data as T;
}

export async function login(username: string, password: string) {
  let response: Response;
  try { response = await fetch(`${apiUrl}/api/auth/login/`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ username, password }) }); }
  catch { throw new Error("Sem conexão com a API. Tente de novo em instantes."); }
  if (!response.ok) throw new Error(response.status < 500 ? "Usuário ou senha incorretos." : "A API está fora do ar. Tente de novo em instantes.");
  session.set((await response.json()).token);
}

/** Busca dados e guarda os anteriores enquanto atualiza. */
export function useApi<T>(path: string) {
  const [state, setState] = useState<{ data?: T; error?: string; path?: string }>({});
  const [version, setVersion] = useState(0);
  useEffect(() => {
    let current = true;
    api<T>(path).then(data => current && setState({ data, path }), (error: Error) => current && setState({ error: error.message, path }));
    return () => { current = false; };
  }, [path, version]);
  const reload = useCallback(() => setVersion(v => v + 1), []);
  return { data: state.path === path ? state.data : undefined, error: state.path === path ? state.error : undefined, reload };
}
