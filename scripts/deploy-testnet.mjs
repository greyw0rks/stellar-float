import {
  Keypair,
  Asset,
  Operation as O,
  rpc,
  Networks,
  TransactionBuilder as TB,
  scValToNative as native,
  Address,
  nativeToScVal as v,
} from "@stellar/stellar-sdk";
import fs from "node:fs";
const server = new rpc.Server("https://soroban-testnet.stellar.org"),
  net = Networks.TESTNET;
const k = Keypair.random(),
  a = k.publicKey();
const issuer = "GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5",
  asset = new Asset("USDC", issuer),
  token = asset.contractId(net);
console.log(a, token);
try {
  await server.getAccount(a);
} catch {
  await server.requestAirdrop(a);
}
async function tx(op, classic = false) {
  let t = new TB(await server.getAccount(a), {
    fee: "10000",
    networkPassphrase: net,
  })
    .addOperation(op)
    .setTimeout(100)
    .build();
  if (!classic) t = await server.prepareTransaction(t);
  t.sign(k);
  const r = await server.sendTransaction(t);
  console.log(r.status, r.hash);
  if (r.status === "ERROR") throw Error(r.errorResult.toXDR("base64"));
  for (let i = 0; i < 50; i++) {
    await new Promise((r) => setTimeout(r, 1400));
    let x = await server.getTransaction(r.hash);
    if (x.status === "SUCCESS")
      return x.returnValue ? native(x.returnValue) : null;
    if (x.status === "FAILED") throw Error("failed " + r.hash);
  }
  throw Error("timeout");
}

import { execFileSync } from "node:child_process";
const upload = async (folder, name) => {
  execFileSync("stellar", ["contract", "build"], {
    cwd: folder,
    stdio: "inherit",
  });
  return tx(
    O.uploadContractWasm({
      wasm: fs.readFileSync(
        folder + "/target/wasm32v1-none/release/" + name + ".wasm",
      ),
    }),
  );
};
const wasmHash = await upload("contracts", "float"),
  args = [new Address(token).toScVal()];
const contract = await tx(
  O.createCustomContract({
    address: new Address(a),
    wasmHash,
    constructorArgs: args,
  }),
);
const config = JSON.stringify({ issuer, token, contract, source: a }, null, 2);
const file = "packages/sdk/index.ts";
let src = fs.readFileSync(file, "utf8");
if (!/export const deployment\s*=\s*\{[^}]+\}/.test(src))
  throw Error("Missing SDK config");
fs.writeFileSync(
  file,
  src.replace(
    /export const deployment\s*=\s*\{[^}]+\}/,
    "export const deployment = " + config,
  ),
);
fs.writeFileSync("deployment.json", config);
execFileSync("npm", ["run", "sdk"], { stdio: "inherit" });
console.log(config);
