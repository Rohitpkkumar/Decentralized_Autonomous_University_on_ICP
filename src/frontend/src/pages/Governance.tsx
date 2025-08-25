import { useState } from "react";
import { getActors, ensureLoggedIn } from "../lib/ic";
import * as GOV_IDL from "../idl/governance_bridge.did";
import ProposalForm from "../components/ProposalForm";

export default function GovernancePage() {
  const [busy, setBusy] = useState(false);

  const submit = async (payload: any) => {
    setBusy(true);
    try {
      await ensureLoggedIn();
      const actors = await getActors({
        governance: GOV_IDL.idlFactory,
        registry: {} as any,
        enrollment: {} as any,
        certification: {} as any,
      });
      const res = await (actors.governance as any).execute(payload);
      alert(res.message || "Executed");
    } catch (e) {
      console.error(e);
      alert("Execution failed (ensure your principal is allowed)");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="container-xxl py-8">
      <h1 className="text-2xl font-bold mb-6">Governance</h1>
      <p className="text-slate-600 mb-6">
        Submit proposals (MVP: directly call bridge execute; in production this
        would be SNS-driven).
      </p>
      <div className="bg-white rounded-2xl border border-slate-100 p-5">
        <ProposalForm onSubmit={submit} />
        {busy && <p className="text-slate-500 mt-3">Processing...</p>}
      </div>
    </div>
  );
}
