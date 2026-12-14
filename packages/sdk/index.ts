import {
  Address,
  Asset,
  Contract,
  Keypair,
  Networks,
  Operation,
  TransactionBuilder,
  hash,
  nativeToScVal as v,
  rpc,
  scValToNative as native,
  type Transaction,
} from "@stellar/stellar-sdk";
export { Keypair, v, hash };
export const deployment = {
  issuer: "GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5",
  token: "CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA",
  contract: "CDSLZH6Z2FWJKMTZSD6DC4RUISJIJGLI7YYUVPNXNB5INTC2KGJR6ZKJ",
  source: "GD6EPZRHDKDXRXUTMBYK5IRDQFS5HU77QJF6KEPWYPJYIOSYRDU4AYUG",
};
export const server = new rpc.Server("https://soroban-testnet.stellar.org");
export const net = Networks.TESTNET,
  asset = new Asset("USDC", deployment.issuer);
export const addr = (x: string) => new Address(x).toScVal(),
  u = (x: number | string) => v(Number(x), { type: "u32" }),
  long = (x: string | number) => v(BigInt(x), { type: "u64" }),
  money = (x: bigint) => v(x, { type: "i128" });
export function units(s: string) {
  if (!/^\d{1,12}(\.\d{1,7})?$/.test(s) || !BigInt(s.replace(".", "")))
    throw Error("Enter a positive amount with up to seven decimal places");
  let [a, b = ""] = s.split(".");
  return BigInt(a + b.padEnd(7, "0"));
}
export function fmt(n: bigint) {
  let x = n.toString().padStart(8, "0");
  return (
    BigInt(x.slice(0, -7)).toLocaleString("en-US") +
    "." +
    x.slice(-7).replace(/0+$/, "").padEnd(2, "0")
  );
}
type Val = ReturnType<typeof v>;
export type Wallet = {
  address: string;
  sign: (tx: Transaction) => Promise<Transaction>;
};
export function local(key: Keypair): Wallet {
  return {
    address: key.publicKey(),
    async sign(tx) {
      tx.sign(key);
      return tx;
    },
  };
}
export async function submit(
  w: Wallet,
  ops: ReturnType<typeof Operation.changeTrust>[],
  classic = false,
) {
  let builder = new TransactionBuilder(await server.getAccount(w.address), {
    networkPassphrase: net,
    fee: "10000",
  });
  for (const op of ops) builder.addOperation(op);
  let tx = builder.setTimeout(120).build();
  if (!classic) tx = await server.prepareTransaction(tx);
  let r = await server.sendTransaction(await w.sign(tx));
  if (r.status === "ERROR" || r.status === "TRY_AGAIN_LATER")
    throw Error(
      "Stellar declined submission. Check account balance and trustline.",
    );
  for (let i = 0; i < 45; i++) {
    await new Promise((a) => setTimeout(a, 1500));
    let result = await server.getTransaction(r.hash);
    if (result.status === "SUCCESS") return r.hash;
    if (result.status === "FAILED") throw Error("Transaction failed " + r.hash);
  }
  throw Error("Confirmation pending. Check Stellar before retrying " + r.hash);
}
export async function fund(w: Wallet) {
  try {
    await server.getAccount(w.address);
  } catch {
    await server.requestAirdrop(w.address);
  }
  return submit(
    w,
    [
      Operation.changeTrust({ asset }),
      Operation.pathPaymentStrictReceive({
        sendAsset: Asset.native(),
        sendMax: "2400",
        destination: w.address,
        destAsset: asset,
        destAmount: "1200",
        path: [],
      }),
    ],
    true,
  );
}
export const invoke = (
  w: Wallet,
  method: string,
  args: Val[],
  contract = deployment.contract,
) => submit(w, [new Contract(contract).call(method, ...args)]);
export async function read(
  method: string,
  args: Val[],
  contract = deployment.contract,
) {
  const tx = new TransactionBuilder(
    await server.getAccount(deployment.source),
    { networkPassphrase: net, fee: "10000" },
  )
    .addOperation(new Contract(contract).call(method, ...args))
    .setTimeout(90)
    .build();
  const r = await server.simulateTransaction(tx);
  if (rpc.Api.isSimulationError(r)) throw Error(r.error);
  if (!r.result) throw Error("No RPC result");
  return native(r.result.retval);
}
export const balance = (a: string): Promise<bigint> =>
  read("balance", [addr(a)], deployment.token);

export function weights(s: string[]) {
  if (
    s.length !== 4 ||
    s.some((x) => !/^\d{1,3}$/.test(x)) ||
    s.reduce((t, x) => t + Number(x), 0) !== 100
  )
    throw Error("Whole percentages must total 100");
  return v(s.map(u));
}
export class Float {
  org(id: string) {
    return read("org", [addr(id)]);
  }
  create(w: Wallet, name: string, rules: string[]) {
    return invoke(w, "create", [addr(w.address), v(name), weights(rules)]);
  }
  deposit(w: Wallet, id: string, amount: string, num = 0) {
    return invoke(w, "deposit", [
      addr(id),
      addr(w.address),
      money(units(amount)),
      u(num),
    ]);
  }
  pay(
    w: Wallet,
    id: string,
    src: number,
    to: string,
    amount: string,
    nonce: number,
  ) {
    return invoke(w, "pay", [
      addr(id),
      addr(w.address),
      u(src),
      addr(to),
      money(units(amount)),
      u(nonce),
    ]);
  }
}
