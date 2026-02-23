import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  TouchableOpacity,
  Alert,
  Dimensions,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { theme } from 'src/styles/theme';
import { getQuiz } from 'src/store/quizzes';
import { Quiz } from 'src/types/Quiz';

type QuizScreenProps = {
  navigation: any;
  route: any;
};

export default function QuizScreen({ navigation, route }: QuizScreenProps) {
  const { quizId, lessonId, courseId, moduleId } = route.params;
  const [quiz, setQuiz] = React.useState<Quiz | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [currentQuestionIndex, setCurrentQuestionIndex] = React.useState(0);
  const [selectedAnswers, setSelectedAnswers] = React.useState<{ [key: number]: number }>({});
  const [showResult, setShowResult] = React.useState(false);
  const [score, setScore] = React.useState(0);

  React.useEffect(() => {
    const loadQuiz = async () => {
      try {
        setLoading(true);
        const data = await getQuiz(quizId);
        console.log('📝 Quiz loaded:', data);
        setQuiz(data);
      } catch (err) {
        console.error('Error loading quiz:', err);
        Alert.alert('Error', 'Failed to load quiz');
      } finally {
        setLoading(false);
      }
    };
    loadQuiz();
  }, [quizId]);

  // useLayoutEffect must come before all returns
  React.useLayoutEffect(() => {
    if (quiz) {
      navigation.setOptions({
        title: quiz.title || 'Quiz',
        headerRight: () => (
          <View style={styles.questionIndicator}>
            <Text style={styles.indicatorText}>
              {showResult ? '✓' : currentQuestionIndex + 1} / {quiz.questions.length}
            </Text>
          </View>
        ),
      });
    }
  }, [navigation, currentQuestionIndex, showResult, quiz]);

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
        <Text style={styles.loadingText}>Loading quiz...</Text>
      </View>
    );
  }

  if (!quiz || !quiz.questions || quiz.questions.length === 0) {
    return (
      <View style={styles.centerContainer}>
        <Text style={styles.emptyIcon}>📝</Text>
        <Text style={styles.emptyText}>Quiz not found or has no questions</Text>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <Text style={styles.backButtonText}>Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const currentQuestion = quiz.questions[currentQuestionIndex];

  const handleSelectAnswer = (answerId: number) => {
    setSelectedAnswers({
      ...selectedAnswers,
      [currentQuestion.id]: answerId,
    });
  };

  const handleNext = () => {
    if (!selectedAnswers[currentQuestion.id]) {
      Alert.alert('Attention', 'Please select an answer');
      return;
    }

    if (currentQuestionIndex < quiz.questions.length - 1) {
      setCurrentQuestionIndex(currentQuestionIndex + 1);
    } else {
      calculateScore();
    }
  };

  const calculateScore = () => {
    let correct = 0;
    quiz!.questions.forEach((question) => {
      const selectedAnswerId = selectedAnswers[question.id];
      const selectedAnswer = question.answers.find(ans => ans.id === selectedAnswerId);
      if (selectedAnswer?.is_correct) {
        correct++;
      }
    });
    setScore(correct);
    setShowResult(true);
  };

  const handleRetry = () => {
    setCurrentQuestionIndex(0);
    setSelectedAnswers({});
    setShowResult(false);
    setScore(0);
  };

  const handleComplete = () => {
    const percentage = Math.round((score / quiz!.questions.length) * 100);
    const passed = percentage >= 70;
    
    if (passed) {
      // Lesson is completed only if quiz is passed
      navigation.navigate('Lesson', {
        courseId,
        moduleId,
        lessonId,
        quizCompleted: true,
        quizPassed: true,
        quizScore: score,
      });
    } else {
      // If failed, just return to lesson without marking as complete
      navigation.navigate('Lesson', {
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

  if (showResult) {
    return (
      <SafeAreaView style={styles.container}>
        <ScrollView contentContainerStyle={styles.resultContainer}>
          <View style={[styles.resultCard, passed ? styles.passedCard : styles.failedCard]}>
            <Text style={styles.resultIcon}>{passed ? '🎉' : '📚'}</Text>
            <Text style={styles.resultTitle}>
              {passed ? 'Congratulations!' : 'Try again'}
            </Text>
            <View style={styles.scoreDisplay}>
              <Text style={styles.scoreValue}>{percentage}%</Text>
              <Text style={styles.scoreLabel}>
                {score} of {quiz!.questions.length} correct answers
              </Text>
            </View>

            {passed && (
              <View style={styles.passedMessage}>
                <Text style={styles.passedText}>You passed the quiz!</Text>
              </View>
            )}

            {!passed && (
              <View style={styles.failedMessage}>
                <Ionicons name="alert-circle" size={32} color="#FF6B6B" />
                <Text style={styles.failedText}>
                  You need 70% to pass
                </Text>
              </View>
            )}

            <View style={styles.resultActions}>
              {!passed && (
                <TouchableOpacity
                  style={styles.retryButton}
                  onPress={handleRetry}
                  activeOpacity={0.8}
                >
                  <Ionicons name="refresh" size={20} color={theme.colors.background} />
                  <Text style={styles.retryButtonText}>Try again</Text>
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
                  {passed ? 'Finish' : 'Go back'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {!passed && (
            <View style={styles.reviewSection}>
              <Text style={styles.reviewTitle}>Answer review</Text>
              {quiz!.questions.map((question, index) => {
                const selectedAnswerId = selectedAnswers[question.id];
                const selectedAnswer = question.answers.find(ans => ans.id === selectedAnswerId);
                const isCorrect = selectedAnswer?.is_correct;

                return (
                  <View key={question.id} style={styles.reviewItem}>
                    <View style={[styles.reviewNumber, isCorrect ? styles.correctReview : styles.incorrectReview]}>
                      <Text style={styles.reviewNumberText}>
                        {isCorrect ? '✓' : '✗'}
                      </Text>
                    </View>
                    <View style={styles.reviewContent}>
                      <Text style={styles.reviewQuestion}>
                        {index + 1}. {question.text}
                      </Text>
                      <Text style={[styles.reviewAnswer, isCorrect ? styles.correctAnswer : styles.incorrectAnswer]}>
                        Your answer: {selectedAnswer?.text}
                      </Text>
                      {!isCorrect && (
                        <Text style={styles.correctAnswerHint}>
                          Correct answer: {question.answers.find(ans => ans.is_correct)?.text}
                        </Text>
                      )}
                    </View>
                  </View>
                );
              })}
            </View>
          )}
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
            <Text style={styles.questionNumber}>Question {currentQuestionIndex + 1}</Text>
            <Text style={styles.questionTotal}>of {quiz!.questions.length}</Text>
          </View>

          <Text style={styles.questionText}>{currentQuestion.text}</Text>

          <View style={styles.optionsContainer}>
            {currentQuestion.answers.map((answer) => {
              const isSelected = selectedAnswers[currentQuestion.id] === answer.id;
              return (
                <TouchableOpacity
                  key={answer.id}
                  style={[styles.option, isSelected && styles.selectedOption]}
                  onPress={() => handleSelectAnswer(answer.id)}
                  activeOpacity={0.7}
                >
                  <View style={[styles.optionRadio, isSelected && styles.selectedRadio]}>
                    {isSelected && (
                      <View style={styles.radioDot} />
                    )}
                  </View>
                  <Text
                    style={[
                      styles.optionText,
                      isSelected && styles.selectedOptionText,
                    ]}
                  >
                    {answer.text}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        <TouchableOpacity
          style={styles.nextButton}
          onPress={handleNext}
          activeOpacity={0.8}
        >
          <Text style={styles.nextButtonText}>
            {currentQuestionIndex === quiz!.questions.length - 1 ? 'Finish' : 'Next'}
          </Text>
          <Ionicons name="arrow-forward" size={20} color={theme.colors.background} />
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
  emptyIcon: {
    fontSize: 64,
    marginBottom: theme.spacing.md,
  },
  emptyText: {
    fontSize: theme.typography.h3.fontSize,
    color: theme.colors.textSecondary,
    textAlign: 'center',
    marginBottom: theme.spacing.lg,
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
  radioDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: theme.colors.primary,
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
  resultIcon: {
    fontSize: 64,
    marginBottom: theme.spacing.lg,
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
    fontSize: 48,
    fontWeight: '700',
    color: theme.colors.primary,
  },
  scoreLabel: {
    fontSize: theme.typography.body.fontSize,
    color: theme.colors.textSecondary,
    marginTop: theme.spacing.sm,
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
  failedMessage: {
    alignItems: 'center',
    marginBottom: theme.spacing.lg,
  },
  failedText: {
    fontSize: theme.typography.body.fontSize,
    color: '#FF6B6B',
    marginTop: theme.spacing.sm,
    fontWeight: '600',
    textAlign: 'center',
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
  reviewSection: {
    marginTop: theme.spacing.lg,
  },
  reviewTitle: {
    fontSize: theme.typography.h3.fontSize,
    fontWeight: '600',
    color: theme.colors.textPrimary,
    marginBottom: theme.spacing.md,
  },
  reviewItem: {
    flexDirection: 'row',
    marginBottom: theme.spacing.lg,
    alignItems: 'flex-start',
  },
  reviewNumber: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: theme.spacing.md,
  },
  correctReview: {
    backgroundColor: `${theme.colors.primary}30`,
  },
  incorrectReview: {
    backgroundColor: '#FF6B6B30',
  },
  reviewNumberText: {
    fontSize: 18,
    fontWeight: '700',
    color: theme.colors.primary,
  },
  reviewContent: {
    flex: 1,
  },
  reviewQuestion: {
    fontSize: theme.typography.body.fontSize,
    fontWeight: '600',
    color: theme.colors.textPrimary,
    marginBottom: theme.spacing.sm,
  },
  reviewAnswer: {
    fontSize: theme.typography.bodySmall.fontSize,
    marginBottom: theme.spacing.xs,
  },
  correctAnswer: {
    color: theme.colors.primary,
  },
  incorrectAnswer: {
    color: '#FF6B6B',
  },
  correctAnswerHint: {
    fontSize: theme.typography.caption.fontSize,
    color: theme.colors.primary,
    fontStyle: 'italic',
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
