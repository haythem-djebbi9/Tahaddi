import { useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { api } from '../../api';

// Old per-lesson URL: open the same lesson inside the course player.
export default function LessonView() {
  const { id } = useParams();
  const nav = useNavigate();

  useEffect(() => {
    api.get(`/courses/lessons/${id}`)
      .then((r) => nav(`/learn/courses/${r.data.courseId}?lesson=${id}`, { replace: true }))
      .catch(() => nav('/learn', { replace: true }));
  }, [id]);

  return <div className="min-h-screen grid place-items-center text-brand-pink font-black animate-pulse">تحميل الدرس…</div>;
}
