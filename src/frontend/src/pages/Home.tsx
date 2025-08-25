import { useEffect, useState } from "react";
import { getActors } from "../lib/ic";
import * as REG_IDL from "../idl/course_registry.did";
import * as GOV_IDL from "../idl/governance_bridge.did";
import CourseCard from "../components/CourseCard";
import Loading from "../components/Loading";
import EmptyState from "../components/EmptyState";

export default function Home() {
  const [courses, setCourses] = useState<any[] | null>(null);

  useEffect(() => {
    (async () => {
      console.log("ENV:", {
        IC_NETWORK: import.meta.env.VITE_IC_NETWORK,
        REGISTRY: import.meta.env.VITE_COURSE_REGISTRY_CANISTER_ID,
        GOV: import.meta.env.VITE_GOVERNANCE_BRIDGE_CANISTER_ID,
      });
      try {
        const actors = await getActors({
          governance: GOV_IDL.idlFactory,
          registry: REG_IDL.idlFactory,
        });

        if (!actors.registry) {
          console.error(
            "Registry actor not available. Check .env.local and canister IDs (dfx canister id ...) "
          );
          setCourses([]);
          return;
        }

        const res = await (actors.registry as any).list_courses(
          null,
          50n,
          true
        );
        setCourses(res.items || []);
      } catch (err) {
        console.error("Error loading courses:", err);
        setCourses([]);
      }
    })();
  }, []);

  if (!courses) return <Loading label="Loading courses" />;
  if (courses.length === 0)
    return (
      <EmptyState title="No courses yet" subtitle="Create one in Governance" />
    );

  return (
    <div className="container-xxl py-8">
      <h1 className="text-2xl font-bold mb-6">Course Catalog</h1>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {courses.map((c) => (
          <CourseCard key={Number(c.id)} course={c} />
        ))}
      </div>
    </div>
  );
}
