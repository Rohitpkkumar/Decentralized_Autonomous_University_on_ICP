import { useEffect, useState } from "react";
export default function CoursePage() {
  const { id } = useParams();
  const [course, setCourse] = useState<any | null>(null);
  const [enrolling, setEnrolling] = useState(false);

  useEffect(() => {
    (async () => {
      const actors = await getActors({
        governance: {} as any,
        registry: REG_IDL.idlFactory,
        enrollment: ENR_IDL.idlFactory,
        certification: {} as any,
      });
      const res = await (actors.registry as any).get_course(BigInt(id!));
      setCourse(res?.[0] ?? null);
    })();
  }, [id]);

  const enroll = async () => {
    setEnrolling(true);
    try {
      await ensureLoggedIn();
      const actors = await getActors({
        governance: {} as any,
        registry: REG_IDL.idlFactory,
        enrollment: ENR_IDL.idlFactory,
        certification: {} as any,
      });
      const eid = await (actors.enrollment as any).enroll(BigInt(id!));
      alert(`Enrolled! Enrollment ID: ${eid.toString()}`);
    } catch (e) {
      console.error(e);
      alert("Enrollment failed");
    } finally {
      setEnrolling(false);
    }
  };

  if (!course) return <Loading label="Loading course" />;

  return (
    <div className="container-xxl py-8">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2">
          <h1 className="text-3xl font-bold mb-2">{course.meta.title}</h1>
          <p className="text-slate-600 mb-4">{course.meta.category}</p>
          <p className="text-slate-700 mb-6">{course.meta.description}</p>
          <h2 className="text-xl font-semibold mb-2">Syllabus</h2>
          <ol className="list-decimal pl-6 space-y-1 text-slate-700">
            {course.meta.syllabus.map((s: string, i: number) => (
              <li key={i}>{s}</li>
            ))}
          </ol>
        </div>
        <aside className="bg-white rounded-2xl border border-slate-100 p-5 h-fit">
          <div className="text-sm text-slate-500 mb-2">Enrollment fee</div>
          <div className="text-2xl font-semibold text-slate-900 mb-4">
            {Number(course.meta.enrollment_fee_e8s) === 0
              ? "Free"
              : `${Number(course.meta.enrollment_fee_e8s)} e8s`}
          </div>
          <Button onClick={enroll} disabled={enrolling}>
            {enrolling ? "Enrolling..." : "Enroll now"}
          </Button>
        </aside>
      </div>
    </div>
  );
}
