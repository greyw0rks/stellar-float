import * as S from "../dist/index.js";
import assert from "node:assert/strict";
const {
  local,
  Keypair,
  addr,
  u,
  v,
  invoke,
  read,
  money,
  units,
  balance,
  fund,
} = S;
const a = local(Keypair.random()),
  b = local(Keypair.random()),
  A = a.address,
  B = b.address;
const log = async (label, p) => console.log(label, await p);
console.log("Participants", A, B);
await log("Fund A", fund(a));
await log("Fund B", fund(b));

const f = new S.Float();
await log("Create", f.create(a, "Cedar", ["40", "30", "20", "10"]));
await log("Deposit", f.deposit(b, A, "1000"));
assert.deepEqual(
  (await f.org(A)).funds,
  [400n, 300n, 200n, 100n].map((x) => x * 10000000n),
);
await log(
  "Move",
  invoke(a, "shift", [addr(A), u(0), u(2), money(units("25"))]),
);
await log(
  "Issue",
  invoke(a, "issue", [addr(A), v("Design"), money(units("100"))]),
);
await log("Settle", f.deposit(b, A, "100", 1));
assert.equal((await read("invoice", [addr(A), u(1)])).paid, true);
await log(
  "Limit",
  invoke(a, "grant", [addr(A), addr(B), u(0), money(units("20"))]),
);
await assert.rejects(
  f.pay(b, A, 0, A, "50", 0),
  /Error\(WasmVm|restricted|InvalidAction/,
);
await log("Pay", f.pay(b, A, 0, A, "20", 0));
assert.equal((await f.org(A)).outgoing, units("20"));
