import { useState } from "react";
import { Bot, Check, LayoutDashboard, MessageCircle, Repeat } from "lucide-react";
import Brand from "../Brand";
import "./site.css";

const whatsapp = (text: string) => `https://wa.me/5584986276144?text=${encodeURIComponent(text)}`;
const hello = whatsapp("Olá, Kaio! Vim pelo site e quero conversar sobre um sistema para o meu negócio.");

const services = [
  { icon: LayoutDashboard, title: "Sistema sob medida", text: "Um programa feito para a sua empresa, que abre no computador e no celular.", items: ["Cadastro de clientes e produtos", "Vendas, estoque e serviços", "Financeiro com lucro do mês"] },
  { icon: Repeat, title: "Automações", text: "O que você repete todo dia passa a acontecer sozinho.", items: ["Cobrança e lembrete no WhatsApp", "Relatório pronto todo fim de dia", "Sistemas que você já usa conversando entre si"] },
  { icon: Bot, title: "Atendimento com IA", text: "Um assistente que responde seus clientes mesmo fora do horário.", items: ["Tira dúvidas de preço e horário", "Marca horário e anota pedidos", "Chama você quando precisa"] },
];

type Business = { id: string; label: string; problem: string; result: string; title: string; columns: [string, string, string]; rows: [string, string, string][]; total: [string, string] };
const businesses: Business[] = [
  { id: "loja", label: "Loja", problem: "Você não sabe o que está acabando nem quanto vendeu na semana.", result: "Cada venda baixa o estoque e o sistema avisa o que precisa repor.", title: "Estoque", columns: ["Produto", "Restam", "Situação"], rows: [["Sacola média", "12", "Repor"], ["Copo 200 ml", "340", "Em dia"], ["Vela de aniversário", "85", "Em dia"], ["Papel presente", "6", "Repor"]], total: ["Vendas de hoje", "R$ 1.284,00"] },
  { id: "barbearia", label: "Barbearia", problem: "Os horários ficam espalhados no WhatsApp e cliente esquece de vir.", result: "O cliente marca sozinho e recebe um lembrete antes do horário.", title: "Agenda de hoje", columns: ["Horário", "Cliente", "Serviço"], rows: [["09:00", "Marcos", "Corte"], ["09:40", "Davi", "Corte e barba"], ["10:30", "Livre", "—"], ["11:00", "Rafael", "Barba"]], total: ["Previsto para hoje", "R$ 620,00"] },
  { id: "alimentacao", label: "Alimentação", problem: "Pedido anotado no papel se perde e a encomenda atrasa.", result: "Todo pedido entra numa lista única, com horário de entrega e pagamento.", title: "Pedidos", columns: ["Pedido", "Entrega", "Situação"], rows: [["100 salgados mistos", "15:00", "Na cozinha"], ["50 coxinhas", "16:30", "Na cozinha"], ["Kit festa", "18:00", "A fazer"], ["30 empadas", "12:00", "Entregue"]], total: ["Pedidos de hoje", "R$ 890,00"] },
  { id: "obra", label: "Construção", problem: "O gasto de cada obra só aparece quando o dinheiro já acabou.", result: "Você vê quanto cada obra já gastou e quanto ainda tem de orçamento.", title: "Obras", columns: ["Obra", "Gasto", "Orçamento"], rows: [["Casa Lagoa", "R$ 82 mil", "54%"], ["Reforma centro", "R$ 31 mil", "88%"], ["Galpão norte", "R$ 12 mil", "9%"], ["Muro escola", "R$ 18 mil", "Concluída"]], total: ["Gasto no mês", "R$ 46.300,00"] },
];

const steps = [
  ["Conversa", "Você me conta como trabalha e o que mais dá dor de cabeça. Pelo WhatsApp mesmo."],
  ["Proposta", "Eu digo o que vale a pena fazer, quanto custa e em quanto tempo fica pronto."],
  ["Construção", "Você acompanha cada etapa e testa antes de ficar pronto."],
  ["Suporte", "Depois de entregue, continuo por perto para ajustar e melhorar."],
];

const clients = [
  ["JR Sacolões", "jr-sacoloes"], ["Orizon Construtora", "orizon-construtora"], ["Richardson Barber", "richardson-barber"],
  ["Ravi Salgados", "ravi-salgados"], ["Online Multicompras", "online-multicompras"], ["Lukinha Cell", "lukinha-cell"],
];

const questions = [
  ["Quanto custa?", "Depende do que o sistema precisa fazer. Depois da primeira conversa eu passo o valor, antes de começar qualquer coisa."],
  ["Preciso entender de computador?", "Não. Se você usa WhatsApp, consegue usar. Eu mostro como funciona e tiro as dúvidas."],
  ["Funciona no celular?", "Sim. O sistema abre no celular, no tablet e no computador."],
  ["Já uso planilha ou outro sistema. E agora?", "Me mostre o que você usa hoje. Dá para aproveitar seus dados ou ligar um sistema no outro."],
];

export default function Site() {
  const [business, setBusiness] = useState(businesses[0]);

  return <div className="site">
    <header className="site-nav">
      <Brand />
      <nav aria-label="Principal"><a href="#servicos">O que eu faço</a><a href="#exemplos">Exemplos</a><a href="#como">Como funciona</a><a href="#duvidas">Dúvidas</a></nav>
      <a className="btn" href={hello} target="_blank" rel="noopener noreferrer"><MessageCircle size={18} />WhatsApp</a>
    </header>

    <main>
      <section className="hero">
        <div className="hero-text">
          <h1>Eu faço o sistema que organiza a sua empresa</h1>
          <p>Clientes, vendas, estoque e cobranças em um só lugar, do jeito que você já trabalha. Sou o José Kaio e cuido de tudo, da primeira conversa ao suporte.</p>
          <div className="hero-actions">
            <a className="btn amber large" href={hello} target="_blank" rel="noopener noreferrer"><MessageCircle size={20} />Falar comigo no WhatsApp</a>
            <a className="hero-link" href="#exemplos">Ver exemplos</a>
          </div>
        </div>
        <div className="hero-photo"><img src="/kaio-profile.png" alt="José Kaio segurando um notebook" width="1080" height="1080" /></div>
      </section>

      <section className="band" id="servicos">
        <h2>O que eu faço</h2>
        <div className="services">{services.map(({ icon: Icon, title, text, items }) => <article key={title}>
          <Icon size={34} strokeWidth={1.75} aria-hidden />
          <h3>{title}</h3><p>{text}</p>
          <ul>{items.map(item => <li key={item}><Check size={18} aria-hidden />{item}</li>)}</ul>
        </article>)}</div>
      </section>

      <section className="band examples" id="exemplos">
        <h2>Como ficaria no seu negócio</h2>
        <div className="picker" role="group" aria-label="Tipo de negócio">{businesses.map(item => <button key={item.id} aria-pressed={item.id === business.id} onClick={() => setBusiness(item)}>{item.label}</button>)}</div>
        <div className="example" aria-live="polite">
          <dl>
            <div><dt>Hoje</dt><dd>{business.problem}</dd></div>
            <div><dt>Com o sistema</dt><dd>{business.result}</dd></div>
            <a className="btn amber" href={whatsapp(`Olá, Kaio! Vi o exemplo de ${business.label.toLowerCase()} no site e quero algo parecido.`)} target="_blank" rel="noopener noreferrer">Quero algo assim</a>
          </dl>
          <figure>
            <div className="screen">
              <div className="screen-head"><strong>{business.title}</strong><span>{business.total[0]}<b>{business.total[1]}</b></span></div>
              <table><thead><tr>{business.columns.map(c => <th key={c} scope="col">{c}</th>)}</tr></thead>
                <tbody>{business.rows.map(row => <tr key={row[0]}>{row.map((cell, i) => <td key={i}>{cell}</td>)}</tr>)}</tbody></table>
            </div>
            <figcaption>Tela de exemplo, com dados inventados.</figcaption>
          </figure>
        </div>
      </section>

      <section className="band" id="clientes">
        <h2>Quem já trabalha comigo</h2>
        <ul className="logos">{clients.map(([name, file]) => <li key={file}><img src={`/clients/${file}.png`} alt={name} loading="lazy" width="800" height="800" /></li>)}</ul>
      </section>

      <section className="band how" id="como">
        <h2>Como funciona</h2>
        <ol>{steps.map(([title, text]) => <li key={title}><h3>{title}</h3><p>{text}</p></li>)}</ol>
      </section>

      <section className="band faq" id="duvidas">
        <h2>Dúvidas comuns</h2>
        <div>{questions.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}</div>
      </section>

      <section className="band contact" id="contato">
        <div><h2>Me conta o que você precisa organizar</h2><p>A primeira conversa é sem compromisso e sem palavra difícil.</p></div>
        <a className="btn large" href={hello} target="_blank" rel="noopener noreferrer"><MessageCircle size={20} />(84) 98627-6144</a>
      </section>
    </main>
    <footer><Brand /><span>© 2026 Kaibez, José Kaio</span></footer>
  </div>;
}
