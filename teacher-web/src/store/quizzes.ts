import { Quiz, Question, Answer, QuizTile, AttemptResult, AttemptAnswer } from 'src/types/Quiz';
import { apiJson } from 'src/services/api';

export const listQuizzes = async (courseId: string | number): Promise<Quiz[]> => {
  return apiJson<Quiz[]>(`/courses/${courseId}/quizzes`);
};

export const getQuiz = async (id: string | number): Promise<Quiz> => {
  return apiJson<Quiz>(`/quizzes/${id}`);
};

export const createQuiz = async (courseId: string | number, title: string): Promise<Quiz> => {
  return apiJson<Quiz>(`/courses/${courseId}/quizzes`, { method: 'POST' }, { title });
};

export const updateQuiz = async (id: string | number, title: string): Promise<Quiz> => {
  return apiJson<Quiz>(`/quizzes/${id}`, { method: 'PATCH' }, { title });
};

export const deleteQuiz = async (id: string | number): Promise<void> => {
  await apiJson<void>(`/quizzes/${id}`, { method: 'DELETE' });
};

// Questions
export const addQuestion = async (quizId: string | number, text: string): Promise<Question> => {
  return apiJson<Question>(`/quizzes/${quizId}/questions`, { method: 'POST' }, { text });
};

export const patchQuestion = async (id: number, text: string): Promise<Question> => {
  return apiJson<Question>(`/questions/${id}`, { method: 'PATCH' }, { text });
};

export const removeQuestion = async (id: number): Promise<void> => {
  await apiJson<void>(`/questions/${id}`, { method: 'DELETE' });
};

// Answers
export const addAnswer = async (questionId: number, text: string, is_correct = false): Promise<Answer> => {
  return apiJson<Answer>(`/questions/${questionId}/answers`, { method: 'POST' }, { text, is_correct });
};

export const patchAnswer = async (id: number, patch: Partial<Answer>): Promise<Answer> => {
  return apiJson<Answer>(`/answers/${id}`, { method: 'PATCH' }, patch as Record<string, any>);
};

export const removeAnswer = async (id: number): Promise<void> => {
  await apiJson<void>(`/answers/${id}`, { method: 'DELETE' });
};

// Tiles
export const listTiles = async (quizId: number): Promise<QuizTile[]> => {
  return apiJson<QuizTile[]>(`/quizzes/${quizId}/tiles`);
};

export const addTile = async (quizId: number, payload: Partial<QuizTile>): Promise<QuizTile> => {
  return apiJson<QuizTile>(`/quizzes/${quizId}/tiles`, { method: 'POST' }, payload as Record<string, any>);
};

export const patchTile = async (tileId: number, patch: Partial<QuizTile>): Promise<QuizTile> => {
  return apiJson<QuizTile>(`/tiles/${tileId}`, { method: 'PATCH' }, patch as Record<string, any>);
};

export const removeTile = async (tileId: number): Promise<void> => {
  await apiJson<void>(`/tiles/${tileId}`, { method: 'DELETE' });
};

// Attempts
export const submitAttempt = async (
  quizId: number,
  userId: number,
  answers: AttemptAnswer[]
): Promise<AttemptResult> => {
  return apiJson<AttemptResult>(`/quizzes/${quizId}/attempts`, { method: 'POST' }, { userId, answers });
};
