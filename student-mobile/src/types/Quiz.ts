export type Answer = {
  id: number;
  question_id: number;
  text: string;
  is_correct: boolean;
};

export type Question = {
  id: number;
  quiz_id: number;
  text: string;
  answers: Answer[];
};

export type QuizTile = {
  id: number;
  quiz_id: number;
  position: number;
  type: 'text' | 'video' | 'question';
  text_content?: string | null;
  video_url?: string | null;
  question_id?: number | null;
};

export type Quiz = {
  id: number;
  course_id: number;
  title: string;
  questions: Question[];
  tiles: QuizTile[];
};

export type AttemptAnswer = {
  questionId: number;
  answerId: number | null;
};

export type AttemptResult = {
  attemptId: number;
  score: number;
  total: number;
  alreadyCompleted?: boolean;
};

export type AttemptStatus = {
  completed: boolean;
  attemptId?: number;
  score?: number;
  total?: number;
  passed?: boolean;
  percentage?: number;
};
