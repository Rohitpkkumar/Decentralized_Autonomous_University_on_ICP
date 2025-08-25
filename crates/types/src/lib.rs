use candid::{CandidType, Principal};
use serde::{Deserialize, Serialize};

pub type CourseId = u64;
pub type EnrollmentId = u64;
pub type CertificateId = u64;

#[derive(Clone, Debug, CandidType, Serialize, Deserialize)]
pub struct CourseMeta {
    pub title: String,
    pub description: String,
    pub category: String,
    pub tags: Vec<String>,
    pub syllabus: Vec<String>,
    pub instructor_principals: Vec<Principal>,
    pub enrollment_fee_e8s: u64, // optional fee (0 = free)
    pub active: bool,
}

#[derive(Clone, Debug, CandidType, Serialize, Deserialize)]
pub struct Course {
    pub id: CourseId,
    pub meta: CourseMeta,
    pub created_by: Principal,
    pub created_at_ns: u64,
    pub updated_at_ns: u64,
    pub version: u64,
}

#[derive(Clone, Debug, CandidType, Serialize, Deserialize, PartialEq)]
pub enum Role {
    Student,
    Instructor,
    Admin,
}

#[derive(Clone, Debug, CandidType, Serialize, Deserialize)]
pub struct Enrollment {
    pub id: EnrollmentId,
    pub course_id: CourseId,
    pub student: Principal,
    pub enrolled_at_ns: u64,
    pub progress: Progress,
    pub completed: bool,
    pub final_grade: Option<String>,
}

#[derive(Clone, Debug, Default, CandidType, Serialize, Deserialize)]
pub struct Progress {
    pub completed_units: Vec<u32>, // index into syllabus
    pub percent: u8,               // 0..=100
}

#[derive(Clone, Debug, CandidType, Serialize, Deserialize)]
pub struct CertificateMeta {
    pub course_id: CourseId,
    pub student: Principal,
    pub issued_at_ns: u64,
    pub grade: Option<String>,
    pub issuer: Principal, // bridge canister or registry authority
}

#[derive(Clone, Debug, CandidType, Serialize, Deserialize)]
pub struct Certificate {
    pub id: CertificateId,
    pub owner: Principal,
    pub meta: CertificateMeta,
    pub revoked: bool,
}

#[derive(Clone, Debug, CandidType, Serialize, Deserialize)]
pub struct Page<T> {
    pub items: Vec<T>,
    pub next_offset: Option<u64>,
    pub total: u64,
}

#[derive(Clone, Debug, CandidType, Serialize, Deserialize)]
pub enum ProposalPayload {
    CreateCourse(CourseMeta),
    UpdateCourse { course_id: CourseId, meta: CourseMeta },
    AddInstructor { course_id: CourseId, principal: Principal },
    ChangeCurriculum { course_id: CourseId, syllabus: Vec<String> },
    BudgetSpend { amount_e8s: u64, memo: String },
    CertPolicyChange { course_id: CourseId, policy_note: String },
    MintCertificate { enrollment_id: EnrollmentId, grade: Option<String> },
}

#[derive(Clone, Debug, CandidType, Serialize, Deserialize)]
pub struct ExecuteResult {
    pub ok: bool,
    pub message: String,
}
