import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { theme } from 'src/styles/theme';
import { getQuiz, getAttemptStatusByUserId, submitAttemptByUserId } from 'src/store/quizzes';
import { markLessonCompletedByUserId } from 'src/services/api';
import { ROUTES } from 'src/types/navigation';
import { AttemptAnswer, Quiz } from 'src/types/Quiz';
import { useAuth } from 'src/store/AuthContext';
import { useLanguage } from 'src/store/LanguageContext';

type QuizScreenProps = {
  navigation: any;
  route: any;
};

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
    ? quiz.tiles.filter((tile: any) => tile && typeof tile === 'object' && tile.id != null)
    : [];

  return {
    ...quiz,
    questions,
    tiles,
  };
}

export default function QuizScreen({ navigation, route }: QuizScreenProps) {
  const { quizId, lessonId, courseId, moduleId } = route.params;
  const { userId } = useAuth();
  const { t } = useLanguage();
  const [quiz, setQuiz] = React.useState<Quiz | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [submitting, setSubmitting] = React.useState(false);
  const [currentQuestionIndex, setCurrentQuestionIndex] = React.useState(0);
  const [selectedAnswers, setSelectedAnswers] = React.useState<{ [key: number]: number[] }>({});
  const [showResult, setShowResult] = React.useState(false);
  const [score, setScore] = React.useState(0);
  const [alreadyCompleted, setAlreadyCompleted] = React.useState(false);

  React.useEffect(() => {
    const loadQuiz = async () => {
      try {
        setLoading(true);
        const data = await getQuiz(quizId);
        console.log('📝 Quiz loaded:', data);
        setQuiz(normalizeQuizPayload(data));

        if (userId) {
          try {
            const status = await getAttemptStatusByUserId(Number(quizId), userId);
            if (status.completed) {
              setAlreadyCompleted(true);
              setScore(status.score || 0);
              setShowResult(true);
            }
          } catch (statusError) {
            console.log('⚠️ Failed to load quiz attempt status:', statusError);
          }
        }
      } catch (err) {
        console.error('Error loading quiz:', err);
        Alert.alert(t('commonOk'), t('quizFailedLoad'));
      } finally {
        setLoading(false);
      }
    };
    loadQuiz();
  }, [quizId, t, userId]);

  // useLayoutEffect must come before all returns
  // Define hooks before any conditional returns
  const isMultiSelectQuestion = React.useCallback((question: Quiz['questions'][number]) => {
    const correctCount = (question.answers || []).filter((answer) => Boolean(answer.is_correct)).length;
    return correctCount > 1;
  }, []);

  React.useLayoutEffect(() => {
    if (quiz) {
      navigation.setOptions({
        title: quiz.title || t('quizTitle'),
        headerRight: () => (
          <View style={styles.questionIndicator}>
            <Text style={styles.indicatorText}>
              {showResult ? '✓' : currentQuestionIndex + 1} / {quiz.questions.length}
            </Text>
          </View>
        ),
      });
    }
  }, [navigation, currentQuestionIndex, showResult, quiz, t]);

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
        <Text style={styles.loadingText}>{t('quizLoading')}</Text>
      </View>
    );
  }

  if (!quiz || !quiz.questions || quiz.questions.length === 0) {
    return (
      <View style={styles.centerContainer}>
        <Text style={styles.emptyText}>{t('quizNotFound')}</Text>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <Text style={styles.backButtonText}>{t('quizBack')}</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const currentQuestion = quiz.questions[currentQuestionIndex];
  const currentQuestionAnswers = Array.isArray(currentQuestion?.answers) ? currentQuestion.answers : [];

  const handleSelectAnswer = (answerId: number) => {
    if (!currentQuestion) return;
    const isMultiSelect = isMultiSelectQuestion(currentQuestion);

    setSelectedAnswers((prev) => {
      const current = prev[currentQuestion.id] || [];

      if (isMultiSelect) {
        const exists = current.includes(answerId);
        return {
          ...prev,
          [currentQuestion.id]: exists ? current.filter((id) => id !== answerId) : [...current, answerId],
        };
      }

      return {
        ...prev,
        [currentQuestion.id]: current[0] === answerId ? [] : [answerId],
      };
    });
  };

  const handleNext = async () => {
    if (!currentQuestion) {
      Alert.alert(t('commonOk'), t('quizNotFound'));
      return;
    }

    if (!(selectedAnswers[currentQuestion.id] || []).length) {
      Alert.alert(t('quizAttentionTitle'), t('quizSelectAnswer'));
      return;
    }

    if (currentQuestionIndex < quiz.questions.length - 1) {
      setCurrentQuestionIndex(currentQuestionIndex + 1);
    } else {
      await submitQuiz();
    }
  };

  const calculateScore = () => {
    let correct = 0;
    quiz!.questions.forEach((question) => {
      const selectedIds = selectedAnswers[question.id] || [];
      const correctIds = (question.answers || [])
        .filter((answer) => Boolean(answer.is_correct))
        .map((answer) => answer.id);

      if (
        selectedIds.length === correctIds.length &&
        correctIds.every((id) => selectedIds.includes(id))
      ) {
        correct++;
      }
    });
    return correct;
  };

  const submitQuiz = async () => {
    if (!quiz || !userId) {
      Alert.alert(t('commonOk'), t('quizUserNotAuth'));
      return;
    }

    try {
      setSubmitting(true);
      const localScore = calculateScore();
      const payload: AttemptAnswer[] = quiz.questions.flatMap((question): AttemptAnswer[] => {
        const selectedIds = selectedAnswers[question.id] || [];
        if (!selectedIds.length) {
          return [{ questionId: question.id, answerId: null }];
        }
        return selectedIds.map((answerId) => ({ questionId: question.id, answerId }));
      });

      const result = await submitAttemptByUserId(Number(quiz.id), userId, payload);
      
      setScore(result.score ?? localScore);
      setShowResult(true);
    } catch (err: any) {
      const message = err?.message || t('quizSubmitFailed');
      if (message.includes('already completed')) {
        const status = await getAttemptStatusByUserId(Number(quiz.id), userId);
        if (status.completed) {
          setAlreadyCompleted(true);
          setScore(status.score || 0);
          setShowResult(true);
          return;
        }
      }
      Alert.alert(t('commonOk'), message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleRetry = () => {
    setCurrentQuestionIndex(0);
    setSelectedAnswers({});
    setShowResult(false);
    setScore(0);
  };

  const handleComplete = async () => {
    const percentage = Math.round((score / quiz!.questions.length) * 100);
    const passed = percentage >= 70;
    
    if (passed) {
      if (userId && lessonId) {
        try {
          await markLessonCompletedByUserId(lessonId, userId);
        } catch (error) {
          console.error('Failed to persist lesson completion:', error);
        }
      }

      // Lesson is completed only if quiz is passed
      navigation.navigate(ROUTES.LESSON, {
        courseId,
        moduleId,
        lessonId,
        quizCompleted: true,
        quizPassed: true,
        quizScore: score,
      });
    } else {
      // If failed, just return to lesson without marking as complete
      navigation.navigate(ROUTES.LESSON, {
        courseId,
        moduleId,
        lessonId,
        quizCompleted: true,
        quizPassed: false,
        quizScore: score,
      });
    }
  };

  const percentage = Math.round((score / quiz!.questions.length) * 100);
  const passed = percentage >= 70;
  const currentIsMultiSelect = currentQuestion ? isMultiSelectQuestion(currentQuestion) : false;

  if (showResult) {
    return (
      <SafeAreaView style={styles.container}>
        <ScrollView contentContainerStyle={styles.resultContainer}>
          <View style={[styles.resultCard, passed ? styles.passedCard : styles.failedCard]}>
            <Text style={styles.resultTitle}>
              {alreadyCompleted ? t('quizAlreadyCompleted') : passed ? t('quizCongrats') : t('quizTryAgain')}
            </Text>
            <View style={styles.scoreDisplay}>
              <Text style={styles.scoreLabel}>
                {score} of {quiz!.questions.length}
              </Text>
              <Text style={styles.scoreValue}>{percentage}%</Text>
            </View>

            {passed && (
              <View style={styles.passedMessage}>
                <Text style={styles.passedText}>{t('quizPassed')}</Text>
              </View>
            )}

            <View style={styles.resultActions}>
              {!passed && !alreadyCompleted && (
                <TouchableOpacity
                  style={styles.retryButton}
                  onPress={handleRetry}
                  activeOpacity={0.8}
                >
                  <Ionicons name="refresh" size={20} color={theme.colors.background} />
                  <Text style={styles.retryButtonText}>{t('quizRetry')}</Text>
                </TouchableOpacity>
              )}

              <TouchableOpacity
                style={[styles.completeButton, !passed && styles.secondaryButton]}
                onPress={handleComplete}
                activeOpacity={0.8}
              >
                <Ionicons
                  name="arrow-forward"
                  size={20}
                  color={passed ? theme.colors.background : theme.colors.primary}
                />
                <Text style={[styles.completeButtonText, !passed && styles.secondaryButtonText]}>
                  {passed ? t('quizFinish') : t('quizGoBack')}
                </Text>
              </TouchableOpacity>
            </View>
          </View>

        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.progressBar}>
          <View
            style={[
              styles.progressFill,
              { width: `${((currentQuestionIndex + 1) / quiz!.questions.length) * 100}%` },
            ]}
          />
        </View>

        <View style={styles.questionCard}>
          <View style={styles.questionHeader}>
            <Text style={styles.questionNumber}>
              {t('quizQuestionLabel').replace('{number}', String(currentQuestionIndex + 1))}
            </Text>
            <Text style={styles.questionTotal}>
              {t('quizOfTotal').replace('{total}', String(quiz!.questions.length))}
            </Text>
          </View>

          <Text style={styles.questionText}>{currentQuestion?.text || t('quizNotFound')}</Text>

          {currentIsMultiSelect && (
            <Text style={styles.multiHint}>Môžeš vybrať viac odpovedí</Text>
          )}

          <View style={styles.optionsContainer}>
            {currentQuestionAnswers.length > 0 ? currentQuestionAnswers.map((answer) => {
              const answerId = Number((answer as any)?.id);
              if (!Number.isFinite(answerId)) return null;
              const isSelected = currentQuestion ? (selectedAnswers[currentQuestion.id] || []).includes(answerId) : false;
              return (
                <TouchableOpacity
                  key={String(answerId)}
                  style={[styles.option, isSelected && styles.selectedOption]}
                  onPress={() => handleSelectAnswer(answerId)}
                  activeOpacity={0.7}
                >
                  <View
                    style={[
                      currentIsMultiSelect ? styles.optionCheckbox : styles.optionRadio,
                      isSelected && (currentIsMultiSelect ? styles.selectedCheckbox : styles.selectedRadio),
                    ]}
                  >
                    {isSelected && (
                      currentIsMultiSelect ? (
                        <Ionicons name="checkmark" size={14} color={theme.colors.primary} />
                      ) : (
                        <View style={styles.radioDot} />
                      )
                    )}
                  </View>
                  <Text
                    style={[
                      styles.optionText,
                      isSelected && styles.selectedOptionText,
                    ]}
                  >
                    {String((answer as any)?.text ?? '')}
                  </Text>
                </TouchableOpacity>
              );
            }) : (
              <View style={styles.emptyAnswersContainer}>
                <Text style={styles.emptyAnswersText}>{t('quizNotFound')}</Text>
              </View>
            )}
          </View>
        </View>

        <TouchableOpacity
          style={[styles.nextButton, submitting && styles.nextButtonDisabled]}
          onPress={handleNext}
          disabled={submitting}
          activeOpacity={0.8}
        >
          {submitting ? (
            <ActivityIndicator size="small" color={theme.colors.background} />
          ) : (
            <>
              <Text style={styles.nextButtonText}>
                {currentQuestionIndex === quiz!.questions.length - 1 ? t('quizFinish') : t('quizNext')}
              </Text>
              <Ionicons name="arrow-forward" size={20} color={theme.colors.background} />
            </>
          )}
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: theme.colors.background,
    padding: theme.spacing.xl,
  },
  loadingText: {
    marginTop: theme.spacing.md,
    fontSize: theme.typography.body.fontSize,
    color: theme.colors.textSecondary,
  },
  emptyText: {
    fontSize: theme.typography.h3.fontSize,
    color: theme.colors.textSecondary,
    textAlign: 'center',
    marginBottom: theme.spacing.lg,
  },
  emptyAnswersContainer: {
    paddingVertical: theme.spacing.lg,
    alignItems: 'center',
  },
  emptyAnswersText: {
    ...theme.typography.body,
    color: theme.colors.textSecondary,
    textAlign: 'center',
  },
  backButton: {
    backgroundColor: theme.colors.primary,
    paddingVertical: theme.spacing.md,
    paddingHorizontal: theme.spacing.xl,
    borderRadius: theme.borderRadius.md,
  },
  backButtonText: {
    color: theme.colors.surface,
    fontSize: theme.typography.button.fontSize,
    fontWeight: '600',
  },
  scrollContent: {
    padding: theme.spacing.lg,
    paddingBottom: theme.spacing.xl,
  },
  progressBar: {
    height: 6,
    backgroundColor: theme.colors.border,
    borderRadius: theme.borderRadius.round,
    marginBottom: theme.spacing.xl,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: theme.colors.primary,
  },
  questionCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.lg,
    marginBottom: theme.spacing.xl,
    ...theme.shadows.md,
  },
  questionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.lg,
  },
  questionNumber: {
    fontSize: theme.typography.body.fontSize,
    fontWeight: '600',
    color: theme.colors.primary,
  },
  questionTotal: {
    fontSize: theme.typography.caption.fontSize,
    color: theme.colors.textSecondary,
  },
  questionText: {
    fontSize: theme.typography.h3.fontSize,
    fontWeight: '600',
    color: theme.colors.textPrimary,
    marginBottom: theme.spacing.lg,
    lineHeight: 28,
  },
  optionsContainer: {
    gap: theme.spacing.md,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.background,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    borderWidth: 2,
    borderColor: theme.colors.border,
  },
  selectedOption: {
    borderColor: theme.colors.primary,
    backgroundColor: `${theme.colors.primary}10`,
  },
  optionRadio: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: theme.colors.border,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: theme.spacing.md,
  },
  selectedRadio: {
    borderColor: theme.colors.primary,
  },
  optionCheckbox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: theme.colors.border,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: theme.spacing.md,
  },
  selectedCheckbox: {
    borderColor: theme.colors.primary,
    backgroundColor: `${theme.colors.primary}10`,
  },
  radioDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: theme.colors.primary,
  },
  multiHint: {
    fontSize: theme.typography.caption.fontSize,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.md,
  },
  optionText: {
    fontSize: theme.typography.body.fontSize,
    color: theme.colors.textSecondary,
    flex: 1,
    lineHeight: 20,
  },
  selectedOptionText: {
    color: theme.colors.textPrimary,
    fontWeight: '500',
  },
  nextButton: {
    backgroundColor: theme.colors.primary,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.sm,
    ...theme.shadows.md,
  },
  nextButtonDisabled: {
    opacity: 0.7,
  },
  nextButtonText: {
    fontSize: theme.typography.body.fontSize,
    fontWeight: '600',
    color: theme.colors.background,
  },
  // Result styles
  resultContainer: {
    padding: theme.spacing.lg,
  },
  resultCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.xl,
    alignItems: 'center',
    marginBottom: theme.spacing.xl,
    ...theme.shadows.md,
  },
  passedCard: {
    borderWidth: 2,
    borderColor: theme.colors.primary,
  },
  failedCard: {
    borderWidth: 2,
    borderColor: '#FF6B6B',
  },
  resultTitle: {
    fontSize: theme.typography.h2.fontSize,
    fontWeight: '700',
    color: theme.colors.textPrimary,
    marginBottom: theme.spacing.md,
  },
  scoreDisplay: {
    alignItems: 'center',
    marginBottom: theme.spacing.xl,
  },
  scoreValue: {
    fontSize: theme.typography.body.fontSize,
    color: theme.colors.textSecondary,
    marginTop: theme.spacing.sm,
  },
  scoreLabel: {
    fontSize: 48,
    fontWeight: '700',
    color: theme.colors.primary,
  },
  passedMessage: {
    alignItems: 'center',
    marginBottom: theme.spacing.lg,
  },
  passedText: {
    fontSize: theme.typography.body.fontSize,
    color: theme.colors.primary,
    marginTop: theme.spacing.sm,
    fontWeight: '600',
  },
  resultActions: {
    width: '100%',
    gap: theme.spacing.md,
  },
  retryButton: {
    backgroundColor: theme.colors.primary,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.sm,
  },
  retryButtonText: {
    fontSize: theme.typography.body.fontSize,
    fontWeight: '600',
    color: theme.colors.background,
  },
  completeButton: {
    backgroundColor: theme.colors.primary,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.sm,
  },
  secondaryButton: {
    backgroundColor: 'transparent',
    borderWidth: 2,
    borderColor: theme.colors.primary,
  },
  completeButtonText: {
    fontSize: theme.typography.body.fontSize,
    fontWeight: '600',
    color: theme.colors.background,
  },
  secondaryButtonText: {
    color: theme.colors.primary,
  },
  questionIndicator: {
    paddingRight: theme.spacing.lg,
  },
  indicatorText: {
    fontSize: theme.typography.body.fontSize,
    color: theme.colors.textSecondary,
    fontWeight: '600',
  },
});
