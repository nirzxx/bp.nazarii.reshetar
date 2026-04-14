export async function requireCourseOwnership(db, res, auth, courseId) {
  const course = await db.getCourse(courseId);
  if (!course) {
    return res.status(404).json({ error: 'Course not found' });
  }
  if (Number(course.teacher_user_id) !== Number(auth.userId)) {
    return res.status(403).json({ error: 'Forbidden' });
  }
  return course;
}