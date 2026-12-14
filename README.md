# Float

[Live app](https://stellar-float-greyw0rks.vercel.app/app) · [Developer guide](https://stellar-float-greyw0rks.vercel.app/docs) · [Soroban contract](https://stellar.expert/explorer/testnet/contract/CDSLZH6Z2FWJKMTZSD6DC4RUISJIJGLI7YYUVPNXNB5INTC2KGJR6ZKJ)

## Run the demo

Open the app in a single tab. Select **Fund wallet** before using each new wallet. Allow time for ledger confirmation. The two disposable test identities persist across navigation in this tab only. Closing the tab can lose access permanently. For an existing account choose Freighter on testnet and reconnect after page navigation.

Float splits every incoming business payment at settlement. The owner wallet identifies one organization.

1. Create an organization with 40/30/20/10 weights. Deposit 1,000 test USDC. Verify Operations 400, Payroll 300, Tax 200 and Reserves 100. Move 20 from Operations to Payroll.
2. Issue an invoice in Invoices. Share the QR or use wallet B, fund it and settle. Only the exact amount is accepted and the paid flag prevents a second settlement. Use the latest eight invoices or an individual link.
3. In Rules & access set B's cumulative allowance to 20 for Operations. Switch to B and try a 50 payment to A, then approve 20. A zero grant revokes access. Owners can also sign payments directly.
4. Cash flow shows total deposited and paid. Internal transfers do not count as revenue. The planned business model is a subscription.

## Accounting

Funding must use deposit, including invoice settlement. Do not transfer tokens directly to the contract. Soroban stores balances by organization, backed by a pooled token balance. Allocations are whole percentages totaling 100. Integer rounding remainder goes to the last nonzero account. Signed owner grants apply to one delegate and one pocket and diminish on each spend. Outgoing transfers bind the current nonce.

The SDK exposes create(wallet,name,weights), org(owner), deposit(wallet,owner,amount,invoiceNumber=0) and pay(wallet,owner,pocket,payee,amount,nonce). Use invoke for rules, grant, shift and issue. See tests/live.mjs for the exact arguments and token conversion. No fiat rails, interest products or CCTP route are enabled.

## Local development

Use Node 22.23 or newer. From a fresh checkout run:

```sh
npm ci && npm run dev
```

Open http://localhost:3000. No credentials, database or server-held signing keys are required. The Next.js interface reads directly from Stellar RPC. Soroban is authoritative. Recent activity shows transactions initiated in this tab only. The SDK uses @stellar/stellar-sdk 17.4.0. Install it separately with:

```sh
npm install github:greyw0rks/stellar-float#v0.1.0
```

```ts
import { Float } from "@greyw0rks/float-stellar"
const client = new Float()
// await client.org(ownerAddress)
```

Pass a wallet with an address and an async sign(transaction) method returning a signed Stellar transaction. Pass user amounts as decimal strings. On-chain amounts use bigint with seven decimal places. Transactions simulate before wallet signing, then poll for confirmation. If confirmation times out, inspect the hash before retrying. Failed simulations do not create transactions.

## Tests and deployments

- npm run sdk rebuilds the shipped ESM and TypeScript definitions.
- npm run build creates the production web build.
- cargo test --lib --manifest-path contracts/Cargo.toml runs Rust tests.
- npm test uses fresh wallets to exercise the live testnet and prints hashes.
- npx playwright install chromium followed by npm run e2e exercises the hosted demo. Set BASE_URL to test another deployment.
- To create a fresh independent testnet deployment, install Stellar CLI 30.0.1, Rust with wasm32v1-none and run npm run deploy from this repository. This rewrites deployment.json and SDK constants. Rebuild and redeploy the web client afterwards. Recreate sample records and links after a reset.

## Testnet receipts

- [Fund A](https://stellar.expert/explorer/testnet/tx/ed8984b5bc8a772e18c638af836b70bf28af47a844c413969d84ab7dd0c4b13d)
- [Fund B](https://stellar.expert/explorer/testnet/tx/ea4dc67a92161750eece6f110cb44707d5d4f3bf309826a3df94d01b0d521f72)
- [Create](https://stellar.expert/explorer/testnet/tx/0832c450c4dfc5bac3c941f453dd6b534626f19b1aab4c7f18eab94398cd8468)
- [Deposit](https://stellar.expert/explorer/testnet/tx/25be7b77017314f61c0fd9b8691c240ac6a0525ab82d8337049ddf2b66e0826a)
- [Move](https://stellar.expert/explorer/testnet/tx/f4674aee2b3ba17d8fcf3eaee0f2b8361f10acc6e6b3f920fa02262cc8f32eae)
- [Issue](https://stellar.expert/explorer/testnet/tx/1c71766ec63c82e5b4c94d4b3c139a950544cc6d2a15fb56560cc9f781205b83)
- [Settle](https://stellar.expert/explorer/testnet/tx/c48044ffa0493982f6e633ccd43a1515c8383ed97e1059c5a83e1ffd4a5c2d5b)
- [Limit](https://stellar.expert/explorer/testnet/tx/d7f8315d460e56a2dae502c6f7dbeb58dcb186d0da82b2fede06c2248ac04774)
- [Pay](https://stellar.expert/explorer/testnet/tx/8a9e48d8f4d9722e94f06b372117442d39781a65cef4904950de216f29b6c465)

## Scope

Unaudited hackathon code. Never use real funds. [Circle testnet USDC](https://developers.circle.com/stablecoins/usdc-contract-addresses) uses issuer GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5. Funding creates an account via Friendbot when needed, sets a trustline and exchanges at most 2,400 test XLM for 1,200 test USDC via a strict receive path. Availability depends on DEX liquidity, RPC and Friendbot. If liquidity runs out, use a pre-funded testnet wallet. No session secret is sent to an application backend. Session storage is accessible to scripts on this origin and intended only for disposable demo accounts. Public records include wallet addresses. Testnet can reset and entries can expire. Long-term storage renewal, monitoring, reconciliation and production security review remain outstanding.
