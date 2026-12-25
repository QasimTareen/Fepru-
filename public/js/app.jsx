const { useState, useEffect, useRef } = React;

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const money = n => "PKR " + Math.round(n).toLocaleString("en-PK");
const short = n => {
  const a = Math.abs(n);
  const s = a >= 1e6 ? (a / 1e6).toFixed(1) + "M" : a >= 1e3 ? Math.round(a / 1e3) + "K" : String(Math.round(a));
  return (n < 0 ? "-" : "") + s;
};
const go = path => { location.hash = "#" + path; };

function useRoute() {
  const read = () => (location.hash.slice(1) || "/").split("/").filter(Boolean);
  const [route, setRoute] = useState(read);
  useEffect(() => {
    const onChange = () => setRoute(read());
    addEventListener("hashchange", onChange);
    return () => removeEventListener("hashchange", onChange);
  }, []);
  return route;
}

function usePlans() {
  const [plans, setPlans] = useState([]);
  useEffect(() => { API.plans().then(setPlans).catch(() => {}); }, []);
  return plans;
}

function splitLine(line) {
  return [...line.matchAll(/(?:^|,)\s*(?:"((?:[^"]|"")*)"|([^,]*))/g)].map(m => (m[1]?.replaceAll('""', '"') ?? m[2]).trim());
}

function parseCSV(text) {
  const lines = text.trim().split(/\r?\n/).map(splitLine);
  const head = lines[0].map(h => h.toLowerCase());
  const hasHead = head.includes("date") && head.includes("amount");
  const cols = hasHead ? head : ["id", "date", "vendor", "category", "type", "amount"];
  return (hasHead ? lines.slice(1) : lines)
    .filter(l => l.length > 1)
    .map(l => Object.fromEntries(cols.map((c, i) => [c, l[i]])));
}

function saveFile(name, csv) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  a.download = name;
  a.click();
}

function downloadTemplate() {
  const csv = "id,date,vendor,category,type,amount\nINV-001,2026-01-05,Indus Retail,Sales,revenue,1200000\nJV-001,2026-01-09,Habib Traders,Supplies,expense,240000\n";
  saveFile("fepru-template.csv", csv);
}

function PublicShell({ route, user, children }) {
  const on = name => (route[0] || "") === name ? "on" : "";
  return (
    <>
      <header className="pub">
        <div className="wrap">
          <a className="logo" href="#/"><img src="assets/logo.png" alt="" />Fepru</a>
          <nav>
            <a className={on("") + " hide"} href="#/">Home</a>
            <a className={on("pricing")} href="#/pricing">Plans</a>
            <a className={on("security") + " hide"} href="#/security">Security</a>
            {user
              ? <a className="btn sm" href="#/app/overview">Open workspace</a>
              : <><a className={on("login")} href="#/login">Sign in</a><a className="btn sm" href="#/register">Get started</a></>}
          </nav>
        </div>
      </header>
      {children}
      <footer className="foot"><div className="wrap"><span>© 2026 Fepru · Financial &amp; Audit platform</span><span className="lbl">Your data stays home</span></div></footer>
    </>
  );
}

function Home() {
  const lines = [["Your", "data"], ["stays"], ["home."]];
  let i = 0;
  return (
    <>
      <section className="hero">
        <div className="wrap">
          <div>
            <span className="lbl">Fepru · Financial &amp; Audit platform</span>
            <h1 aria-label="Your data stays home.">
              {lines.map((ln, o) => (
                <span className="l" style={{ "--o": o }} key={o}>
                  {ln.map(w => <React.Fragment key={w}><span className="w" style={{ "--i": i++ }}>{w}</span> </React.Fragment>)}
                </span>
              ))}
            </h1>
            <p className="lead">Store your ledger, run audits and see how your business is really performing.</p>
            <div className="cta">
              <a className="btn" href="#/pricing">See plans</a>
              <a className="btn ghost" href="#/login">Sign in</a>
            </div>
          </div>
          <figure className="film">
            <video autoPlay muted loop playsInline preload="metadata" poster="assets/hero-poster.jpg" aria-label="Fepru ribbons forming the FP logo">
              <source src="assets/hero.mp4" type="video/mp4" />
            </video>
          </figure>
        </div>
      </section>
      <div className="wrap strip">
        <div><span className="lbl">Store</span>Keep your ledger safely in your own workspace.</div>
        <div><span className="lbl">Audit</span>Every audit is saved, explained and compared.</div>
        <div><span className="lbl">Compare</span>See profit year on year in clear charts.</div>
      </div>
      <section className="s">
        <div className="wrap">
          <div className="head"><span className="lbl">How it works</span><h2>From subscription to insight in three steps.</h2></div>
          <div className="steps">
            <div className="step"><div className="n">01</div><h3>Choose a plan</h3><p>Pick the plan that fits your ledger size and pay securely.</p></div>
            <div className="step"><div className="n">02</div><h3>Get your login</h3><p>After purchase, Fepru assigns your workspace email and password instantly.</p></div>
            <div className="step"><div className="n">03</div><h3>Store, audit, compare</h3><p>Save your data, run audits, and watch your yearly profit and performance.</p></div>
          </div>
          <div className="cta"><a className="btn" href="#/pricing">Choose your plan</a></div>
        </div>
      </section>
    </>
  );
}

function Pricing() {
  const plans = usePlans();
  return (
    <section className="page">
      <div className="wrap">
        <span className="lbl">Subscription plans</span>
        <h1>Pick a plan. Get your workspace.</h1>
        <div className="plans">
          {plans.map(p => (
            <div className="plan" key={p.id}>
              <span className="lbl">{p.name}</span>
              <div className="price">{money(p.price)}<small className="muted" style={{ fontSize: "1rem" }}> / month</small></div>
              <ul>{p.perks.map(x => <li key={x}>{x}</li>)}</ul>
              <a className="btn" href={"#/register/" + p.id}>Subscribe</a>
            </div>
          ))}
        </div>
        <p className="muted" style={{ marginTop: "1.5rem", maxWidth: "60ch" }}>After you subscribe, Fepru assigns your organisation a workspace email address and password. Use them to sign in, store your data, run audits and compare your results.</p>
      </div>
    </section>
  );
}

function Credentials({ done }) {
  return (
    <section className="page"><div className="wrap">
      <span className="lbl">Payment received</span>
      <h1>Your workspace is ready.</h1>
      <div className="panel">
        <p>Your <b>{done.plan}</b> plan is active. Use these credentials to sign in.</p>
        <div className="cred">
          <span className="lbl">Workspace email</span><code>{done.workspaceEmail}</code>
          <span className="lbl">Password</span><code>{done.password}</code>
        </div>
        <p className="muted">Save this password now. For security it is not shown again.</p>
        <div className="row">
          <button className="btn ghost" onClick={() => navigator.clipboard?.writeText(`${done.workspaceEmail}\n${done.password}`)}>Copy credentials</button>
          <button className="btn" onClick={() => go("/login/" + encodeURIComponent(done.workspaceEmail))}>Go to sign in</button>
        </div>
      </div>
    </div></section>
  );
}

function Welcome({ sessionId }) {
  const [done, setDone] = useState(null);
  const [err, setErr] = useState("");
  useEffect(() => { API.claim(sessionId).then(setDone).catch(e => setErr(e.message)); }, []);
  if (done) return <Credentials done={done} />;
  return <section className="page"><div className="wrap">{err ? <p className="err">{err}</p> : <p className="muted">Confirming your payment…</p>}</div></section>;
}

function Register({ planId }) {
  const plans = usePlans();
  const [form, setForm] = useState({ org: "", name: "", contactEmail: "", plan: planId || "starter" });
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(null);
  useEffect(() => { if (planId) setForm(f => ({ ...f, plan: planId })); }, [planId]);
  const set = k => e => setForm({ ...form, [k]: e.target.value });
  const plan = plans.find(p => p.id === form.plan);

  const submit = async e => {
    e.preventDefault();
    setErr("");
    setBusy(true);
    try {
      const res = await API.register(form);
      if (res.url) return location.assign(res.url); // Stripe checkout page
      setDone(res);
    } catch (ex) {
      setErr(ex.message);
    }
    setBusy(false);
  };

  if (done) return <Credentials done={done} />;

  return (
    <section className="page"><div className="wrap">
      <span className="lbl">Register</span>
      <h1>Create your workspace.</h1>
      <form className="panel grid" onSubmit={submit} noValidate>
        <div><label className="lbl">Organisation</label><input className="f" value={form.org} onChange={set("org")} autoComplete="organization" /></div>
        <div><label className="lbl">Your full name</label><input className="f" value={form.name} onChange={set("name")} autoComplete="name" /></div>
        <div><label className="lbl">Contact email</label><input className="f" type="email" value={form.contactEmail} onChange={set("contactEmail")} autoComplete="email" /></div>
        <div>
          <label className="lbl">Plan</label>
          <select className="f" value={form.plan} onChange={set("plan")}>
            {plans.map(p => <option key={p.id} value={p.id}>{p.name} · {money(p.price)} / month</option>)}
          </select>
        </div>
        {err && <p className="err">{err}</p>}
        <button className="btn" disabled={busy}>{busy ? "Processing…" : `Pay ${plan ? money(plan.price) : ""} and create workspace`}</button>
        <p className="muted" style={{ fontSize: ".8rem" }}>Test mode. No real money is taken.</p>
      </form>
    </div></section>
  );
}

function Login({ defaultEmail, onLogin }) {
  const [form, setForm] = useState({ email: defaultEmail || "", password: "" });
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const set = k => e => setForm({ ...form, [k]: e.target.value });

  const submit = async e => {
    e.preventDefault();
    setErr("");
    setBusy(true);
    try {
      const res = await API.login(form);
      API.setToken(res.token);
      onLogin(res.user);
    } catch (ex) {
      setErr(ex.message);
    }
    setBusy(false);
  };

  return (
    <section className="page"><div className="wrap">
      <span className="lbl">Sign in</span>
      <h1>Welcome back.</h1>
      <form className="panel grid" onSubmit={submit} noValidate>
        <div><label className="lbl">Workspace email</label><input className="f" value={form.email} onChange={set("email")} autoComplete="username" /></div>
        <div><label className="lbl">Password</label><input className="f" type="password" value={form.password} onChange={set("password")} autoComplete="current-password" /></div>
        {err && <p className="err">{err}</p>}
        <button className="btn" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>
        <p className="muted">No workspace yet? <a href="#/pricing" style={{ textDecoration: "underline" }}>See plans</a></p>
      </form>
    </div></section>
  );
}

function Delta({ value, goodWhenUp = true }) {
  if (value === null || value === undefined) return null;
  const good = goodWhenUp ? value >= 0 : value <= 0;
  return <small className={good ? "up" : "down"}>{value >= 0 ? "▲" : "▼"} {Math.abs(value).toFixed(1)}% vs last year</small>;
}

function MonthlyChart({ months }) {
  const W = 720, H = 260, L = 50, B = 26, T = 10, R = 8;
  const iw = W - L - R, ih = H - T - B, step = iw / 12;
  const max = Math.max(...months.flatMap(m => [m.revenue, m.expense]), 1) * 1.1;
  const min = Math.min(...months.map(m => m.profit), 0) * 1.1; // below zero in a loss month
  const y = v => T + ih - ((v - min) / (max - min)) * ih;
  const line = months.map((m, i) => `${L + step * i + step / 2},${y(m.profit)}`).join(" ");
  return (
    <svg className="chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Monthly revenue, expenses and profit">
      {[0, 1, 2, 3, 4].map(i => {
        const v = min + ((max - min) * i) / 4;
        return <g key={i}><line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke="var(--line)" /><text x={L - 6} y={y(v) + 4} textAnchor="end">{short(v)}</text></g>;
      })}
      {months.map((m, i) => (
        <g key={i}>
          <rect x={L + step * i + step * .15} y={y(m.revenue)} width={step * .3} height={y(0) - y(m.revenue)} fill="var(--gold)" rx="2" />
          <rect x={L + step * i + step * .5} y={y(m.expense)} width={step * .3} height={y(0) - y(m.expense)} fill="var(--text)" opacity=".8" rx="2" />
          <text x={L + step * i + step / 2} y={H - 8} textAnchor="middle">{MONTHS[i]}</text>
        </g>
      ))}
      <polyline points={line} fill="none" stroke="var(--ok)" strokeWidth="3" strokeLinejoin="round" />
    </svg>
  );
}

function CompareChart({ a, b, ya, yb }) {
  const W = 720, H = 240, L = 50, B = 26, T = 10, R = 8;
  const iw = W - L - R, ih = H - T - B;
  const all = [...a, ...b].map(m => m.profit);
  const hi = Math.max(...all, 1), lo = Math.min(...all, 0), span = (hi - lo) * 1.1 || 1;
  const y = v => T + ih - ((v - lo) / span) * ih;
  const pts = arr => arr.map((m, i) => `${L + (iw / 11) * i},${y(m.profit)}`).join(" ");
  return (
    <svg className="chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Profit comparison by month">
      {[0, 1, 2, 3].map(i => {
        const v = lo + (span * i) / 3;
        return <g key={i}><line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke="var(--line)" /><text x={L - 6} y={y(v) + 4} textAnchor="end">{short(v)}</text></g>;
      })}
      {MONTHS.map((m, i) => <text key={m} x={L + (iw / 11) * i} y={H - 8} textAnchor="middle">{m}</text>)}
      <polyline points={pts(b)} fill="none" stroke="var(--muted)" strokeWidth="2.5" strokeDasharray="6 5" />
      <polyline points={pts(a)} fill="none" stroke="var(--gold)" strokeWidth="3.5" strokeLinejoin="round" />
    </svg>
  );
}

function HBars({ items }) {
  const max = items[0]?.total || 1;
  return items.map(it => (
    <div className="hbar" key={it.name}>
      <span>{it.name}</span><span><i style={{ width: (it.total / max) * 100 + "%" }} /></span><span>{short(it.total)}</span>
    </div>
  ));
}

function Overview({ say, refresh }) {
  const [year, setYear] = useState("");
  const [compare, setCompare] = useState("");
  const [d, setD] = useState(null);
  const load = () => API.overview(year, compare).then(setD).catch(e => say(e.message));
  useEffect(() => { load(); }, [year, compare]);

  if (!d) return <p className="muted">Loading…</p>;
  if (d.empty) {
    return (
      <div className="card empty">
        <h3>No data yet</h3>
        <p className="muted">Add your ledger in the Data tab, or load two years of sample data to see the charts.</p>
        <div className="row" style={{ justifyContent: "center" }}>
          <button className="btn" onClick={async () => { try { await API.loadSample(); refresh(); load(); } catch (e) { say(e.message); } }}>Load sample data</button>
          <a className="btn ghost" href="#/app/data">Go to Data</a>
        </div>
      </div>
    );
  }

  const t = d.current.totals;
  const c = d.change;
  return (
    <>
      <div className="chips">
        <span className="lbl">Year</span>
        <select className="f" value={d.year} onChange={e => setYear(e.target.value)}>{d.years.map(y => <option key={y}>{y}</option>)}</select>
        <span className="lbl">Compare with</span>
        <select className="f" value={d.compare || ""} onChange={e => setCompare(e.target.value)}>
          {d.years.filter(y => y !== d.year).map(y => <option key={y}>{y}</option>)}
          {!d.compare && <option value="">None</option>}
        </select>
      </div>
      <div className="verdict rise">{d.verdict}</div>
      <button className="btn ghost sm" style={{ marginBottom: "1rem" }} onClick={() => print()}>Download report (PDF)</button>
      <div className="grid4">
        <div className="card kpi rise" style={{ "--d": 1 }}><span className="lbl">Revenue</span><b>{short(t.revenue)}</b><Delta value={c?.revenue} /></div>
        <div className="card kpi rise" style={{ "--d": 2 }}><span className="lbl">Expenses</span><b>{short(t.expense)}</b><Delta value={c?.expense} goodWhenUp={false} /></div>
        <div className="card kpi rise" style={{ "--d": 3 }}><span className="lbl">Profit</span><b>{short(t.profit)}</b><Delta value={c?.profit} /></div>
        <div className="card kpi rise" style={{ "--d": 4 }}><span className="lbl">Profit margin</span><b>{t.margin.toFixed(1)}%</b><small className="muted">of revenue</small></div>
      </div>
      <div className="card rise" style={{ "--d": 5 }}>
        <h3 className="serif" style={{ fontSize: "1.6rem" }}>{d.year}: revenue, expenses and profit</h3>
        <div className="legend"><span><i style={{ background: "var(--gold)" }} />Revenue</span><span><i style={{ background: "var(--text)" }} />Expenses</span><span><i style={{ background: "var(--ok)" }} />Profit</span></div>
        <MonthlyChart months={d.current.months} />
      </div>
      {d.previous && (
        <div className="card rise" style={{ "--d": 6 }}>
          <h3 className="serif" style={{ fontSize: "1.6rem" }}>Profit: {d.year} against {d.compare}</h3>
          <div className="legend"><span><i style={{ background: "var(--gold)" }} />{d.year}</span><span><i style={{ background: "var(--muted)" }} />{d.compare}</span></div>
          <CompareChart a={d.current.months} b={d.previous.months} ya={d.year} yb={d.compare} />
        </div>
      )}
      <div className="card scroll">
        <h3 className="serif" style={{ fontSize: "1.6rem" }}>Progress by year</h3>
        <table>
          <thead><tr><th>Year</th><th>Revenue</th><th>Expenses</th><th>Profit</th><th>Margin</th></tr></thead>
          <tbody>{d.history.map(h => <tr key={h.year}><td>{h.year}</td><td>{money(h.revenue)}</td><td>{money(h.expense)}</td><td>{money(h.profit)}</td><td>{h.margin.toFixed(1)}%</td></tr>)}</tbody>
        </table>
      </div>
      <div className="grid2">
        <div className="card"><h3 className="serif" style={{ fontSize: "1.6rem" }}>Where the money goes</h3><HBars items={d.current.expenseByCategory} /></div>
        <div className="card"><h3 className="serif" style={{ fontSize: "1.6rem" }}>Top clients</h3><HBars items={d.current.topClients} /></div>
      </div>
    </>
  );
}

function Data({ user, say, refresh, logout }) {
  const [d, setD] = useState(null);
  const file = useRef();
  const load = () => API.entries().then(setD).catch(e => say(e.message));
  useEffect(() => { load(); }, []);
  const after = msg => { say(msg); load(); refresh(); };

  const sample = async () => {
    try { const r = await API.loadSample(); after(`Sample data saved (${r.saved} entries)`); } catch (e) { say(e.message); }
  };
  const upload = async f => {
    try { const r = await API.importRows(parseCSV(await f.text())); after(`${r.saved} entries saved`); } catch (e) { say(e.message); }
    file.current.value = "";
  };
  const clear = async () => {
    if (!confirm("Delete all stored entries?")) return;
    try { const r = await API.clearEntries(); after(`${r.deleted} entries deleted`); } catch (e) { say(e.message); }
  };

  const exportAll = async () => {
    try { saveFile("fepru-export.csv", (await API.exportData()).csv); } catch (e) { say(e.message); }
  };
  const closeAccount = async () => {
    const password = prompt("This erases your account and all data. Enter your password to confirm.");
    if (!password) return;
    try { await API.deleteAccount(password); logout(); } catch (e) { say(e.message); }
  };

  return (
    <>
      <div className="card">
        <span className="lbl">Storage used</span>
        <p className="serif" style={{ fontSize: "1.8rem" }}>{user.used.toLocaleString()} of {user.entryLimit.toLocaleString()} entries</p>
        <div className="prog"><i style={{ width: Math.min(user.used / user.entryLimit * 100, 100) + "%" }} /></div>
        <div className="row">
          <button className="btn" onClick={() => file.current.click()}>Import CSV</button>
          <button className="btn ghost" onClick={sample}>Load sample data</button>
          <button className="btn ghost" onClick={downloadTemplate}>Download template</button>
          <button className="btn ghost" onClick={exportAll}>Export my data</button>
          <button className="btn ghost" onClick={clear}>Delete all</button>
          <button className="btn ghost" onClick={closeAccount}>Close account</button>
        </div>
        <input ref={file} type="file" accept=".csv" hidden onChange={e => e.target.files[0] && upload(e.target.files[0])} />
        <p className="muted" style={{ marginTop: ".8rem", fontSize: ".85rem" }}>CSV columns: id, date (YYYY-MM-DD), vendor, category, type (revenue or expense), amount.</p>
      </div>
      <div className="card scroll">
        <table>
          <thead><tr><th>Ref</th><th>Date</th><th>Vendor</th><th>Category</th><th>Type</th><th>Amount</th></tr></thead>
          <tbody>
            {d?.entries.map(e => <tr key={e.ref}><td>{e.ref}</td><td>{e.date}</td><td>{e.vendor}</td><td>{e.category}</td><td className={e.type}>{e.type}</td><td>{money(e.amount)}</td></tr>)}
            {d && !d.entries.length && <tr><td colSpan="6" className="muted">Nothing stored yet.</td></tr>}
          </tbody>
        </table>
        {d && d.total > d.entries.length && <p className="muted" style={{ marginTop: ".6rem" }}>Showing the latest {d.entries.length} of {d.total.toLocaleString()} entries.</p>}
      </div>
    </>
  );
}

function ChangeCell({ value, money: isMoney }) {
  if (value === null || value === undefined) return <span className="muted">first run</span>;
  if (value === 0) return <span className="muted">no change</span>;
  return <span className={value < 0 ? "up" : "down"}>{value < 0 ? "▼" : "▲"} {isMoney ? short(Math.abs(value)) : Math.abs(value)}</span>;
}

function Audits({ say }) {
  const [list, setList] = useState([]);
  const [sel, setSel] = useState(null);
  const [detail, setDetail] = useState(null);
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(null);

  const loadList = () => API.audits().then(l => { setList(l); return l; });
  const pick = id => { setSel(id); API.audit(id).then(setDetail).catch(e => say(e.message)); };
  useEffect(() => { loadList().then(l => l[0] && pick(l[0].id)).catch(e => say(e.message)); }, []);

  const run = async () => {
    setBusy(true);
    try {
      const a = await API.runAudit();
      say(`Audit saved: ${a.flagged} entries flagged`);
      await loadList();
      pick(a.id);
    } catch (e) { say(e.message); }
    setBusy(false);
  };
  const mark = async (f, status) => {
    try {
      await API.setFinding(detail.audit.id, f.id, status);
      setDetail(d => ({ ...d, findings: d.findings.map(x => x.id === f.id ? { ...x, status } : x) }));
      setOpen(null);
      say(`${f.ref} marked ${status.toLowerCase()}`);
    } catch (e) { say(e.message); }
  };

  return (
    <>
      <div className="card">
        <div className="row" style={{ marginTop: 0, alignItems: "center", justifyContent: "space-between" }}>
          <p className="muted" style={{ maxWidth: "52ch" }}>Run the rules over everything you have stored. Each audit is saved and compared with the one before it.</p>
          <button className="btn" onClick={run} disabled={busy}>{busy ? "Auditing…" : "Run audit"}</button>
        </div>
      </div>
      {list.length > 0 && (
        <div className="card scroll">
          <h3 className="serif" style={{ fontSize: "1.6rem" }}>Audit history</h3>
          <table>
            <thead><tr><th>Audit</th><th>Date</th><th>Entries</th><th>Flagged</th><th>High risk</th><th>Exposure</th></tr></thead>
            <tbody>
              {list.map(a => (
                <tr key={a.id} className={"click" + (a.id === sel ? " sel" : "")} onClick={() => pick(a.id)}>
                  <td>#{list.length - list.indexOf(a)}</td><td>{new Date(a.created_at).toLocaleString()}</td><td>{a.total}</td>
                  <td>{a.flagged} <ChangeCell value={a.change?.flagged} /></td>
                  <td>{a.high} <ChangeCell value={a.change?.high} /></td>
                  <td>{short(a.exposure)} <ChangeCell value={a.change?.exposure} money /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {detail && (
        <div className="card scroll">
          <h3 className="serif" style={{ fontSize: "1.6rem" }}>Findings</h3>
          <table>
            <thead><tr><th>Ref</th><th>Date</th><th>Vendor</th><th>Amount</th><th>Risk</th><th>Status</th></tr></thead>
            <tbody>
              {detail.findings.map(f => (
                <tr className="click" key={f.id} onClick={() => setOpen(f)}>
                  <td>{f.ref}</td><td>{f.date}</td><td>{f.vendor}</td><td>{money(f.amount)}</td>
                  <td><span className={"risk " + f.level}>{f.level}</span></td><td>{f.status}</td>
                </tr>
              ))}
              {!detail.findings.length && <tr><td colSpan="6" className="muted">Nothing suspicious found.</td></tr>}
            </tbody>
          </table>
        </div>
      )}
      {!list.length && <div className="card empty"><h3>No audits yet</h3><p className="muted">Store some data, then run your first audit.</p></div>}
      {open && (
        <>
          <div className="ov" onClick={() => setOpen(null)} />
          <div className="dr">
            <span className="lbl">{open.ref} · {open.date}</span>
            <h3>{open.vendor}</h3>
            <p className="serif" style={{ fontSize: "1.8rem" }}>{money(open.amount)}</p>
            <p><span className={"risk " + open.level}>{open.level}</span> · score {open.score} · {open.type}</p>
            <p className="lbl" style={{ marginTop: "1rem" }}>Why it was flagged</p>
            <ul>{open.reasons.map(r => <li key={r}>{r}</li>)}</ul>
            <div className="row">
              <button className="btn" onClick={() => mark(open, "Reviewed")}>Mark reviewed</button>
              <button className="btn ghost" onClick={() => mark(open, "Escalated")}>Escalate</button>
              <button className="btn ghost" onClick={() => setOpen(null)}>Close</button>
            </div>
          </div>
        </>
      )}
    </>
  );
}

function Calculator({ totals }) {
  const [growth, setGrowth] = useState(10);
  const [cut, setCut] = useState(5);
  const revenue = totals.revenue * (1 + growth / 100);
  const profit = revenue - totals.expense * (1 - cut / 100);
  return (
    <div className="card">
      <h3 className="serif" style={{ fontSize: "1.6rem" }}>What-if calculator</h3>
      <label className="lbl">Revenue growth: {growth}%</label>
      <input type="range" min="-30" max="50" value={growth} onChange={e => setGrowth(Number(e.target.value))} style={{ width: "100%" }} />
      <label className="lbl">Expense reduction: {cut}%</label>
      <input type="range" min="-20" max="30" value={cut} onChange={e => setCut(Number(e.target.value))} style={{ width: "100%" }} />
      <p>Projected revenue <b>{money(revenue)}</b></p>
      <p>Projected profit <b>{money(profit)}</b> ({money(profit - totals.profit)} change)</p>
      <p>Projected margin <b>{revenue ? (profit / revenue * 100).toFixed(1) : 0}%</b></p>
    </div>
  );
}

function Advisor({ say }) {
  const [d, setD] = useState(null);
  const [form, setForm] = useState({ industry: "retail", employees: 20, targetMargin: 25 });
  const [question, setQuestion] = useState("What should I fix first, and in what order?");
  const [answer, setAnswer] = useState("");
  const [busy, setBusy] = useState(false);
  const load = () => API.advisor().then(r => { setD(r); if (r.profile) setForm(r.profile); }).catch(e => say(e.message));
  useEffect(() => { load(); }, []);
  const set = k => e => setForm({ ...form, [k]: e.target.value });

  const save = async e => {
    e.preventDefault();
    try { await API.saveProfile(form); say("Profile saved"); load(); } catch (ex) { say(ex.message); }
  };
  const ask = async e => {
    e.preventDefault();
    setBusy(true);
    try { setAnswer((await API.ask(question)).answer); } catch (ex) { say(ex.message); }
    setBusy(false);
  };

  if (!d) return <p className="muted">Loading…</p>;
  return (
    <>
      <form className="card grid" onSubmit={save}>
        <h3 className="serif" style={{ fontSize: "1.6rem" }}>Tell us about your company</h3>
        <div><label className="lbl">Industry</label><select className="f" value={form.industry} onChange={set("industry")}>{d.industries.map(i => <option key={i}>{i}</option>)}</select></div>
        <div><label className="lbl">Employees</label><input className="f" type="number" min="1" value={form.employees} onChange={set("employees")} /></div>
        <div><label className="lbl">Target profit margin (%)</label><input className="f" type="number" min="0" max="99" value={form.targetMargin} onChange={set("targetMargin")} /></div>
        <button className="btn">Save profile</button>
      </form>
      {d.tips.length > 0 && (
        <div className="card">
          <h3 className="serif" style={{ fontSize: "1.6rem" }}>Your improvement plan{d.year ? ` for ${d.year}` : ""}</h3>
          <ol>{d.tips.map(t => <li key={t}>{t}</li>)}</ol>
        </div>
      )}
      {d.totals && <Calculator totals={d.totals} />}
      {d.profile && (
        <form className="card grid" onSubmit={ask}>
          <h3 className="serif" style={{ fontSize: "1.6rem" }}>Ask the AI audit assistant</h3>
          <p className="muted">Only totals and category names are sent to the AI, never your company, vendor or client names. Do not type names in your question.</p>
          <textarea className="f" rows="3" maxLength="500" value={question} onChange={e => setQuestion(e.target.value)} />
          <button className="btn" disabled={busy || !d.aiOn}>{d.aiOn ? (busy ? "Thinking…" : "Ask") : "AI not switched on"}</button>
          {answer && <p style={{ whiteSpace: "pre-wrap" }}>{answer}</p>}
        </form>
      )}
    </>
  );
}

function Security() {
  const points = [
    ["Your data is yours", "Export everything as CSV, delete it, or close your account at any time."],
    ["Names are encrypted", "Vendor and client names are encrypted with AES-256 before they reach the database, with a separate key for each company."],
    ["Kept apart", "Every request is limited to your own account."],
    ["Passwords", "Stored only as bcrypt hashes. Repeated sign-in attempts are blocked."],
    ["Payments", "Card details are entered on Stripe's page and never touch Fepru."],
    ["AI", "The assistant receives totals and category names only."],
    ["Honest limits", "Fepru's server holds the encryption key so that it can calculate your results. Customer-owned storage and keys are on our roadmap."]
  ];
  return (
    <section className="page"><div className="wrap">
      <span className="lbl">Security</span>
      <h1>How your data is protected.</h1>
      {points.map(([title, body]) => <div className="card" key={title}><h3>{title}</h3><p className="muted">{body}</p></div>)}
    </div></section>
  );
}

function Activity({ say }) {
  const [logs, setLogs] = useState([]);
  useEffect(() => { API.logs().then(setLogs).catch(e => say(e.message)); }, []);
  return (
    <div className="card scroll">
      <table>
        <thead><tr><th>Time</th><th>User</th><th>Action</th></tr></thead>
        <tbody>{logs.map((l, i) => <tr key={i}><td>{new Date(l.created_at).toLocaleString()}</td><td>{l.who}</td><td>{l.action}</td></tr>)}</tbody>
      </table>
    </div>
  );
}

function Workspace({ user, setUser, logout, view }) {
  const [toast, setToast] = useState("");
  const say = m => { setToast(m); setTimeout(() => setToast(""), 2800); };
  const refresh = () => API.me().then(setUser).catch(() => {});
  const nav = [["overview", "Overview"], ["data", "Data"], ["audits", "Audits"], ["advisor", "Advisor"], ["activity", "Activity"]];
  const titles = { overview: "Overview", data: "Your data", audits: "Audits", advisor: "Advisor", activity: "Activity" };
  const current = titles[view] ? view : "overview";

  return (
    <div className="app">
      <aside className="side"><div className="side-in">
        <a className="logo" href="#/"><img src="assets/logo.png" alt="" />Fepru</a>
        {nav.map(([id, name]) => <a key={id} className={"nav" + (current === id ? " on" : "")} href={"#/app/" + id}>{name}</a>)}
        <div className="org"><b>{user.org}</b>{user.email}<br /><button className="link" onClick={logout}>Sign out</button></div>
      </div></aside>
      <main className="main">
        <div className="top"><h2>{titles[current]}</h2><span className="tag plan">{user.planName} plan · {user.used.toLocaleString()} / {user.entryLimit.toLocaleString()} entries</span></div>
        {current === "overview" && <Overview say={say} refresh={refresh} />}
        {current === "data" && <Data user={user} say={say} refresh={refresh} logout={logout} />}
        {current === "audits" && <Audits say={say} />}
        {current === "advisor" && <Advisor say={say} />}
        {current === "activity" && <Activity say={say} />}
      </main>
      {toast && <div className="toast" role="status">{toast}</div>}
    </div>
  );
}

function App() {
  const route = useRoute();
  const [user, setUser] = useState(null);
  const [booting, setBooting] = useState(!!API.token());

  useEffect(() => {
    if (API.token()) API.me().then(setUser).catch(() => API.clear()).finally(() => setBooting(false));
  }, []);
  useEffect(() => { window.scrollTo(0, 0); }, [route[0]]);
  useEffect(() => { if (route[0] === "app" && !booting && !user) go("/login"); });

  const logout = () => { API.clear(); setUser(null); go("/"); };
  const onLogin = u => { setUser(u); go("/app/overview"); };

  if (route[0] === "app") {
    if (booting || !user) return <p className="page wrap">Loading…</p>;
    return <Workspace user={user} setUser={setUser} logout={logout} view={route[1]} />;
  }

  const pages = {
    pricing: <Pricing />,
    security: <Security />,
    welcome: <Welcome sessionId={new URLSearchParams(location.search).get("session_id")} />,
    register: <Register planId={route[1]} />,
    login: <Login defaultEmail={route[1] ? decodeURIComponent(route[1]) : ""} onLogin={onLogin} />
  };
  return <PublicShell route={route} user={user}>{pages[route[0]] || <Home />}</PublicShell>;
}

ReactDOM.createRoot(document.getElementById("root")).render(<App />);
