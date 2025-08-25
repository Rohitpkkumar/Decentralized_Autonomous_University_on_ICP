import { motion } from "framer-motion";
import { Card, CardHeader, CardTitle, CardContent } from "./ui/card";
import { Link } from "react-router-dom";

export default function CourseCard({ course }: { course: any }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      <Card className="hover:shadow-lg transition">
        <CardHeader>
          <CardTitle>{course.meta.title}</CardTitle>
          <p className="text-slate-600 text-sm">{course.meta.category}</p>
        </CardHeader>
        <CardContent>
          <p className="text-slate-700 line-clamp-3 mb-4">
            {course.meta.description}
          </p>
          <div className="flex flex-wrap gap-2 mb-4">
            {course.meta.tags?.slice(0, 4).map((t: string, i: number) => (
              <span
                key={i}
                className="text-xs px-2 py-1 rounded-full bg-brand-50 text-brand-700 border border-brand-100"
              >
                {t}
              </span>
            ))}
          </div>
          <Link
            to={`/course/${Number(course.id)}`}
            className="btn-primary inline-block"
          >
            View course
          </Link>
        </CardContent>
      </Card>
    </motion.div>
  );
}
