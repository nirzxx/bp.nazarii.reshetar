import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Linking, ActivityIndicator, Animated } from 'react-native';
import { Quiz, QuizTile } from 'src/types/Quiz';
import { getQuiz, getAttemptStatusByUserId, submitAttemptByUserId } from 'src/store/quizzes';
import { useAuth } from 'src/store/AuthContext';
import { theme } from 'src/styles/theme';

function toDisplayText(value: unknown): string {
  if (typeof value === 'string') return value;
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  if (Array.isArray(value)) {
    return value.map((item) => (typeof item === 'string' ? item : String(item))).join('\n');
  }
  if (value && typeof value === 'object') {
    try {
      return JSON.stringify(value);
    } catch {
      return '';
    }
  }
  return '';
}

function normalizeTileType(value: unknown): QuizTile['type'] | null {
  if (value === 'text' || value === 'video' || value === 'question') {
    return value;
  }
  return null;
}

function normalizeQuizPayload(quiz: Quiz): Quiz {
  const questions = Array.isArray(quiz?.questions)
    ? quiz.questions
        .filter((question: any) => question && typeof question === 'object' && question.id != null)
        .map((question: any) => ({
          ...question,
          answers: Array.isArray(question.answers)
            ? question.answers.filter((answer: any) => answer && typeof answer === 'object' && answer.id != null)
            : [],
        }))
    : [];

  const tiles = Array.isArray(quiz?.tiles)
    ? quiz.tiles
        .filter((tile: any) => tile && typeof tile === 'object' && tile.id != null)
        .map((tile: any) => {
          const normalizedType = normalizeTileType(tile.type);
          if (!normalizedType) return null;

          const questionId = Number(tile.question_id);
          return {
            ...tile,
            type: normalizedType,
            text_content: toDisplayText(tile.text_content),
            video_url: typeof tile.video_url === 'string' ? tile.video_url.trim() : '',
            question_id: Number.isFinite(questionId) && questionId > 0 ? questionId : null,
          };
        })
        .filter((tile): tile is QuizTile => Boolean(tile))
    : [];

  return {
    ...quiz,
    title: toDisplayText(quiz?.title),
    questions,
    tiles,
  };
}

export function QuizPlayer({ quizId, onSubmitted }: { quizId: number; onSubmitted?: (result: { score: number; total: number }) => void }) {
  const [quiz, setQuiz] = React.useState<Quiz | null>(null);
  const [answers, setAnswers] = React.useState<Record<number, number | null>>({});
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [submitted, setSubmitted] = React.useState(false);
  const [alreadyCompleted, setAlreadyCompleted] = React.useState(false);
  const { userId } = useAuth();
  const fadeAnim = React.useRef(new Animated.Value(0)).current;
  const scaleAnim = React.useRef(new Animated.Value(1)).current;

  React.useEffect(() => {
    (async () => {
      try {
        setError(null);
        console.log('🎯 QuizPlayer: LOADING quiz id=' + quizId);
        const q = await getQuiz(quizId);
        console.log('🎯 QuizPlayer: Raw quiz received:', {
          id: q?.id,
          title: q?.title,
          hasQuestions: !!q?.questions,
          questionCount: Array.isArray(q?.questions) ? q.questions.length : 'not_array',
          hasTiles: !!q?.tiles,
          tileCount: Array.isArray(q?.tiles) ? q.tiles.length : 'not_array',
        });
        if (q && q.id) {
          const normalizedQuiz = normalizeQuizPayload(q);
          console.log('🎯 QuizPlayer: NORMALIZED - tiles:', normalizedQuiz.tiles?.length || 0, 'questions:', normalizedQuiz.questions?.length || 0);
          if (normalizedQuiz.tiles?.length) {
            normalizedQuiz.tiles.forEach((t, i) => {
              console.log(`  tile[${i}]: id=${t.id}, type=${t.type}, qId=${t.question_id}, hasText=${!!t.text_content}, hasVideo=${!!t.video_url}`);
            });
          }
          setQuiz(normalizedQuiz);
          if (userId) {
            const status = await getAttemptStatusByUserId(Number(normalizedQuiz.id), userId);
            if (status.completed) {
              setSubmitted(true);
              setAlreadyCompleted(true);
              onSubmitted?.({ score: status.score || 0, total: status.total || 0 });
            }
          }
          // Fade in animation
          Animated.timing(fadeAnim, {
            toValue: 1,
            duration: 300,
            useNativeDriver: true,
          }).start();
        } else {
          setError('Quiz not found');
        }
      } catch (e: any) {
        setError(e.message || 'Failed to load quiz');
      }
    })();
  }, [quizId, userId]);

  const setAnswer = (questionId: number, answerId: number) => {
    if (submitted) return; // Don't allow changing answers after submission
    
    // Micro-animation on selection
    Animated.sequence([
      Animated.timing(scaleAnim, { toValue: 0.98, duration: 50, useNativeDriver: true }),
      Animated.spring(scaleAnim, { toValue: 1, friction: 3, useNativeDriver: true }),
    ]).start();
    
    setAnswers(prev => ({ ...prev, [questionId]: prev[questionId] === answerId ? null : answerId }));
  };

  const onSubmit = async () => {
    if (!userId || !quiz) return;
    try {
      setSubmitting(true);
      const payload = Object.keys(answers).map(k => ({ questionId: Number(k), answerId: answers[Number(k)] ?? null }));
      const result = await submitAttemptByUserId(quiz.id, userId, payload);
      setSubmitted(true);
      onSubmitted?.({ score: result.score, total: result.total });
    } catch (e: any) {
      if ((e?.message || '').includes('already completed')) {
        const status = await getAttemptStatusByUserId(Number(quiz.id), userId);
        if (status.completed) {
          setSubmitted(true);
          setAlreadyCompleted(true);
          onSubmitted?.({ score: status.score || 0, total: status.total || 0 });
          return;
        }
      }
      setError(e?.message || 'Failed to submit quiz');
    } finally {
      setSubmitting(false);
    }
  };

  // Function to determine answer style
  const getAnswerStyle = (questionId: number, answer: any) => {
    const isSelected = answers[questionId] === answer.id;
    
    if (!submitted) {
      // Before submission - just show selection
      return isSelected ? styles.answerSelected : null;
    }
    
    // After submission - show correctness
    if (answer.is_correct) {
      return styles.answerCorrect; // Green for correct
    }
    if (isSelected && !answer.is_correct) {
      return styles.answerWrong; // Red for incorrect selection
    }
    return null;
  };

  const getAnswerIcon = (questionId: number, answer: any) => {
    if (!submitted) return null;
    
    const isSelected = answers[questionId] === answer.id;
    
    if (answer.is_correct) {
      return ' ✓'; // Correct answer
    }
    if (isSelected && !answer.is_correct) {
      return ' ✗'; // Incorrect selection
    }
    return null;
  };

  if (error) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorIcon}>⚠️</Text>
        <Text style={styles.errorText}>{error}</Text>
      </View>
    );
  }
  
  if (!quiz) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
        <Text style={styles.loadingText}>Loading quiz...</Text>
      </View>
    );
  }

  const questions = quiz.questions || [];
  const tiles = quiz.tiles || [];
  const qById: Record<number, any> = {};
  questions.forEach(q => { qById[q.id] = q; });

  // If there are tiles with linked questions - show via tiles, otherwise show questions directly
  const hasTilesWithQuestions = tiles.some((t: QuizTile) => {
    if (t?.type !== 'question') return false;
    if (!t.question_id) return false;
    return Boolean(qById[t.question_id]);
  });

  console.log('🎯 QuizPlayer: RENDER DECISION', {
    hasTilesWithQuestions,
    tilesCount: tiles.length,
    questionsCount: questions.length,
    tileTypes: tiles.map(t => t.type),
    tileQuestionLinks: tiles.map(t => ({ id: t.id, type: t.type, qId: t.question_id, exists: (t.question_id != null && qById[t.question_id]) ? true : false })),
  });

  const renderQuestion = (question: any) => (
    <View key={question.id} style={styles.questionCard}>
      <View style={styles.questionHeader}>
        <Text style={styles.questionLabel}>Question</Text>
        <Text style={styles.question}>{question.text}</Text>
      </View>
      <View style={styles.answersContainer}>
        {(question.answers || []).map((a: any) => {
          const isSelected = answers[question.id] === a.id;
          const answerStyle = getAnswerStyle(question.id, a);
          
          return (
            <TouchableOpacity
              key={a.id}
              style={[styles.answerBtn, answerStyle]}
              onPress={() => setAnswer(question.id, a.id)}
              disabled={submitted}
              activeOpacity={0.7}
            >
              <View style={[styles.answerRadio, isSelected && styles.answerRadioSelected]}>
                {isSelected && <View style={styles.answerRadioDot} />}
              </View>
              <Text style={[
                styles.answerText,
                submitted && a.is_correct && styles.answerTextCorrect,
                submitted && answers[question.id] === a.id && !a.is_correct && styles.answerTextWrong
              ]}>
                {a.text}
              </Text>
              {getAnswerIcon(question.id, a) && (
                <Text style={styles.answerIcon}>{getAnswerIcon(question.id, a)}</Text>
              )}
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );

  return (
    <Animated.View style={[styles.container, { opacity: fadeAnim }]}>
      <View style={styles.header}>
        <Text style={styles.quizBadge}>QUIZ</Text>
        <Text style={styles.title}>{quiz.title}</Text>
      </View>
      
      <ScrollView 
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {hasTilesWithQuestions ? (
          // Tiles mode - show content in tiles order
          <View>
            {tiles.map((t: QuizTile) => {
              console.log('🎯 QuizPlayer: RENDER TILE id=' + t.id + ' type=' + t.type + ' hasQuestion=' + !!((t.question_id != null) && qById[t.question_id]));
              return (
                <View key={String(t.id)} style={styles.tileCard}>
              {t.type === 'text' && (
                <Text style={styles.textBlock}>{toDisplayText(t.text_content)}</Text>
              )}
              {t.type === 'video' && t.video_url && (
                <TouchableOpacity 
                  style={styles.videoLink}
                  onPress={() => {
                    Linking.openURL(t.video_url!).catch(() => {
                      setError('Failed to open video link');
                    });
                  }}
                  activeOpacity={0.7}
                >
                  <Text style={styles.videoIcon}>▶️</Text>
                  <Text style={styles.videoText}>Watch video</Text>
                </TouchableOpacity>
              )}
              {t.type === 'question' && t.question_id && qById[t.question_id] && (
                <View style={styles.questionInTile}>
                  <Text style={styles.questionLabel}>Question</Text>
                  <Text style={styles.question}>{qById[t.question_id].text}</Text>
                  <View style={styles.answersContainer}>
                    {(qById[t.question_id].answers || []).map((a: any) => {
                      const isSelected = answers[t.question_id!] === a.id;
                      const answerStyle = getAnswerStyle(t.question_id!, a);
                      
                      return (
                        <TouchableOpacity
                          key={a.id}
                          style={[styles.answerBtn, answerStyle]}
                          onPress={() => setAnswer(t.question_id!, a.id)}
                          disabled={submitted}
                          activeOpacity={0.7}
                        >
                          <View style={[styles.answerRadio, isSelected && styles.answerRadioSelected]}>
                            {isSelected && <View style={styles.answerRadioDot} />}
                          </View>
                          <Text style={[
                            styles.answerText,
                            submitted && a.is_correct && styles.answerTextCorrect,
                            submitted && answers[t.question_id!] === a.id && !a.is_correct && styles.answerTextWrong
                          ]}>
                            {a.text}
                          </Text>
                          {getAnswerIcon(t.question_id!, a) && (
                            <Text style={styles.answerIcon}>{getAnswerIcon(t.question_id!, a)}</Text>
                          )}
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>
              )}
            </View>
              );
            })}
          </View>
        ) : (
          // Mode without tiles - show questions directly
          <View style={{ backgroundColor: 'rgba(0,0,255,0.05)', padding: 8 }}>
            <Text style={{ fontSize: 10, color: '#999', marginBottom: 8 }}>DEBUG: Questions Mode ({questions.length} questions)</Text>
            {questions.length > 0 ? (
              questions.map(renderQuestion)
            ) : (
              <View style={styles.emptyContainer}>
                <Text style={styles.emptyIcon}>📝</Text>
                <Text style={styles.emptyText}>No questions in this quiz</Text>
              </View>
            )}
          </View>
        )}
      </ScrollView>
      
      {questions.length > 0 && !submitted && (
        <TouchableOpacity 
          style={[styles.submitBtn, submitting && styles.submitBtnDisabled]} 
          disabled={submitting} 
          onPress={onSubmit}
          activeOpacity={0.8}
        >
          {submitting ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <>
              <Text style={styles.submitText}>Submit Quiz</Text>
              <Text style={styles.submitIcon}>→</Text>
            </>
          )}
        </TouchableOpacity>
      )}
      
      {submitted && (
        <View style={styles.resultBadge}>
          <View style={styles.resultIcon}>
            <Text style={styles.resultCheckmark}>✓</Text>
          </View>
          <Text style={styles.resultText}>
            {alreadyCompleted ? 'Quiz already completed.' : 'Quiz completed! Check your answers above.'}
          </Text>
        </View>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: theme.spacing.lg,
  },
  
  // Header
  header: {
    gap: theme.spacing.sm,
  },
  quizBadge: {
    ...theme.typography.caption,
    color: theme.colors.primary,
    fontWeight: '700',
    letterSpacing: 1,
  },
  title: {
    ...theme.typography.h3,
    color: theme.colors.text,
  },
  
  // Scroll View
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    gap: theme.spacing.lg,
    paddingBottom: theme.spacing.xl,
  },
  
  // Cards
  tileCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.lg,
    gap: theme.spacing.md,
    ...theme.shadows.sm,
  },
  questionCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.lg,
    gap: theme.spacing.lg,
    ...theme.shadows.sm,
  },
  
  // Question
  questionHeader: {
    gap: theme.spacing.sm,
  },
  questionInTile: {
    gap: theme.spacing.md,
  },
  questionLabel: {
    ...theme.typography.caption,
    color: theme.colors.textSecondary,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  question: {
    ...theme.typography.body,
    fontWeight: '600',
    color: theme.colors.text,
    lineHeight: 24,
  },
  
  // Answers
  answersContainer: {
    gap: theme.spacing.md,
  },
  answerBtn: {
    backgroundColor: theme.colors.surface,
    borderWidth: 2,
    borderColor: theme.colors.border,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
    ...theme.shadows.sm,
  },
  answerSelected: {
    backgroundColor: theme.colors.primary + '10',
    borderColor: theme.colors.primary,
  },
  answerCorrect: {
    backgroundColor: theme.colors.success + '15',
    borderColor: theme.colors.success,
  },
  answerWrong: {
    backgroundColor: theme.colors.error + '15',
    borderColor: theme.colors.error,
  },
  answerRadio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: theme.colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  answerRadioSelected: {
    borderColor: theme.colors.primary,
  },
  answerRadioDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: theme.colors.primary,
  },
  answerText: {
    ...theme.typography.body,
    color: theme.colors.text,
    flex: 1,
  },
  answerTextCorrect: {
    color: theme.colors.success,
    fontWeight: '600',
  },
  answerTextWrong: {
    color: theme.colors.error,
    fontWeight: '600',
  },
  answerIcon: {
    fontSize: 20,
  },
  
  // Text Block
  textBlock: {
    ...theme.typography.body,
    color: theme.colors.text,
    lineHeight: 24,
  },
  
  // Video Link
  videoLink: {
    backgroundColor: theme.colors.primary + '15',
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
  },
  videoIcon: {
    fontSize: 20,
  },
  videoText: {
    ...theme.typography.body,
    color: theme.colors.primary,
    fontWeight: '600',
  },
  
  // Submit Button
  submitBtn: {
    backgroundColor: theme.colors.success,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.sm,
    ...theme.shadows.md,
  },
  submitBtnDisabled: {
    opacity: 0.6,
  },
  submitText: {
    ...theme.typography.button,
    color: '#fff',
  },
  submitIcon: {
    fontSize: 18,
    color: '#fff',
  },
  
  // Result Badge
  resultBadge: {
    backgroundColor: theme.colors.success + '15',
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
  },
  resultIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: theme.colors.success,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resultCheckmark: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  resultText: {
    ...theme.typography.body,
    color: theme.colors.success,
    fontWeight: '600',
    flex: 1,
  },
  
  // Empty State
  emptyContainer: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.xxxl,
    alignItems: 'center',
    gap: theme.spacing.md,
  },
  emptyIcon: {
    fontSize: 48,
  },
  emptyText: {
    ...theme.typography.body,
    color: theme.colors.textSecondary,
  },
  
  // Loading & Error
  loadingContainer: {
    padding: theme.spacing.xxxl,
    alignItems: 'center',
    gap: theme.spacing.lg,
  },
  loadingText: {
    ...theme.typography.body,
    color: theme.colors.textSecondary,
  },
  errorContainer: {
    backgroundColor: theme.colors.error + '15',
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.xl,
    alignItems: 'center',
    gap: theme.spacing.md,
  },
  errorIcon: {
    fontSize: 48,
  },
  errorText: {
    ...theme.typography.body,
    color: theme.colors.error,
    textAlign: 'center',
  },
});
