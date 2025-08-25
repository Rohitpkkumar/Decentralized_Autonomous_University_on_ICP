import { useEffect, useState } from "react";
import * as ENR_IDL from "../idl/enrollment.did";
import * as CERT_IDL from "../idl/certification.did";
import Loading from "../components/Loading";

export default function Dashboard() {
  const [enrollments, setEnrollments] = useState<any[] | null>(null);
  const [certs, setCerts] = useState<any[] | null>(null);

  useEffect(() => {
    (async () => {
      await ensureLoggedIn();
      const actors = await getActors({
        governance: {} as any,
        registry: {} as any,
        enrollment: ENR_IDL.idlFactory,
        certification: CERT_IDL.idlFactory,
      });
      const enr = await (actors.enrollment as any).list_my_enrollments(
        null,
        50n
      );
      const ce = await (actors.certification as any).list_my_certificates(
        null,
        50n
      );
      setEnrollments(enr.items || []);
      setCerts(ce.items || []);
    })();
  }, []);

  if (!enrollments || !certs) return <Loading label="Loading dashboard" />;

  return (
    <div className="container-xxl py-8">
      <h1 className="text-2xl font-bold mb-6">My Dashboard</h1>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <section>
          <h2 className="text-xl font-semibold mb-3">My Enrollments</h2>
          <div className="space-y-3">
            {enrollments.length === 0 ? (
              <div className="text-slate-600">No enrollments yet.</div>
            ) : (
              enrollments.map((e) => (
                <div
                  key={Number(e.id)}
                  className="p-4 rounded-2xl border border-slate-200"
                >
                  <div className="text-sm text-slate-500">
                    Enrollment #{Number(e.id)}
                  </div>
                  <div className="text-slate-700">
                    Course ID: {Number(e.course_id)}
                  </div>
                  <div className="text-slate-700">
                    Progress: {Number(e.progress.percent)}%
                  </div>
                  <div className="text-slate-700">
                    Completed: {e.completed ? "Yes" : "No"}
                  </div>
                  {e.final_grade && (
                    <div className="text-slate-700">
                      Final grade: {e.final_grade[0]}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </section>
        <section>
          <h2 className="text-xl font-semibold mb-3">My Certificates</h2>
          <div className="space-y-3">
            {certs.length === 0 ? (
              <div className="text-slate-600">No certificates yet.</div>
            ) : (
              certs.map((c) => (
                <div
                  key={Number(c.id)}
                  className="p-4 rounded-2xl border border-slate-200"
                >
                  <div className="text-sm text-slate-500">
                    Certificate #{Number(c.id)}
                  </div>
                  <div className="text-slate-700">
                    Owner: {c.owner.toString()}
                  </div>
                  <div className="text-slate-700">
                    Issued at (ns): {Number(c.meta.issued_at_ns)}
                  </div>
                  <div className="text-slate-700">
                    Revoked: {c.revoked ? "Yes" : "No"}
                  </div>
                  {c.meta.grade && (
                    <div className="text-slate-700">
                      Grade: {c.meta.grade[0]}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
