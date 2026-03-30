import { Quiz, Question, Answer, QuizTile, AttemptResult, AttemptAnswer, AttemptStatus } from 'src/types/Quiz';
import { getApiUrl } from 'src/services/api';
import { logFail, logSuccess } from 'src/utils/actionLogger';

// Reuse resolved API URL (handles Expo device host fallback).
const API_URL = getApiUrl();

export const listQuizzes = async (courseId: string | number): Promise<Quiz[]> => {
  try {
    const res = await fetch(`${API_URL}/courses/${courseId}/quizzes`);
    if (!res.ok) {
      logFail('LIST_QUIZZES');
      throw new Error(`HTTP ${res.status}`);
    }
    logSuccess('LIST_QUIZZES');
    return res.json();
  } catch (error) {
    logFail('LIST_QUIZZES');
    throw error;
  }
};

export const getQuiz = async (id: string | number): Promise<Quiz> => {
  try {
    const res = await fetch(`${API_URL}/quizzes/${id}`);
    if (!res.ok) {
      logFail('GET_QUIZ');
      throw new Error(`HTTP ${res.status}`);
    }
    logSuccess('GET_QUIZ');
    return res.json();
  } catch (error) {
    logFail('GET_QUIZ');
    throw error;
  }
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
      logFail('CREATE_QUIZ');
      throw new Error(`HTTP ${res.status}: ${error}`);
    }
    const data = await res.json();
    logSuccess('CREATE_QUIZ');
    return data;
  } catch (err) {
    logFail('CREATE_QUIZ');
    throw err;
  }
};

export const updateQuiz = async (id: string | number, title: string): Promise<Quiz> => {
  try {
    const res = await fetch(`${API_URL}/quizzes/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title })
    });
    if (!res.ok) {
      logFail('UPDATE_QUIZ');
      throw new Error(`HTTP ${res.status}`);
    }
    logSuccess('UPDATE_QUIZ');
    return res.json();
  } catch (error) {
    logFail('UPDATE_QUIZ');
    throw error;
  }
};

export const deleteQuiz = async (id: string | number): Promise<void> => {
  try {
    const res = await fetch(`${API_URL}/quizzes/${id}`, { method: 'DELETE' });
    if (!res.ok) {
      logFail('DELETE_QUIZ');
      throw new Error(`HTTP ${res.status}`);
    }
    logSuccess('DELETE_QUIZ');
  } catch (error) {
    logFail('DELETE_QUIZ');
    throw error;
  }
};

// Questions
export const addQuestion = async (quizId: string | number, text: string): Promise<Question> => {
  try {
    const res = await fetch(`${API_URL}/quizzes/${quizId}/questions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text })
    });
    if (!res.ok) {
      logFail('ADD_QUESTION');
      throw new Error(`HTTP ${res.status}`);
    }
    logSuccess('ADD_QUESTION');
    return res.json();
  } catch (error) {
    logFail('ADD_QUESTION');
    throw error;
  }
};

export const patchQuestion = async (id: number, text: string): Promise<Question> => {
  try {
    const res = await fetch(`${API_URL}/questions/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text })
    });
    if (!res.ok) {
      logFail('PATCH_QUESTION');
      throw new Error(`HTTP ${res.status}`);
    }
    logSuccess('PATCH_QUESTION');
    return res.json();
  } catch (error) {
    logFail('PATCH_QUESTION');
    throw error;
  }
};

export const removeQuestion = async (id: number): Promise<void> => {
  try {
    const res = await fetch(`${API_URL}/questions/${id}`, { method: 'DELETE' });
    if (!res.ok) {
      logFail('REMOVE_QUESTION');
      throw new Error(`HTTP ${res.status}`);
    }
    logSuccess('REMOVE_QUESTION');
  } catch (error) {
    logFail('REMOVE_QUESTION');
    throw error;
  }
};

// Answers
export const addAnswer = async (questionId: number, text: string, is_correct = false): Promise<Answer> => {
  try {
    const res = await fetch(`${API_URL}/questions/${questionId}/answers`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, is_correct })
    });
    if (!res.ok) {
      logFail('ADD_ANSWER');
      throw new Error(`HTTP ${res.status}`);
    }
    logSuccess('ADD_ANSWER');
    return res.json();
  } catch (error) {
    logFail('ADD_ANSWER');
    throw error;
  }
};

export const patchAnswer = async (id: number, patch: Partial<Answer>): Promise<Answer> => {
  try {
    const res = await fetch(`${API_URL}/answers/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch)
    });
    if (!res.ok) {
      logFail('PATCH_ANSWER');
      throw new Error(`HTTP ${res.status}`);
    }
    logSuccess('PATCH_ANSWER');
    return res.json();
  } catch (error) {
    logFail('PATCH_ANSWER');
    throw error;
  }
};

export const removeAnswer = async (id: number): Promise<void> => {
  try {
    const res = await fetch(`${API_URL}/answers/${id}`, { method: 'DELETE' });
    if (!res.ok) {
      logFail('REMOVE_ANSWER');
      throw new Error(`HTTP ${res.status}`);
    }
    logSuccess('REMOVE_ANSWER');
  } catch (error) {
    logFail('REMOVE_ANSWER');
    throw error;
  }
};

// Tiles
export const listTiles = async (quizId: number): Promise<QuizTile[]> => {
  try {
    const res = await fetch(`${API_URL}/quizzes/${quizId}/tiles`);
    if (!res.ok) {
      logFail('LIST_TILES');
      throw new Error(`HTTP ${res.status}`);
    }
    logSuccess('LIST_TILES');
    return res.json();
  } catch (error) {
    logFail('LIST_TILES');
    throw error;
  }
};

export const addTile = async (quizId: number, payload: Partial<QuizTile>): Promise<QuizTile> => {
  try {
    const res = await fetch(`${API_URL}/quizzes/${quizId}/tiles`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (!res.ok) {
      logFail('ADD_TILE');
      throw new Error(`HTTP ${res.status}`);
    }
    logSuccess('ADD_TILE');
    return res.json();
  } catch (error) {
    logFail('ADD_TILE');
    throw error;
  }
};

export const patchTile = async (tileId: number, patch: Partial<QuizTile>): Promise<QuizTile> => {
  try {
    const res = await fetch(`${API_URL}/tiles/${tileId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch)
    });
    if (!res.ok) {
      logFail('PATCH_TILE');
      throw new Error(`HTTP ${res.status}`);
    }
    logSuccess('PATCH_TILE');
    return res.json();
  } catch (error) {
    logFail('PATCH_TILE');
    throw error;
  }
};

export const removeTile = async (tileId: number): Promise<void> => {
  try {
    const res = await fetch(`${API_URL}/tiles/${tileId}`, { method: 'DELETE' });
    if (!res.ok) {
      logFail('REMOVE_TILE');
      throw new Error(`HTTP ${res.status}`);
    }
    logSuccess('REMOVE_TILE');
  } catch (error) {
    logFail('REMOVE_TILE');
    throw error;
  }
};

// Attempts
export const submitAttempt = async (
  quizId: number,
  userId: number,
  answers: AttemptAnswer[]
): Promise<AttemptResult> => {
  try {
    const res = await fetch(`${API_URL}/quizzes/${quizId}/attempts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId, answers })
    });
    if (!res.ok) {
      logFail('SUBMIT_ATTEMPT');
      let errorMessage = `HTTP ${res.status}`;
      try {
        const body = await res.json();
        errorMessage = body?.error || errorMessage;
      } catch (_e) {
      }
      throw new Error(errorMessage);
    }
    logSuccess('SUBMIT_ATTEMPT');
    return res.json();
  } catch (error) {
    logFail('SUBMIT_ATTEMPT');
    throw error;
  }
};

export const getAttemptStatus = async (
  quizId: number,
  userId: number
): Promise<AttemptStatus> => {
  try {
    const res = await fetch(`${API_URL}/quizzes/${quizId}/attempts/user/${userId}`);
    if (!res.ok) {
      logFail('GET_ATTEMPT_STATUS', `status=${res.status}; api=${API_URL}`);
      throw new Error(`HTTP ${res.status}`);
    }
    logSuccess('GET_ATTEMPT_STATUS');
    return res.json();
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    logFail('GET_ATTEMPT_STATUS', `api=${API_URL}; error=${message}`);
    throw error;
  }
};

// userId-based variants (prefer these)
export const submitAttemptByUserId = async (
  quizId: number,
  userId: number,
  answers: AttemptAnswer[]
): Promise<AttemptResult> => submitAttempt(quizId, userId, answers);

export const getAttemptStatusByUserId = async (
  quizId: number,
  userId: number
): Promise<AttemptStatus> => getAttemptStatus(quizId, userId);
