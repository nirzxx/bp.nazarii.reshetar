export type Lesson = {
  id: string;
  title: string;
  duration?: string;
  content: string;
  videoUrl?: string;
  codeBlocks?: CodeBlock[];
  quizId?: string;
  completed?: boolean;
};

export type CodeBlock = {
  id: string;
  language: string;
  code: string;
};

export type Module = {
  id: string;
  title: string;
  description?: string;
  lessons: Lesson[];
  completed?: boolean;
};

export type CourseWithModules = {
  id: string;
  title: string;
  description: string;
  teacher: string;
  progress?: number;
  modules: Module[];
};
