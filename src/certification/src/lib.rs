use candid::{candid_method, CandidType, Principal};
use ic_cdk::api::time;
use ic_cdk::caller;
use ic_cdk_macros::{init, query, update};
use serde::{Deserialize, Serialize};

use deu_types::{Certificate, CertificateId, CertificateMeta, EnrollmentId, Page};

#[derive(CandidType, Serialize, Deserialize, Clone)]
struct State {
    admin: Principal,
    enrollment_canister: Option<Principal>,
    governance_bridge: Option<Principal>,
    seq_cert: CertificateId,
    certs: std::collections::BTreeMap<CertificateId, Certificate>,
    by_owner: std::collections::BTreeMap<Principal, Vec<CertificateId>>,
}

impl Default for State {
    fn default() -> Self {
        Self {
            admin: caller(),
            enrollment_canister: None,
            governance_bridge: None,
            seq_cert: 0,
            certs: Default::default(),
            by_owner: Default::default(),
        }
    }
}

thread_local! {
    static STATE: std::cell::RefCell<State> = std::cell::RefCell::new(State::default());
}

fn assert_admin() {
    STATE.with(|s| if s.borrow().admin != caller() { ic_cdk::trap("only admin") });
}

fn assert_bridge_or_admin() {
    let c = caller();
    STATE.with(|s| {
        let st = s.borrow();
        if st.admin == c { return; }
        if st.governance_bridge != Some(c) { ic_cdk::trap("unauthorized"); }
    });
}

#[init]
#[candid_method(init)]
fn init(admin: Option<Principal>, enrollment: Option<Principal>, bridge: Option<Principal>) {
    STATE.with(|st| {
        let mut s = st.borrow_mut();
        if let Some(a) = admin { s.admin = a; }
        s.enrollment_canister = enrollment;
        s.governance_bridge = bridge;
    });
}

// NOTE: For development we use in-memory thread-local storage.
// This means state will reset across canister upgrades.
// For production, migrate to ic_stable_structures or proper stable memory serialization.

#[update]
#[candid_method(update)]
fn set_endpoints(enrollment: Option<Principal>, bridge: Option<Principal>) {
    assert_admin();
    STATE.with(|s| {
        let mut st = s.borrow_mut();
        if let Some(e) = enrollment { st.enrollment_canister = Some(e); }
        if let Some(b) = bridge { st.governance_bridge = Some(b); }
    });
}

#[derive(CandidType, Deserialize)]
struct MintForEnrollmentArgs {
    enrollment_id: EnrollmentId,
    student: Principal,
    course_id: u64,
    grade: Option<String>,
}

#[update]
#[candid_method(update)]
fn mint_for_enrollment(args: MintForEnrollmentArgs) -> CertificateId {
    assert_bridge_or_admin();
    let now = time();
    let issuer = caller();

    STATE.with(|s| {
        let mut st = s.borrow_mut();
        st.seq_cert += 1;
        let id = st.seq_cert;
        let cert = Certificate {
            id,
            owner: args.student,
            meta: CertificateMeta {
                course_id: args.course_id,
                student: args.student,
                issued_at_ns: now,
                grade: args.grade,
                issuer,
            },
            revoked: false,
        };
        st.certs.insert(id, cert);
        st.by_owner.entry(args.student).or_default().push(id);
        id
    })
}

#[update]
#[candid_method(update)]
fn transfer_to(cert_id: CertificateId, new_owner: Principal) {
    let who = caller();
    STATE.with(|s| {
        let mut st = s.borrow_mut();
        let Some(c) = st.certs.get_mut(&cert_id) else { ic_cdk::trap("not found"); };
        if c.owner != who { ic_cdk::trap("not owner"); }
        c.owner = new_owner;
        // indexes
        if let Some(vec) = st.by_owner.get_mut(&who) {
            vec.retain(|id| id != &cert_id);
        }
        st.by_owner.entry(new_owner).or_default().push(cert_id);
    })
}

#[update]
#[candid_method(update)]
fn revoke(cert_id: CertificateId) {
    assert_bridge_or_admin();
    STATE.with(|s| {
        let mut st = s.borrow_mut();
        let Some(c) = st.certs.get_mut(&cert_id) else { ic_cdk::trap("not found"); };
        c.revoked = true;
    })
}

#[query]
#[candid_method(query)]
fn get_certificate(id: CertificateId) -> Option<Certificate> {
    STATE.with(|s| s.borrow().certs.get(&id).cloned())
}

#[query]
#[candid_method(query)]
fn list_my_certificates(offset: Option<u64>, limit: Option<u64>) -> Page<Certificate> {
    let me = caller();
    let off = offset.unwrap_or(0);
    let lim = limit.unwrap_or(20).min(100);
    STATE.with(|s| {
        let st = s.borrow();
        let ids = st.by_owner.get(&me).cloned().unwrap_or_default();
        let total = ids.len() as u64;
        let end = (off + lim).min(total);
        let slice = if off < end { &ids[off as usize..end as usize] } else { &[] };
        let mut items: Vec<_> = slice.iter().filter_map(|id| st.certs.get(id).cloned()).collect();
        items.sort_by_key(|c| c.id);
        let next_offset = if end < total { Some(end) } else { None };
        Page { items, next_offset, total }
    })
}

#[query]
#[candid_method(query)]
fn verify_certificate(id: CertificateId) -> Option<(Principal, Principal, bool, u64, Option<String>)> {
    STATE.with(|s| {
        s.borrow().certs.get(&id).map(|c| {
            (c.owner, c.meta.student, c.revoked, c.meta.issued_at_ns, c.meta.grade.clone())
        })
    })
}

ic_cdk::export_candid!();
