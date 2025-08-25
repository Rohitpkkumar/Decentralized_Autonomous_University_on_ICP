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
  const Course = IDL.Record({
    id: IDL.Nat64,
    meta: CourseMeta,
    created_by: Principal,
    created_at_ns: IDL.Nat64,
    updated_at_ns: IDL.Nat64,
    version: IDL.Nat64,
  });
  const Page_Course = IDL.Record({
    items: IDL.Vec(Course),
    next_offset: IDL.Opt(IDL.Nat64),
    total: IDL.Nat64,
  });
  return IDL.Service({
    get_course: IDL.Func([IDL.Nat64], [IDL.Opt(Course)], ["query"]),
    list_courses: IDL.Func(
      [IDL.Opt(IDL.Nat64), IDL.Opt(IDL.Nat64), IDL.Opt(IDL.Bool)],
      [Page_Course],
      ["query"]
    ),
  });
};
