#![no_std]
use soroban_sdk::{contract, contractimpl, contracttype, token, vec, Address, Env, String, Vec};
#[contracttype]
#[derive(Clone)]
pub struct Org {
    pub name: String,
    pub weights: Vec<u32>,
    pub funds: Vec<i128>,
    pub delegate: Address,
    pub pocket: u32,
    pub allowance: i128,
    pub incoming: i128,
    pub outgoing: i128,
    pub nonce: u32,
    pub bills: u32,
}
#[contracttype]
#[derive(Clone)]
pub struct Invoice {
    pub amount: i128,
    pub reference: String,
    pub paid: bool,
}
#[contract]
pub struct Float;
fn check(w: &Vec<u32>) {
    assert!(
        w.len() == 4 && w.iter().sum::<u32>() == 100,
        "total must be 100"
    )
}
fn save(e: &Env, id: &Address, o: &Org) {
    e.storage().persistent().set(id, o)
}
fn asset(e: &Env) -> token::Client<'_> {
    token::Client::new(e, &e.storage().instance().get(&0u32).unwrap())
}
fn debit(o: &mut Org, i: u32, a: i128) {
    let b = o.funds.get(i).unwrap();
    assert!(a > 0 && a <= b, "insufficient funds");
    o.funds.set(i, b - a)
}
#[contractimpl]
impl Float {
    pub fn __constructor(e: Env, token: Address) {
        e.storage().instance().set(&0u32, &token)
    }
    pub fn org(e: Env, id: Address) -> Option<Org> {
        e.storage().persistent().get(&id)
    }
    pub fn create(e: Env, id: Address, name: String, weights: Vec<u32>) {
        id.require_auth();
        check(&weights);
        assert!(name.len() > 0 && name.len() <= 80 && Self::org(e.clone(), id.clone()).is_none());
        save(
            &e,
            &id,
            &Org {
                name,
                weights,
                funds: vec![&e, 0, 0, 0, 0],
                delegate: id.clone(),
                pocket: 0,
                allowance: 0,
                incoming: 0,
                outgoing: 0,
                nonce: 0,
                bills: 0,
            },
        )
    }
    pub fn rules(e: Env, id: Address, weights: Vec<u32>) {
        id.require_auth();
        check(&weights);
        let mut o = Self::org(e.clone(), id.clone()).unwrap();
        o.weights = weights;
        save(&e, &id, &o)
    }
    pub fn grant(e: Env, id: Address, delegate: Address, pocket: u32, limit: i128) {
        id.require_auth();
        assert!(limit >= 0 && pocket < 4);
        let mut o = Self::org(e.clone(), id.clone()).unwrap();
        o.delegate = delegate;
        o.pocket = pocket;
        o.allowance = limit;
        save(&e, &id, &o)
    }
    pub fn invoice(e: Env, id: Address, num: u32) -> Option<Invoice> {
        e.storage().persistent().get(&(id, num))
    }
    pub fn issue(e: Env, id: Address, reference: String, amount: i128) {
        id.require_auth();
        assert!(amount > 0 && reference.len() <= 80);
        let mut o = Self::org(e.clone(), id.clone()).unwrap();
        o.bills += 1;
        e.storage().persistent().set(
            &(id.clone(), o.bills),
            &Invoice {
                amount,
                reference,
                paid: false,
            },
        );
        save(&e, &id, &o)
    }
    pub fn deposit(e: Env, id: Address, from: Address, amount: i128, num: u32) {
        from.require_auth();
        assert!(amount > 0);
        let mut o = Self::org(e.clone(), id.clone()).unwrap();
        if num > 0 {
            let mut b = Self::invoice(e.clone(), id.clone(), num).unwrap();
            assert!(!b.paid && amount == b.amount, "invalid invoice");
            b.paid = true;
            e.storage().persistent().set(&(id.clone(), num), &b)
        }
        asset(&e).transfer(&from, &e.current_contract_address(), &amount);
        let mut left = amount;
        let mut last = 0;
        for i in 0..4 {
            let w = o.weights.get(i).unwrap() as i128;
            if w > 0 {
                last = i
            }
            let a = amount * w / 100;
            left -= a;
            o.funds.set(i, o.funds.get(i).unwrap() + a)
        }
        o.funds.set(last, o.funds.get(last).unwrap() + left);
        o.incoming += amount;
        save(&e, &id, &o)
    }
    pub fn shift(e: Env, id: Address, src: u32, dst: u32, amount: i128) {
        id.require_auth();
        assert!(src != dst);
        let mut o = Self::org(e.clone(), id.clone()).unwrap();
        debit(&mut o, src, amount);
        o.funds.set(dst, o.funds.get(dst).unwrap() + amount);
        save(&e, &id, &o)
    }
    pub fn pay(
        e: Env,
        id: Address,
        actor: Address,
        src: u32,
        to: Address,
        amount: i128,
        nonce: u32,
    ) {
        actor.require_auth();
        let mut o = Self::org(e.clone(), id.clone()).unwrap();
        assert!(nonce == o.nonce, "stale request");
        o.nonce += 1;
        if actor != id {
            assert!(
                actor == o.delegate && src == o.pocket && amount <= o.allowance,
                "restricted"
            );
            o.allowance -= amount
        }
        assert!(to != e.current_contract_address());
        debit(&mut o, src, amount);
        o.outgoing += amount;
        save(&e, &id, &o);
        asset(&e).transfer(&e.current_contract_address(), &to, &amount)
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use soroban_sdk::testutils::Address as _;
    #[test]
    fn split_and_restrict() {
        let e = Env::default();
        e.mock_all_auths();
        let who = Address::generate(&e);
        let delegate = Address::generate(&e);
        let t = e.register_stellar_asset_contract_v2(who.clone()).address();
        token::StellarAssetClient::new(&e, &t).mint(&who, &1001);
        let id = e.register(Float, (t,));
        let c = FloatClient::new(&e, &id);
        c.create(
            &who,
            &String::from_str(&e, "Acme"),
            &vec![&e, 40, 30, 20, 10],
        );
        c.deposit(&who, &who, &1001, &0);
        assert_eq!(c.org(&who).unwrap().funds, vec![&e, 400i128, 300, 200, 101]);
        c.grant(&who, &delegate, &0, &20);
        assert!(c.try_pay(&who, &delegate, &0, &who, &21, &0).is_err());
        c.pay(&who, &delegate, &0, &who, &20, &0);
        assert!(c.try_pay(&who, &delegate, &0, &who, &1, &1).is_err())
    }
}
