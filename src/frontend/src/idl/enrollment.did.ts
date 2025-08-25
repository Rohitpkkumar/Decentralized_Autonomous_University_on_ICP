export const idlFactory = ({ IDL }: any) => {
  const Enrollment = IDL.Record({
    id: IDL.Nat64,
    course_id: IDL.Nat64,
    student: IDL.Principal,
    enrolled_at_ns: IDL.Nat64,
    progress: IDL.Record({
      completed_units: IDL.Vec(IDL.Nat32),
      percent: IDL.Nat8,
    }),
    completed: IDL.Bool,
    final_grade: IDL.Opt(IDL.Text),
  });
  const Page_Enrollment = IDL.Record({
    items: IDL.Vec(Enrollment),
    next_offset: IDL.Opt(IDL.Nat64),
    total: IDL.Nat64,
  });
  return IDL.Service({
    enroll: IDL.Func([IDL.Nat64], [IDL.Nat64], []),
    record_progress: IDL.Func(
      [IDL.Nat64, IDL.Vec(IDL.Nat32), IDL.Nat8],
      [],
      []
    ),
    set_final_grade: IDL.Func([IDL.Nat64, IDL.Text], [], []),
    get_enrollment: IDL.Func([IDL.Nat64], [IDL.Opt(Enrollment)], ["query"]),
    list_my_enrollments: IDL.Func(
      [IDL.Opt(IDL.Nat64), IDL.Opt(IDL.Nat64)],
      [Page_Enrollment],
      ["query"]
    ),
  });
};
