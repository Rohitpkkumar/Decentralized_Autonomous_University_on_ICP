import { useEffect, useState } from "react";
import { getActors } from "../lib/ic";
import * as CERT_IDL from "../idl/certification.did";
import Loading from "../components/Loading";

export default function CertificatesPage() {
  const [certs, setCerts] = useState<any[] | null>(null);

  useEffect(() => {
    (async () => {
      const actors = await getActors({
        governance: {} as any,
        registry: {} as any,
        enrollment: {} as any,
        certification: CERT_IDL.idlFactory,
      });
      const ce = await (actors.certification as any).list_my_certificates(
        null,
        50n
      );

      setCerts(ce.items || []);
    })();
  }, []);

  if (!certs) return <Loading label="Loading certificates" />;

  return (
    <div className="container-xxl py-8">
      <h1 className="text-2xl font-bold mb-6">Certificates</h1>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {certs.map((c) => (
          <div
            key={Number(c.id)}
            className="p-5 rounded-2xl border border-slate-200"
          >
            <div className="text-sm text-slate-500">#{Number(c.id)}</div>
            <div className="text-slate-800 font-medium">
              Owner: {c.owner.toString()}
            </div>
            <div className="text-slate-700">
              Issued: {Number(c.meta.issued_at_ns)}
            </div>
            <div className="text-slate-700">
              Revoked: {c.revoked ? "Yes" : "No"}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
