"use client";
import { useState as state, useEffect, useRef, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import {
  ArrowRight,
  ArrowUpRight,
  Search,
  Layers,
  ShieldCheck,
  Zap,
  Copy,
  RefreshCw,
  Wallet as Icon,
  LayoutDashboard,
  Activity,
  Code2,
  Send,
  Plus,
  Receipt,
  Shield,
  Link2,
  BookOpen,
  Menu,
  X,
  Check,
  Box,
} from "lucide-react";
import * as S from "../../packages/sdk";
import {
  addr,
  u,
  read,
  invoke,
  units,
  money,
  fmt,
  v,
  deployment,
} from "../../packages/sdk";
import { TransactionBuilder, type Transaction } from "@stellar/stellar-sdk";
import { QRCodeSVG } from "qrcode.react";
const product = "float",
  title = "Float",
  repo = "https://github.com/greyw0rks/stellar-" + product;
const explorer = "https://stellar.expert/explorer/testnet/";
const short = (x: string) => (x ? x.slice(0, 6) + "…" + x.slice(-6) : "—");
const cached = (k: string) => sessionStorage.getItem(product + k) || "";
const save = (k: string, s: string) => sessionStorage.setItem(product + k, s);
function Logo() {
  return (
    <a href="/" className="logo">
      <i />
      {title}
    </a>
  );
}
function CopyText({ text }: { text: string }) {
  let [ok, set] = state(false);
  return (
    <button
      className="bare"
      title="Copy"
      onClick={async () => {
        await navigator.clipboard.writeText(text);
        set(true);
        setTimeout(() => set(false), 1800);
      }}
    >
      {ok ? <Check /> : <Copy />}
    </button>
  );
}
function Field({
  name,
  value,
  set,
  placeholder = "",
  type = "text",
}: {
  name: string;
  value: string;
  set: (x: string) => void;
  placeholder?: string;
  type?: string;
}) {
  return (
    <label>
      {name}
      <input
        type={type}
        value={value}
        placeholder={placeholder}
        onChange={(e) => set(e.target.value)}
      />
    </label>
  );
}
function Share({ url }: { url: string }) {
  return (
    <div className="row">
      <QRCodeSVG size={104} marginSize={4} value={url} />
      <a href={url}>
        Open link <ArrowUpRight />
      </a>
      <CopyText text={url} />
    </div>
  );
}
function Landing() {
  const art = useRef<HTMLDivElement>(null),
    [open, toggle] = state(false);
  useEffect(() => {
    const el = art.current!;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let cleanup = () => {};
    let alive = true;
    const io = new IntersectionObserver(([e]) => {
      el.classList.toggle("still", !e.isIntersecting);
    });
    io.observe(el);

    return () => {
      alive = false;
      io.disconnect();
      cleanup();
    };
  }, []);
  return (
    <main className="home">
      <div className="cover">
        <header>
          <Logo />
          <nav className={open ? "show" : ""}>
            <a href="#product">Product</a>
            <a href="/invoices">Invoices</a>
            <a href="/docs">Developers</a>
            <a href="#pricing">Pricing</a>
          </nav>
          <a className="btn" href="/app">
            Open Float <ArrowUpRight />
          </a>
          <button
            className="bare mobile"
            aria-label="Menu"
            onClick={() => toggle(!open)}
          >
            {open ? <X /> : <Menu />}
          </button>
        </header>
        <section className="hero">
          <div className="intro">
            <h1>
              Money with
              <br />
              <em>a place to go.</em>
            </h1>
            <p>
              Give every payment a purpose. Set aside payroll, taxes and
              reserves the moment your business gets paid.
            </p>
            <div className="row">
              <a href="/app" className="btn">
                Open Float <ArrowRight />
              </a>
            </div>
            <div className="traits">
              <span>
                <Layers />
                Allocate
              </span>
              <span>
                <Zap />
                Pay
              </span>
              <span>
                <ShieldCheck />
                Protect
              </span>
            </div>
          </div>
          <div className="art" ref={art}>
            <img alt="Three suspended ceramic layers" src="/layers.png" />
          </div>
        </section>
      </div>
      <section id="product" className="lower">
        <small>How it works</small>
        <h2>One deposit, four accounts.</h2>
        <div className="steps">
          {[
            ["Open an account", "Create a workspace with your Stellar wallet."],
            [
              "Set your split",
              "Choose how much of every deposit goes into each account.",
            ],
            [
              "Control spending",
              "Set a teammate’s limit or approve an outgoing payment.",
            ],
          ].map(([name, body], i) => (
            <article key={name}>
              <small>0{i + 1}</small>
              <h3>{name}</h3>
              <p>{body}</p>
            </article>
          ))}
        </div>
        <div className="row foot" id="pricing">
          <div>
            <small>Pricing</small>
            <h3>Free on testnet</h3>
            <p>Business subscriptions are planned after the pilot.</p>
          </div>
          <a className="btn" href="/app">
            Open dashboard <ArrowRight />
          </a>
        </div>
        <details>
          <summary>What am I signing?</summary>
          <p>
            Only testnet transactions. Demo wallets live in this browser tab.
            Freighter signs with your connected account. Payments use Circle’s
            Stellar testnet USDC. Test tokens have no cash value.
          </p>
        </details>
        <details>
          <summary>Where can I verify the code?</summary>
          <p>
            <a href={repo}>Open the repository ↗</a> or{" "}
            <a href="/docs">read the SDK guide ↗</a>.
          </p>
        </details>
      </section>
    </main>
  );
}
const tabs = [
  ["Overview", "overview"],
  ["Payments", "payments"],
  ["Invoices", "invoices"],
  ["Rules & access", "rules"],
  ["Activity", "activity"],
  ["SDK guide", "docs"],
];
const icons = [
  LayoutDashboard,
  Send,
  Receipt,
  Shield,
  Activity,
  BookOpen,
  Code2,
];
type Log = { label: string; hash: string; who: string; time: string };
function demo(which: string) {
  let key = cached("key" + which);
  if (!key) {
    key = S.Keypair.random().secret();
    save("key" + which, key);
  }
  return S.local(S.Keypair.fromSecret(key));
}
export default function App() {
  let [page, setPage] = state(""),
    [wallet, setWallet] = state<S.Wallet>(),
    [slot, setSlot] = state("A"),
    [rev, reload] = state(0),
    [busy, wait] = state(""),
    [notice, say] = state(""),
    [logs, setLogs] = state<Log[]>([]),
    [bal, setBal] = state("…");
  useEffect(() => {
    let path = location.pathname.split("/").filter(Boolean);
    if (!path.length) return;
    let w = cached("slot") || "A";
    setSlot(w);
    setWallet(demo(w));
    setLogs(JSON.parse(cached("history") || "[]"));
    setPage(path.at(-1) === "app" ? tabs[0][1] : path.at(-1)!);
  }, []);
  let me = wallet?.address || "";
  useEffect(() => {
    let live = true;
    if (me) {
      setBal("…");
      S.balance(me)
        .then((x) => {
          if (live) setBal(fmt(x));
        })
        .catch(() => {
          if (live) setBal("Unfunded · 0.00");
        });
    }
    return () => {
      live = false;
    };
  }, [me, rev]);
  const pathname = usePathname();
  if (!wallet)
    return pathname === "/" ? (
      <Landing />
    ) : (
      <main className="lower">
        <Logo />
        <p>Opening workspace…</p>
      </main>
    );
  const w = wallet,
    other = demo(slot === "A" ? "B" : "A").address;
  async function run(label: string, task: () => Promise<string | void>) {
    if (busy) return;
    wait(label);
    say("");
    try {
      let hash = await task();
      if (hash) {
        let next = [
          { label, hash, time: new Date().toLocaleString(), who: me },
          ...logs,
        ].slice(0, 100);
        save("history", JSON.stringify(next));
        setLogs(next);
        say(label + " confirmed");
        reload((x) => x + 1);
      }
    } catch (e) {
      const msg = (e as Error).message || String(e);
      say(
        /WasmVm|InvalidAction|HostError|simulation/i.test(msg)
          ? "Rejected by Stellar simulation. " +
              (msg.match(/(?:panicked|Error\(Contract)[^\n]{0,130}/)?.[0] ||
                "Check permissions, limits, timing and balances.")
          : msg.slice(0, 230),
      );
    } finally {
      wait("");
    }
  }
  function switchTo(id: string) {
    if (id === "external") {
      run("Freighter", async () => {
        let f = await import("@stellar/freighter-api");
        let r = await f.requestAccess();
        if (!r.address)
          throw Error("Unlock Freighter and select Stellar testnet");
        setWallet({
          address: r.address,
          async sign(t) {
            const x = await f.signTransaction(t.toXDR(), {
              address: r.address,
              networkPassphrase: S.net,
            });
            if (!x.signedTxXdr) throw Error("Signing cancelled");
            return TransactionBuilder.fromXDR(
              x.signedTxXdr,
              S.net,
            ) as Transaction;
          },
        });
        setSlot(id);
        say("Freighter connected for this view");
      });
      return;
    }
    setWallet(demo(id));
    setSlot(id);
    save("slot", id);
    say("");
  }
  let ctx = { page, w, me, other, rev, run, say, switchTo, slot };
  return (
    <div className="shell">
      <aside>
        <Logo />
        <nav>
          {tabs.map(([name, p], i) => {
            let I = icons[i];
            return (
              <a key={p} className={p === page ? "active" : ""} href={"/" + p}>
                <I />
                {name}
              </a>
            );
          })}
        </nav>
        <a href={repo} className="source">
          <Code2 /> GitHub ↗
        </a>
      </aside>
      <main className="desk">
        <div className="row spread">
          <small>
            <i className="dot" /> Stellar testnet
          </small>
          <div className="row">
            <button
              title="Refresh ledger"
              className="bare"
              onClick={() => reload((x) => x + 1)}
            >
              <RefreshCw />
            </button>
            <select
              aria-label="Wallet"
              disabled={!!busy}
              value={slot}
              onChange={(e) => switchTo(e.target.value)}
            >
              <option value="A">Owner · A</option>
              <option value="B">Teammate · B</option>
              <option value="external">Freighter</option>
            </select>
          </div>
        </div>
        <div className="wallet row">
          <Icon />
          <a title={me} href={explorer + "account/" + me} target="_blank">
            {short(me)}
          </a>
          <CopyText text={me} />
          <b>{bal} test USDC</b>
          <button
            className="sub"
            disabled={!!busy}
            onClick={() => run("Fund wallet", () => S.fund(w))}
          >
            <Plus /> Fund wallet
          </button>
        </div>
        <details className="hint">
          <summary>
            Circle testnet USDC · Demo keys expire when the tab closes
          </summary>
          Funding creates an account with Friendbot if needed and exchanges up
          to 2,400 test XLM for 1,200 Circle testnet USDC. Fund both demo
          wallets before sending. Testnet assets have no monetary value.
          Freighter connects per page. Never use real funds.
        </details>
        {(busy || notice) && (
          <div role="status" className="status">
            {busy ? busy + " · Waiting for Stellar…" : notice}
            {!busy && notice.endsWith("confirmed") && logs[0] && (
              <a href={explorer + "tx/" + logs[0].hash} target="_blank">
                Receipt ↗
              </a>
            )}
            {!busy && (
              <button
                aria-label="Dismiss"
                className="bare"
                onClick={() => say("")}
              >
                <X />
              </button>
            )}
          </div>
        )}
        <fieldset disabled={!!busy}>
          {page === "docs" ? (
            <Docs />
          ) : page !== "activity" ? (
            <Desk {...ctx} />
          ) : null}
        </fieldset>
        {page !== "docs" && (
          <section className="box history">
            <h3>Activity</h3>
            {!logs.length && (
              <p>Confirmed transactions in this tab will appear here.</p>
            )}
            {logs.slice(0, page === "activity" ? 100 : 5).map((x) => (
              <a
                key={x.hash}
                className="line"
                target="_blank"
                href={explorer + "tx/" + x.hash}
              >
                <Check />
                <b>{x.label}</b>
                <span>{short(x.who)}</span>
                <span>{x.time}</span>
                <ArrowUpRight />
              </a>
            ))}
          </section>
        )}
        <footer>
          <a
            href={explorer + "contract/" + deployment.contract}
            target="_blank"
          >
            Contract {short(deployment.contract)} ↗
          </a>
          <a href={explorer + "contract/" + deployment.token} target="_blank">
            Demo asset ↗
          </a>
        </footer>
      </main>
    </div>
  );
}
type Props = {
  page: string;
  w: S.Wallet;
  me: string;
  other: string;
  rev: number;
  slot: string;
  say: (s: string) => void;
  switchTo: (s: string) => void;
  run: (label: string, task: () => Promise<string | void>) => Promise<void>;
};
function Docs() {
  return (
    <section className="box">
      <small>Developer guide</small>
      <h2>{title} SDK</h2>
      <p>
        The owner address identifies an organization. Whole percentage weights
        must total 100. Deposits and invoice settlement allocate in the same
        transaction.
      </p>
      <pre>npm install github:greyw0rks/stellar-{product}</pre>
      <pre>
        {
          'const f = new Float()\nawait f.org(ownerAddress)\nawait f.deposit(wallet, ownerAddress, "1000")'
        }
      </pre>
      <p>
        Amounts are decimal strings with up to seven fractional digits. Confirm
        each hash before retrying. Testnet can reset.
      </p>
      <a href={repo} className="btn">
        Source and API <ArrowUpRight />
      </a>
    </section>
  );
}

const sdk = new S.Float(),
  names = ["Operations", "Payroll", "Tax", "Reserves"],
  colors = ["#154632", "#548363", "#85aa74", "#c1dc88"];
function Desk({ w, me, other, rev, run, say, page }: Props) {
  let query = new URLSearchParams(location.search);
  let [payment, setPayment] = state("20"),
    [billing, setBilling] = state("100");
  let [id, I] = state(query.get("org") || cached("org") || me),
    [name, N] = state("Cedar Studio"),
    [rules, R] = state(["40", "30", "20", "10"]),
    [o, O] = state<any>(),
    [amount, A] = state("1000"),
    [src, F] = state("0"),
    [dst, D] = state("1"),
    [to, T] = state(other),
    [limit, L] = state("20"),
    [ref, B] = state("Design services"),
    [bills, H] = state<any[]>([]),
    [num, U] = state(query.get("bill") || "");
  useEffect(() => {
    let live = true;
    O(undefined);
    H([]);
    sdk
      .org(id)
      .then(async (x) => {
        if (!live) return;
        O(x || null);
        if (!x) return;
        R(x.weights.map(String));
        let ids = Array.from(
          { length: Math.min(8, x.bills) },
          (_, i) => x.bills - i,
        );
        if (num && !ids.includes(+num)) ids.unshift(+num);
        let items = await Promise.all(
          ids.map(async (i) => ({
            ...(await read("invoice", [addr(id), u(i)])),
            num: i,
          })),
        );
        if (live) H(items);
      })
      .catch((e) => say(e.message));
    return () => {
      live = false;
    };
  }, [id, rev]);
  useEffect(() => {
    T(other);
  }, [other]);
  let owner = id === me;
  function pick(name: string, x: string, set: (s: string) => void) {
    return (
      <label>
        {name}
        <select value={x} onChange={(e) => set(e.target.value)}>
          {names.map((n, i) => (
            <option key={i} value={i}>
              {n}
            </option>
          ))}
        </select>
      </label>
    );
  }
  const weights = (
    <div className="weights">
      {names.map((n, i) => (
        <Field
          key={n}
          name={n + " %"}
          value={rules[i]}
          set={(s) => R(rules.map((a, j) => (j === i ? s : a)))}
        />
      ))}
    </div>
  );
  const input = <Field name="Amount · test USDC" value={amount} set={A} />;
  return (
    <>
      <h2>{o?.name || "Business account"}</h2>
      {!owner && (
        <p>
          Viewing {short(id)} ·{" "}
          <button
            className="sub"
            onClick={() => {
              I(me);
              save("org", me);
            }}
          >
            My organization
          </button>
        </p>
      )}
      {o === undefined ? (
        <p>Reading Stellar…</p>
      ) : !o ? (
        <section className="box">
          <h3>Create an organization</h3>
          <Field name="Organization name" value={name} set={N} />
          <p>
            Split each incoming payment across four accounts. Use whole
            percentages totaling 100.
          </p>
          {weights}
          <button
            onClick={() =>
              run("Create organization", async () => {
                let h = await sdk.create(w, name, rules);
                save("org", me);
                I(me);
                return h;
              })
            }
          >
            Create organization <ArrowRight />
          </button>
        </section>
      ) : (
        <>
          <div className="grid">
            <section className="box">
              <small>Total balance · USDC</small>
              <h2>{fmt(BigInt(o.incoming) - BigInt(o.outgoing))}</h2>
              <div className="bar">
                {o.weights.map((x: number, i: number) => (
                  <div
                    key={i}
                    style={{ width: x + "%", background: colors[i] }}
                  />
                ))}
              </div>
              {names.map((n, i) => (
                <div key={n} className="line">
                  <i style={{ background: colors[i] }} />
                  {n}
                  <b>{fmt(o.funds[i])}</b>
                  {o.weights[i]}%
                </div>
              ))}
            </section>
            <section className="box">
              <h3>Cash flow</h3>
              <p>
                Received <b>+{fmt(o.incoming)}</b> · Paid{" "}
                <b>−{fmt(o.outgoing)}</b>
              </p>
              {input}
              <button
                onClick={() => run("Deposit", () => sdk.deposit(w, id, amount))}
              >
                Deposit & allocate
              </button>
            </section>
          </div>
          {page === "invoices" ? (
            <section className="box">
              <h3>Invoices</h3>
              {owner && (
                <>
                  <Field name="Description" value={ref} set={B} />
                  <Field
                    name="Invoice total"
                    value={billing}
                    set={setBilling}
                  />
                  <button
                    onClick={() =>
                      run("Invoice", () =>
                        invoke(w, "issue", [
                          addr(id),
                          v(ref),
                          money(units(billing)),
                        ]),
                      )
                    }
                  >
                    Create invoice
                  </button>
                </>
              )}
              {bills.map((b) => (
                <article key={b.num}>
                  <h3>
                    #{b.num} · {b.reference} · {fmt(b.amount)}
                  </h3>
                  {b.paid ? (
                    "Paid"
                  ) : (
                    <>
                      <Share
                        url={
                          location.origin +
                          "/invoices?org=" +
                          id +
                          "&bill=" +
                          b.num
                        }
                      />
                      <button
                        onClick={() =>
                          run("Settlement", () =>
                            invoke(w, "deposit", [
                              addr(id),
                              addr(me),
                              money(b.amount),
                              u(b.num),
                            ]),
                          )
                        }
                      >
                        Settle invoice
                      </button>
                    </>
                  )}
                </article>
              ))}
            </section>
          ) : page === "rules" ? (
            <section className="box">
              <h3>Allocation rules</h3>
              {weights}
              <button
                disabled={!owner}
                onClick={() =>
                  run("Allocation", () =>
                    invoke(w, "rules", [addr(id), S.weights(rules)]),
                  )
                }
              >
                Save allocation
              </button>
              <h3>Spending permissions</h3>
              <p>
                {short(o.delegate)} · {names[o.pocket]} · {fmt(o.allowance)}{" "}
                remaining
              </p>
              <Field name="Delegate address" value={to} set={T} />
              <div className="row">
                {pick("Account", src, F)}
                <Field name="Total limit (0 to revoke)" value={limit} set={L} />
                <button
                  disabled={!owner}
                  onClick={() =>
                    run("Permission", () =>
                      invoke(w, "grant", [
                        addr(id),
                        addr(to),
                        u(src),
                        money(limit === "0" ? 0n : units(limit)),
                      ]),
                    )
                  }
                >
                  Set permission
                </button>
              </div>
            </section>
          ) : (
            <section className="box">
              <h3>Payments</h3>
              <div className="row">
                {pick("From", src, F)}
                <Field
                  name="Outgoing amount"
                  value={payment}
                  set={setPayment}
                />
                {owner && (
                  <>
                    {pick("Move to", dst, D)}
                    <button
                      className="sub"
                      onClick={() =>
                        run("Move", () =>
                          invoke(w, "shift", [
                            addr(id),
                            u(src),
                            u(dst),
                            money(units(payment)),
                          ]),
                        )
                      }
                    >
                      Move funds
                    </button>
                  </>
                )}
              </div>
              <div className="row">
                <Field name="Payee address" value={to} set={T} />
                <button
                  onClick={() =>
                    run("Payment", () =>
                      sdk.pay(w, id, +src, to, payment, o.nonce),
                    )
                  }
                >
                  Approve & pay
                </button>
              </div>
              {!owner && (
                <p>
                  Allowance · {fmt(o.allowance)} from {names[o.pocket]} for{" "}
                  {short(o.delegate)}
                </p>
              )}
            </section>
          )}
        </>
      )}
    </>
  );
}
