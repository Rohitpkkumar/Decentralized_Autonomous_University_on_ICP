use candid::{candid_method, CandidType, Principal};
use ic_cdk::api::time;
use ic_cdk::caller;
use ic_cdk_macros::{init, query, update};
use serde::{Deserialize, Serialize};

use deu_types::{CourseId, Enrollment, EnrollmentId, Progress, Page};

#[derive(CandidType, Serialize, Deserialize, Clone)]
struct State {
    admin: Principal,
    registry_canister: Option<Principal>,
    governance_bridge: Option<Principal>,
    seq_enroll: EnrollmentId,
    // Maps
    enrollments: std::collections::BTreeMap<EnrollmentId, Enrollment>,
    // index by student
    by_student: std::collections::BTreeMap<Principal, Vec<EnrollmentId>>,
    // index by course
    by_course: std::collections::BTreeMap<CourseId, Vec<EnrollmentId>>,
}

impl Default for State {
    fn default() -> Self {
        Self {
            admin: caller(),
            registry_canister: None,
            governance_bridge: None,
            seq_enroll: 0,
            enrollments: Default::default(),
            by_student: Default::default(),
            by_course: Default::default(),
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
        if st.governance_bridge != Some(c) {
            ic_cdk::trap("unauthorized");
        }
    });
}

#[init]
#[candid_method(init)]
fn init(admin: Option<Principal>, registry: Option<Principal>, bridge: Option<Principal>) {
    STATE.with(|st| {
        let mut s = st.borrow_mut();
        if let Some(a) = admin { s.admin = a; }
        s.registry_canister = registry;
        s.governance_bridge = bridge;
    });
}

#[update]
#[candid_method(update)]
fn set_endpoints(registry: Option<Principal>, bridge: Option<Principal>) {
    assert_admin();
    STATE.with(|s| {
        let mut st = s.borrow_mut();
        if let Some(r) = registry { st.registry_canister = Some(r); }
        if let Some(b) = bridge { st.governance_bridge = Some(b); }
    });
}

#[update]
#[candid_method(update)]
fn enroll(course_id: CourseId) -> EnrollmentId {
    let student = caller();
    STATE.with(|s| {
        let mut st = s.borrow_mut();
        st.seq_enroll += 1;
        let id = st.seq_enroll;
        let enr = Enrollment {
            id,
            course_id,
            student,
            enrolled_at_ns: time(),
            progress: Progress::default(),
            completed: false,
            final_grade: None,
        };
        st.enrollments.insert(id, enr);
        st.by_student.entry(student).or_default().push(id);
        st.by_course.entry(course_id).or_default().push(id);
        id
    })
}

#[update]
#[candid_method(update)]
fn record_progress(id: EnrollmentId, completed_units: Vec<u32>, percent: u8) {
    let who = caller();
    STATE.with(|s| {
        let mut st = s.borrow_mut();
        let Some(enr) = st.enrollments.get_mut(&id) else { ic_cdk::trap("not found") };
        if enr.student != who {
            ic_cdk::trap("only owner can update their progress");
        }
        let mut new = enr.progress.clone();
        new.completed_units = completed_units;
        new.percent = percent.min(100);
        enr.progress = new;
        if enr.progress.percent == 100 { enr.completed = true; }
    })
}

#[update]
#[candid_method(update)]
fn set_final_grade(id: EnrollmentId, grade: String) {
    assert_bridge_or_admin();
    STATE.with(|s| {
        let mut st = s.borrow_mut();
        let Some(enr) = st.enrollments.get_mut(&id) else { ic_cdk::trap("not found") };
        enr.final_grade = Some(grade);
        if enr.progress.percent == 100 { enr.completed = true; }
    })
}

#[query]
#[candid_method(query)]
fn get_enrollment(id: EnrollmentId) -> Option<Enrollment> {
    STATE.with(|s| s.borrow().enrollments.get(&id).cloned())
}

#[query]
#[candid_method(query)]
fn list_my_enrollments(offset: Option<u64>, limit: Option<u64>) -> Page<Enrollment> {
    let me = caller();
    let off = offset.unwrap_or(0);
    let lim = limit.unwrap_or(20).min(100);
    STATE.with(|s| {
        let st = s.borrow();
        let ids = st.by_student.get(&me).cloned().unwrap_or_default();
        let total = ids.len() as u64;
        let end = (off + lim).min(total);
        let slice = if off < end { &ids[off as usize..end as usize] } else { &[] };
        let mut items: Vec<_> = slice.iter().filter_map(|id| st.enrollments.get(id).cloned()).collect();
        items.sort_by_key(|e| e.id);
        let next_offset = if end < total { Some(end) } else { None };
        Page { items, next_offset, total }
    })
}

ic_cdk::export_candid!();
