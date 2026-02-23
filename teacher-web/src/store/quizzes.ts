import { Quiz, Question, Answer, QuizTile, AttemptResult, AttemptAnswer } from 'src/types/Quiz';

// Read API base URL from Expo public env for mobile access.
const API_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:4000';

export const listQuizzes = async (courseId: string | number): Promise<Quiz[]> => {
  const res = await fetch(`${API_URL}/courses/${courseId}/quizzes`);
  return res.json();
};

export const getQuiz = async (id: string | number): Promise<Quiz> => {
  const res = await fetch(`${API_URL}/quizzes/${id}`);
  return res.json();
};

export const createQuiz = async (courseId: string | number, title: string): Promise<Quiz> => {
  try {
    const res = await fetch(`${API_URL}/courses/${courseId}/quizzes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title })
    });
    if (!res.ok) {
      const error = await res.text();
      console.error('❌ Error creating quiz:', res.status, error);
      throw new Error(`HTTP ${res.status}: ${error}`);
    }
    const data = await res.json();
    console.log('✅ Quiz created:', data);
    return data;
  } catch (err) {
    console.error('❌ createQuiz error:', err);
    throw err;
  }
};

export const updateQuiz = async (id: string | number, title: string): Promise<Quiz> => {
  const res = await fetch(`${API_URL}/quizzes/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title })
  });
  return res.json();
};

export const deleteQuiz = async (id: string | number): Promise<void> => {
  await fetch(`${API_URL}/quizzes/${id}`, { method: 'DELETE' });
};

// Questions
export const addQuestion = async (quizId: string | number, text: string): Promise<Question> => {
  const res = await fetch(`${API_URL}/quizzes/${quizId}/questions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text })
  });
  return res.json();
};

export const patchQuestion = async (id: number, text: string): Promise<Question> => {
  const res = await fetch(`${API_URL}/questions/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text })
  });
  return res.json();
};

export const removeQuestion = async (id: number): Promise<void> => {
  await fetch(`${API_URL}/questions/${id}`, { method: 'DELETE' });
};

// Answers
export const addAnswer = async (questionId: number, text: string, is_correct = false): Promise<Answer> => {
  const res = await fetch(`${API_URL}/questions/${questionId}/answers`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, is_correct })
  });
  return res.json();
};

export const patchAnswer = async (id: number, patch: Partial<Answer>): Promise<Answer> => {
  const res = await fetch(`${API_URL}/answers/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(patch)
  });
  return res.json();
};

export const removeAnswer = async (id: number): Promise<void> => {
  await fetch(`${API_URL}/answers/${id}`, { method: 'DELETE' });
};

// Tiles
export const listTiles = async (quizId: number): Promise<QuizTile[]> => {
  const res = await fetch(`${API_URL}/quizzes/${quizId}/tiles`);
  return res.json();
};

export const addTile = async (quizId: number, payload: Partial<QuizTile>): Promise<QuizTile> => {
  const res = await fetch(`${API_URL}/quizzes/${quizId}/tiles`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  return res.json();
};

export const patchTile = async (tileId: number, patch: Partial<QuizTile>): Promise<QuizTile> => {
  const res = await fetch(`${API_URL}/tiles/${tileId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(patch)
  });
  return res.json();
};

export const removeTile = async (tileId: number): Promise<void> => {
  await fetch(`${API_URL}/tiles/${tileId}`, { method: 'DELETE' });
};

// Attempts
export const submitAttempt = async (
  quizId: number,
  username: string,
  answers: AttemptAnswer[]
): Promise<AttemptResult> => {
  const res = await fetch(`${API_URL}/quizzes/${quizId}/attempts`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, answers })
  });
  return res.json();
};
