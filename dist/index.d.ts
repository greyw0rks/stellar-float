import { Asset, Keypair, Networks, Operation, hash, nativeToScVal as v, rpc, type Transaction } from "@stellar/stellar-sdk";
export { Keypair, v, hash };
export declare const deployment: {
    issuer: string;
    token: string;
    contract: string;
    source: string;
};
export declare const server: rpc.Server;
export declare const net = Networks.TESTNET, asset: Asset;
export declare const addr: (x: string) => import("@stellar/stellar-sdk/xdr").ScVal, u: (x: number | string) => import("@stellar/stellar-sdk/xdr").ScVal, long: (x: string | number) => import("@stellar/stellar-sdk/xdr").ScVal, money: (x: bigint) => import("@stellar/stellar-sdk/xdr").ScVal;
export declare function units(s: string): bigint;
export declare function fmt(n: bigint): string;
type Val = ReturnType<typeof v>;
export type Wallet = {
    address: string;
    sign: (tx: Transaction) => Promise<Transaction>;
};
export declare function local(key: Keypair): Wallet;
export declare function submit(w: Wallet, ops: ReturnType<typeof Operation.changeTrust>[], classic?: boolean): Promise<string>;
export declare function fund(w: Wallet): Promise<string>;
export declare const invoke: (w: Wallet, method: string, args: Val[], contract?: string) => Promise<string>;
export declare function read(method: string, args: Val[], contract?: string): Promise<any>;
export declare const balance: (a: string) => Promise<bigint>;
export declare function weights(s: string[]): import("@stellar/stellar-sdk/xdr").ScVal;
export declare class Float {
    org(id: string): Promise<any>;
    create(w: Wallet, name: string, rules: string[]): Promise<string>;
    deposit(w: Wallet, id: string, amount: string, num?: number): Promise<string>;
    pay(w: Wallet, id: string, src: number, to: string, amount: string, nonce: number): Promise<string>;
}
