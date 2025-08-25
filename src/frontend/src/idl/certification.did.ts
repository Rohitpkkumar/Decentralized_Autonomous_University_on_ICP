export const idlFactory = ({ IDL }: any) => {
  const Certificate = IDL.Record({
    id: IDL.Nat64,
    owner: IDL.Principal,
    meta: IDL.Record({
      course_id: IDL.Nat64,
      student: IDL.Principal,
      issued_at_ns: IDL.Nat64,
      grade: IDL.Opt(IDL.Text),
      issuer: IDL.Principal,
    }),
    revoked: IDL.Bool,
  });
  const Page_Certificate = IDL.Record({
    items: IDL.Vec(Certificate),
    next_offset: IDL.Opt(IDL.Nat64),
    total: IDL.Nat64,
  });
  return IDL.Service({
    list_my_certificates: IDL.Func(
      [IDL.Opt(IDL.Nat64), IDL.Opt(IDL.Nat64)],
      [Page_Certificate],
      ["query"]
    ),
    get_certificate: IDL.Func([IDL.Nat64], [IDL.Opt(Certificate)], ["query"]),
    verify_certificate: IDL.Func(
      [IDL.Nat64],
      [
        IDL.Opt(
          IDL.Tuple(
            IDL.Principal,
            IDL.Principal,
            IDL.Bool,
            IDL.Nat64,
            IDL.Opt(IDL.Text)
          )
        ),
      ],
      ["query"]
    ),
    transfer_to: IDL.Func([IDL.Nat64, IDL.Principal], [], []),
  });
};
