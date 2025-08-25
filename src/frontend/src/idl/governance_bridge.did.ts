export const idlFactory = ({ IDL }: any) => {
  const Principal = IDL.Principal;
  const CourseMeta = IDL.Record({
    title: IDL.Text,
    description: IDL.Text,
    category: IDL.Text,
    tags: IDL.Vec(IDL.Text),
    syllabus: IDL.Vec(IDL.Text),
    instructor_principals: IDL.Vec(Principal),
    enrollment_fee_e8s: IDL.Nat64,
    active: IDL.Bool,
  });
  const ProposalPayload = IDL.Variant({
    CreateCourse: CourseMeta,
    UpdateCourse: IDL.Record({ course_id: IDL.Nat64, meta: CourseMeta }),
    AddInstructor: IDL.Record({ course_id: IDL.Nat64, principal: Principal }),
    ChangeCurriculum: IDL.Record({
      course_id: IDL.Nat64,
      syllabus: IDL.Vec(IDL.Text),
    }),
    BudgetSpend: IDL.Record({ amount_e8s: IDL.Nat64, memo: IDL.Text }),
    CertPolicyChange: IDL.Record({
      course_id: IDL.Nat64,
      policy_note: IDL.Text,
    }),
    MintCertificate: IDL.Record({
      enrollment_id: IDL.Nat64,
      grade: IDL.Opt(IDL.Text),
    }),
  });
  const ExecuteResult = IDL.Record({ ok: IDL.Bool, message: IDL.Text });
  return IDL.Service({
    execute: IDL.Func([ProposalPayload], [ExecuteResult], []),
  });
};
