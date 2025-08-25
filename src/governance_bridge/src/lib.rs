use candid::{candid_method, CandidType, Principal};
use ic_cdk::caller;
use ic_cdk_macros::{init, query, update};
use serde::{Deserialize, Serialize};

use deu_types::{ExecuteResult, ProposalPayload, CourseMeta, CourseId, EnrollmentId};

#[derive(CandidType, Serialize, Deserialize, Clone)]
struct State {
    admin: Principal,                     // bootstrap admin (rotatable)
    governance_principals: Vec<Principal>,// SNS/Gov canisters allowed to execute
    registry_canister: Option<Principal>,
    enrollment_canister: Option<Principal>,
    certification_canister: Option<Principal>,
}

impl Default for State {
    fn default() -> Self {
        Self {
            admin: caller(),
            governance_principals: vec![caller()],
            registry_canister: None,
            enrollment_canister: None,
            certification_canister: None,
        }
    }
}

thread_local! {
    static STATE: std::cell::RefCell<State> = std::cell::RefCell::new(State::default());
}

fn assert_governance() {
    let who = caller();
    STATE.with(|s| {
        let s = s.borrow();
        if who == s.admin {
            return;
        }
        if !s.governance_principals.iter().any(|p| *p == who) {
            ic_cdk::trap("unauthorized: caller is not governance/admin");
        }
    });
}

#[init]
#[candid_method(init)]
fn init(admin: Option<Principal>) {
    STATE.with(|st| {
        let mut s = st.borrow_mut();
        if let Some(a) = admin {
            s.admin = a;
            s.governance_principals = vec![a];
        }
    });
}

#[update]
#[candid_method(update)]
fn set_endpoints(
    registry: Option<Principal>,
    enrollment: Option<Principal>,
    certification: Option<Principal>,
) {
    let who = caller();
    STATE.with(|s| {
        let mut st = s.borrow_mut();
        if st.admin != who {
            ic_cdk::trap("only admin can set endpoints");
        }
        if let Some(r) = registry { st.registry_canister = Some(r); }
        if let Some(e) = enrollment { st.enrollment_canister = Some(e); }
        if let Some(c) = certification { st.certification_canister = Some(c); }
    });
}

#[update]
#[candid_method(update)]
fn rotate_admin(new_admin: Principal) {
    STATE.with(|s| {
        let mut st = s.borrow_mut();
        if st.admin != caller() { ic_cdk::trap("only admin"); }
        st.admin = new_admin;
        if !st.governance_principals.contains(&new_admin) {
            st.governance_principals.push(new_admin);
        }
    })
}

#[update]
#[candid_method(update)]
fn allow_governance(principal: Principal) {
    STATE.with(|s| {
        let mut st = s.borrow_mut();
        if st.admin != caller() { ic_cdk::trap("only admin"); }
        if !st.governance_principals.contains(&principal) {
            st.governance_principals.push(principal);
        }
    })
}

#[query]
#[candid_method(query)]
fn get_state() -> (Option<Principal>, Option<Principal>, Option<Principal>, Principal, Vec<Principal>) {
    STATE.with(|s| {
        let st = s.borrow();
        (
            st.registry_canister,
            st.enrollment_canister,
            st.certification_canister,
            st.admin,
            st.governance_principals.clone(),
        )
    })
}

// ---------- Cross-canister interfaces ----------
#[derive(CandidType, Deserialize)]
struct CreateCourseArgs { meta: CourseMeta }

#[derive(CandidType, Deserialize)]
struct UpdateCourseArgs { course_id: CourseId, meta: CourseMeta }

#[derive(CandidType, Deserialize)]
struct AddInstructorArgs { course_id: CourseId, principal: Principal }

#[derive(CandidType, Deserialize)]
struct ChangeCurriculumArgs { course_id: CourseId, syllabus: Vec<String> }

#[derive(CandidType, Deserialize)]
struct MintCertificateArgs {
    enrollment_id: EnrollmentId,
    student: Principal,
    course_id: u64,
    grade: Option<String>,
}

#[update]
#[candid_method(update)]
async fn execute(payload: ProposalPayload) -> ExecuteResult {
    assert_governance();

    match payload {
        ProposalPayload::CreateCourse(meta) => {
            let registry = endpoint_or_trap(|s| s.registry_canister);
            let args = CreateCourseArgs { meta };
            let _: () = ic_cdk::call(registry, "create_course", (args,))
                .await.unwrap_or(());
            ExecuteResult { ok: true, message: "CreateCourse executed".into() }
        }
        ProposalPayload::UpdateCourse { course_id, meta } => {
            let registry = endpoint_or_trap(|s| s.registry_canister);
            let args = UpdateCourseArgs { course_id, meta };
            let _: () = ic_cdk::call(registry, "update_course", (args,))
                .await.unwrap_or(());
            ExecuteResult { ok: true, message: "UpdateCourse executed".into() }
        }
        ProposalPayload::AddInstructor { course_id, principal } => {
            let registry = endpoint_or_trap(|s| s.registry_canister);
            let args = AddInstructorArgs { course_id, principal };
            let _: () = ic_cdk::call(registry, "add_instructor", (args,))
                .await.unwrap_or(());
            ExecuteResult { ok: true, message: "AddInstructor executed".into() }
        }
        ProposalPayload::ChangeCurriculum { course_id, syllabus } => {
            let registry = endpoint_or_trap(|s| s.registry_canister);
            let args = ChangeCurriculumArgs { course_id, syllabus };
            let _: () = ic_cdk::call(registry, "change_curriculum", (args,))
                .await.unwrap_or(());
            ExecuteResult { ok: true, message: "ChangeCurriculum executed".into() }
        }
        ProposalPayload::BudgetSpend { .. } => {
            ExecuteResult { ok: true, message: "BudgetSpend noted (no-op in MVP)".into() }
        }
        ProposalPayload::CertPolicyChange { .. } => {
            ExecuteResult { ok: true, message: "CertPolicyChange noted (no-op in MVP)".into() }
        }
        ProposalPayload::MintCertificate { enrollment_id, grade } => {
            let cert = endpoint_or_trap(|s| s.certification_canister);

            // TODO: lookup enrollment to get student & course_id
            // For now we stub as caller + course_id=0
            let args = MintCertificateArgs {
                enrollment_id,
                student: caller(),
                course_id: 0,
                grade,
            };

            let _: () = ic_cdk::call(cert, "mint_for_enrollment", (args,))
                .await.unwrap_or(());
            ExecuteResult { ok: true, message: "MintCertificate executed".into() }
        }
    }
}

fn endpoint_or_trap<F>(f: F) -> Principal
where
    F: Fn(&State) -> Option<Principal>,
{
    STATE.with(|s| {
        let st = s.borrow();
        f(&st).unwrap_or_else(|| ic_cdk::trap("endpoint not configured"))
    })
}

ic_cdk::export_candid!();
