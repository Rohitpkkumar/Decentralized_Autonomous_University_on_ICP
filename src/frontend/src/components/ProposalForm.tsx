import { useState } from "react";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Textarea } from "./ui/textarea";
import { Button } from "./ui/button";

export default function ProposalForm({
  onSubmit,
}: {
  onSubmit: (payload: any) => Promise<void>;
}) {
  const [title, setTitle] = useState("Intro to DAOs");
  const [description, setDescription] = useState("Learn governance on ICP");
  const [category, setCategory] = useState("Blockchain");
  const [tags, setTags] = useState("ICP,DAO");
  const [syllabus, setSyllabus] = useState("Week 1: ICP Basics\nWeek 2: SNS");
  const [fee, setFee] = useState(0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const meta = {
      title,
      description,
      category,
      tags: tags
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
      syllabus: syllabus
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean),
      instructor_principals: [],
      enrollment_fee_e8s: BigInt(fee),
      active: true,
    };
    await onSubmit({ CreateCourse: meta });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <Label>Title</Label>
        <Input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
        />
      </div>
      <div>
        <Label>Description</Label>
        <Textarea
          rows={3}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          required
        />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <Label>Category</Label>
          <Input
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          />
        </div>
        <div>
          <Label>Enrollment fee (e8s)</Label>
          <Input
            type="number"
            value={fee}
            onChange={(e) => setFee(parseInt(e.target.value || "0"))}
          />
        </div>
      </div>
      <div>
        <Label>Tags (comma-separated)</Label>
        <Input value={tags} onChange={(e) => setTags(e.target.value)} />
      </div>
      <div>
        <Label>Syllabus (one per line)</Label>
        <Textarea
          rows={4}
          value={syllabus}
          onChange={(e) => setSyllabus(e.target.value)}
        />
      </div>
      <div className="pt-2">
        <Button type="submit">Submit Governance Proposal</Button>
      </div>
    </form>
  );
}
