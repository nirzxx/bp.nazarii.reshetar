export type Course = {
  id: string;
  title: string;
  description: string;
  password?: string | null;
  user_has_course_access?: boolean;
  lessons: { id: string; title: string; content: string; attachment_url?: string | null }[];
};
