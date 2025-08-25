use candid::{candid_method, CandidType, Principal};
use ic_cdk::api::time;
use ic_cdk::caller;
use ic_cdk_macros::{init, query, update};
use serde::{Deserialize, Serialize};

use deu_types::{Course, CourseId, CourseMeta, Page};

#[derive(CandidType, Serialize, Deserialize, Clone)]
struct State {
    admin: Principal,
    governance_bridge: Option<Principal>,
    seq_course: CourseId,
    courses: std::collections::BTreeMap<CourseId, Course>,
}

impl Default for State {
    fn default() -> Self {
        Self {
            admin: caller(),
            governance_bridge: None,
            seq_course: 0,
            courses: Default::default(),
        }
    }
}

thread_local! {
    static STATE: std::cell::RefCell<State> = std::cell::RefCell::new(State::default());
}

fn assert_bridge_or_admin() {
    let caller = caller();
    STATE.with(|s| {
        let st = s.borrow();
        if st.admin == caller { return; }
        if st.governance_bridge != Some(caller) {
            ic_cdk::trap("unauthorized");
        }
    });
}

#[init]
#[candid_method(init)]
fn init(admin: Option<Principal>, governance_bridge: Option<Principal>) {
    STATE.with(|st| {
        let mut s = st.borrow_mut();
        if let Some(a) = admin { s.admin = a; }
        s.governance_bridge = governance_bridge;
    });
}

#[update]
#[candid_method(update)]
fn set_governance_bridge(p: Principal) {
    STATE.with(|s| {
        let mut st = s.borrow_mut();
        if caller() != st.admin { ic_cdk::trap("only admin"); }
        st.governance_bridge = Some(p);
    })
}

#[update]
#[candid_method(update)]
fn create_course(args: CreateCourseArgs) -> CourseId {
    assert_bridge_or_admin();
    STATE.with(|s| {
        let mut st = s.borrow_mut();
        st.seq_course += 1;
        let now = time();
        let id = st.seq_course;
        let course = Course {
            id,
            meta: args.meta,
            created_by: caller(),
            created_at_ns: now,
            updated_at_ns: now,
            version: 1,
        };
        st.courses.insert(id, course);
        id
    })
}

#[update]
#[candid_method(update)]
fn update_course(args: UpdateCourseArgs) {
    assert_bridge_or_admin();
    STATE.with(|s| {
        let mut st = s.borrow_mut();
        if let Some(c) = st.courses.get_mut(&args.course_id) {
            c.meta = args.meta;
            c.updated_at_ns = time();
            c.version += 1;
        } else {
            ic_cdk::trap("course not found");
        }
    })
}

#[update]
#[candid_method(update)]
fn add_instructor(args: AddInstructorArgs) {
    assert_bridge_or_admin();
    STATE.with(|s| {
        let mut st = s.borrow_mut();
        let Some(c) = st.courses.get_mut(&args.course_id) else { ic_cdk::trap("not found") };
        if !c.meta.instructor_principals.contains(&args.principal) {
            c.meta.instructor_principals.push(args.principal);
            c.updated_at_ns = time();
            c.version += 1;
        }
    })
}

#[update]
#[candid_method(update)]
fn change_curriculum(args: ChangeCurriculumArgs) {
    assert_bridge_or_admin();
    STATE.with(|s| {
        let mut st = s.borrow_mut();
        let Some(c) = st.courses.get_mut(&args.course_id) else { ic_cdk::trap("not found") };
        c.meta.syllabus = args.syllabus;
        c.updated_at_ns = time();
        c.version += 1;
    })
}

#[query]
#[candid_method(query)]
fn get_course(id: CourseId) -> Option<Course> {
    STATE.with(|s| s.borrow().courses.get(&id).cloned())
}

#[query]
#[candid_method(query)]
fn list_courses(offset: Option<u64>, limit: Option<u64>, only_active: Option<bool>) -> Page<Course> {
    let off = offset.unwrap_or(0);
    let lim = limit.unwrap_or(20).min(100);
    STATE.with(|s| {
        let st = s.borrow();
        let mut all: Vec<_> = st.courses.values()
            .filter(|c| only_active.unwrap_or(false) == false || c.meta.active)
            .cloned()
            .collect();
        all.sort_by_key(|c| c.id);
        let total = all.len() as u64;
        let end = (off + lim).min(total);
        let items = if off < end { all[off as usize..end as usize].to_vec() } else { vec![] };
        let next_offset = if end < total { Some(end) } else { None };
        Page { items, next_offset, total }
    })
}

#[derive(CandidType, Deserialize)]
struct CreateCourseArgs { meta: CourseMeta }
#[derive(CandidType, Deserialize)]
struct UpdateCourseArgs { course_id: CourseId, meta: CourseMeta }
#[derive(CandidType, Deserialize)]
struct AddInstructorArgs { course_id: CourseId, principal: Principal }
#[derive(CandidType, Deserialize)]
struct ChangeCurriculumArgs { course_id: CourseId, syllabus: Vec<String> }

ic_cdk::export_candid!();
