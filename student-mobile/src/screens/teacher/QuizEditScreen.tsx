import React from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView, Alert, Platform, Animated, ActivityIndicator } from 'react-native';
import { getQuiz, updateQuiz, deleteQuiz, addQuestion, patchQuestion, removeQuestion, addAnswer, patchAnswer } from 'src/store/quizzes';
import { Quiz, Question, Answer } from 'src/types/Quiz';
import { theme } from 'src/styles/theme';
import { useResponsive, getResponsiveContainerStyle } from 'src/styles/responsive';

// Simple debounce for auto-save
const useDebounce = (value: any, delay: number) => {
  const [debouncedValue, setDebouncedValue] = React.useState(value);

  React.useEffect(() => {
    const handler = setTimeout(() => setDebouncedValue(value), delay);
    return () => clearTimeout(handler);
  }, [value, delay]);

  return debouncedValue;
};

export default function QuizEditScreen({ route, navigation }: any) {
  const { quizId } = route.params;
  const [quiz, setQuiz] = React.useState<Quiz | null>(null);
  const [isSaving, setIsSaving] = React.useState(false);
  const [saveStatus, setSaveStatus] = React.useState<'idle' | 'saved' | 'error'>('idle');
  const scaleAnim = React.useRef(new Animated.Value(1)).current;
  const opacityAnim = React.useRef(new Animated.Value(1)).current;
  const debouncedQuiz = useDebounce(quiz, 800); // Auto-save on changes
  const responsive = useResponsive();

  const invalidQuestionNumbers = React.useMemo(() => {
    if (!quiz) return [] as number[];
    return quiz.questions
      .map((question, index) => ({ question, number: index + 1 }))
      .filter(({ question }) => !(question.answers || []).some((answer) => answer.is_correct))
      .map(({ number }) => number);
  }, [quiz]);

  const loadQuiz = React.useCallback(async () => {
    const data = await getQuiz(quizId);
    setQuiz(data);
  }, [quizId]);

  React.useEffect(() => {
    loadQuiz();
  }, [loadQuiz]);

  // Auto-save questions on changes
  React.useEffect(() => {
    if (!debouncedQuiz || !quiz) return;
    
    // Compare original quiz with debounced version
    const hasChanges = debouncedQuiz.questions.some((q: Question, idx: number) => {
      const origQ = quiz.questions[idx];
      return origQ && q.text !== origQ.text;
    });

    if (hasChanges) {
      // Synchronize questions on server
      debouncedQuiz.questions.forEach((q: Question, idx: number) => {
        const origQ = quiz.questions[idx];
        if (origQ && q.text !== origQ.text) {
          patchQuestion(q.id, q.text).catch(() => {});
        }
      });
    }
  }, [debouncedQuiz]);

  const handleSaveTitle = async () => {
    if (invalidQuestionNumbers.length > 0) {
      Alert.alert(
        'Validation error',
        `Each question must have at least one correct answer. Check question(s): ${invalidQuestionNumbers.join(', ')}`
      );
      return;
    }

    try {
      setIsSaving(true);
      setSaveStatus('idle');
      // Always persist the fixed title "Quiz"
      await updateQuiz(quizId, 'Quiz');
      setSaveStatus('saved');
      
      if (Platform.OS === 'web') {
        // Skip alert on web
      } else {
        Alert.alert('✓ Saved', 'Quiz title updated successfully');
      }
      
      // Reset status after 2 seconds
      setTimeout(() => setSaveStatus('idle'), 2000);
    } catch (error) {
      setSaveStatus('error');
      Alert.alert('Error', 'Failed to save quiz title');
      setTimeout(() => setSaveStatus('idle'), 2000);
    } finally {
      setIsSaving(false);
    }
  };

  const handleAddQuestion = async () => {
    const created = await addQuestion(quizId, '');
    await Promise.all([
      addAnswer(created.id, '', false),
      addAnswer(created.id, '', false),
      addAnswer(created.id, '', false),
      addAnswer(created.id, '', false),
    ]);
    await loadQuiz();
  };

  const handleUpdateQuestion = async (questionId: number, text: string) => {
    // Update UI immediately
    setQuiz(prev => prev ? {
      ...prev,
      questions: prev.questions.map(q => q.id === questionId ? { ...q, text } : q)
    } : null);
    // Persist to server asynchronously (fire-and-forget)
    patchQuestion(questionId, text).catch(() => {});
  };

  const handleDeleteQuestion = async (questionId: number) => {
    if (Platform.OS === 'web') {
      if (window.confirm('Delete this question?')) {
        await removeQuestion(questionId);
        await loadQuiz();
      }
    } else {
      Alert.alert('Confirm', 'Delete this question?', [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            await removeQuestion(questionId);
            await loadQuiz();
          }
        }
      ]);
    }
  };

  const handleUpdateAnswer = async (answer: Answer, updates: Partial<Answer>) => {
    setQuiz(prev => prev ? {
      ...prev,
      questions: prev.questions.map(q => ({
        ...q,
        answers: q.answers.map(a => a.id === answer.id ? { ...a, ...updates } : a)
      }))
    } : null);
    await patchAnswer(answer.id, updates);
  };

  const handleDeleteQuiz = async () => {
    if (Platform.OS === 'web') {
      if (window.confirm('Delete this entire quiz?')) {
        await deleteQuiz(quizId);
        navigation.goBack();
      }
    } else {
      Alert.alert('Confirm', 'Delete this entire quiz?', [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            await deleteQuiz(quizId);
            navigation.goBack();
          }
        }
      ]);
    }
  };

  // Animate when save status changes
  React.useEffect(() => {
    Animated.sequence([
      Animated.parallel([
        Animated.timing(scaleAnim, { toValue: 0.85, duration: 100, useNativeDriver: true }),
        Animated.timing(opacityAnim, { toValue: 0.6, duration: 100, useNativeDriver: true }),
      ]),
      Animated.parallel([
        Animated.spring(scaleAnim, { toValue: 1, friction: 3, useNativeDriver: true }),
        Animated.timing(opacityAnim, { toValue: 1, duration: 200, useNativeDriver: true }),
      ]),
    ]).start();
  }, [saveStatus]);

  const getSaveButtonContent = () => {
    if (isSaving) return <ActivityIndicator size="small" color={theme.colors.text} />;
    return <Text style={styles.primaryBtnText}>Save</Text>;
  };

  const getSaveBgColor = () => theme.colors.primary;

  if (!quiz) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
        <Text style={styles.loadingText}>Loading quiz...</Text>
      </View>
    );
  }

  return (
    <ScrollView 
      style={styles.scrollView}
      contentContainerStyle={[styles.container, getResponsiveContainerStyle(responsive) as any]}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.pageHeader}>
        <View style={styles.pageHeaderTop}>
          <View style={styles.pageHeaderText}>
            <Text style={styles.pageTitle}>Quiz</Text>
            <Text style={styles.pageSubtitle}>Questions and answers without changing the quiz title.</Text>
          </View>
          <View style={styles.pageHeaderActions}>
            <TouchableOpacity 
              onPress={handleSaveTitle}
              disabled={isSaving || invalidQuestionNumbers.length > 0}
              activeOpacity={0.8}
              style={[styles.saveBtnPrimary, { backgroundColor: getSaveBgColor(), opacity: opacityAnim }]}
            >
              {getSaveButtonContent()}
            </TouchableOpacity>
            <TouchableOpacity 
              onPress={handleDeleteQuiz}
              style={styles.destructiveGhost}
              activeOpacity={0.8}
            >
              <Text style={styles.destructiveGhostText}>Delete</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.statPill}>
            <Text style={styles.statValue}>{quiz.questions.length}</Text>
            <Text style={styles.statLabel}>Questions</Text>
          </View>
          <View style={styles.statPill}>
            <Text style={styles.statValue}>{quiz.questions.reduce((sum, q) => sum + (q.answers?.length || 0), 0)}</Text>
            <Text style={styles.statLabel}>Answers</Text>
          </View>
        </View>
      </View>

      <View style={styles.sectionCard}>
        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.sectionTitle}>Questions</Text>
            <Text style={styles.sectionSubtitle}>Add, edit and mark correct answers</Text>
          </View>
          <TouchableOpacity style={styles.addBtn} onPress={handleAddQuestion}>
            <Text style={styles.addBtnIcon}>＋</Text>
            <Text style={styles.addBtnText}>Add Question</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.questionsGrid}>
          {quiz.questions.map((question, qIdx) => (
            <View
              key={question.id}
              style={[
                styles.questionCard,
                invalidQuestionNumbers.includes(qIdx + 1) && styles.questionCardInvalid,
              ]}
            >
              <View style={styles.questionHeader}>
                <View style={styles.questionBadge}>
                  <Text style={styles.questionBadgeText}>{qIdx + 1}</Text>
                </View>
                <Text style={styles.questionLabel}>Question {qIdx + 1}</Text>
                <TouchableOpacity 
                  onPress={() => handleDeleteQuestion(question.id)}
                  style={styles.deleteBtn}
                >
                  <Text style={styles.deleteBtnText}>✕</Text>
                </TouchableOpacity>
              </View>

              <TextInput
                style={styles.questionInput}
                value={question.text}
                onChangeText={(text) => handleUpdateQuestion(question.id, text)}
                placeholder="Enter question text..."
                placeholderTextColor={theme.colors.textTertiary}
                multiline
              />

              <View style={styles.answersSection}>
                <Text style={styles.answersLabel}>Answer Options</Text>
                {question.answers.map((answer, aIdx) => (
                  <View key={answer.id} style={styles.answerRow}>
                    <View style={styles.answerNumberBadge}>
                      <Text style={styles.answerNumberText}>{aIdx + 1}</Text>
                    </View>
                    <TextInput
                      style={styles.answerInput}
                      value={answer.text}
                      onChangeText={(text) => handleUpdateAnswer(answer, { text })}
                      placeholder="Answer text..."
                      placeholderTextColor={theme.colors.textTertiary}
                    />
                    <TouchableOpacity
                      style={[styles.correctBtn, answer.is_correct && styles.correctBtnActive]}
                      onPress={() => handleUpdateAnswer(answer, { is_correct: !answer.is_correct })}
                    >
                      <Text style={[styles.correctBtnText, answer.is_correct && styles.correctBtnTextActive]}>
                        ✓
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity 
                      disabled={true}
                      style={[styles.deleteAnswerBtn, { opacity: 0.3 }]}
                    >
                      <Text style={styles.deleteAnswerText}>✕</Text>
                    </TouchableOpacity>
                  </View>
                ))}

                {/* Adding answers is hidden - always 4 */}
              </View>

              {invalidQuestionNumbers.includes(qIdx + 1) && (
                <Text style={styles.validationHint}>Select at least one correct answer.</Text>
              )}
            </View>
          ))}

          {quiz.questions.length === 0 && (
            <View style={styles.emptyState}>
              <Text style={styles.emptyIcon}>📝</Text>
              <Text style={styles.emptyText}>No questions yet</Text>
              <Text style={styles.emptySubtext}>Tap "Add Question" to create your first question</Text>
            </View>
          )}
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create<any>({
  scrollView: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  container: {
    padding: theme.spacing.xl,
    gap: theme.spacing.lg,
    backgroundColor: theme.colors.background,
    minHeight: '100%',
  },
  pageHeader: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.xl,
    ...theme.shadows.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    gap: theme.spacing.md,
  },
  pageHeaderTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: theme.spacing.md,
  },
  pageHeaderText: {
    flex: 1,
    gap: theme.spacing.xs,
  },
  pageTitle: {
    ...theme.typography.h2,
    color: theme.colors.textPrimary,
  },
  pageSubtitle: {
    ...theme.typography.body,
    color: theme.colors.textSecondary,
  },
  pageHeaderActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: theme.spacing.sm,
    flexWrap: 'wrap',
  },
  saveBtnPrimary: {
    paddingHorizontal: theme.spacing.xl,
    paddingVertical: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
    ...theme.shadows.md,
    minWidth: 150,
    backgroundColor: theme.colors.primary,
  },
  primaryBtnText: {
    ...theme.typography.button,
    color: '#0A0A0A',
    fontWeight: '700',
  },
  destructiveGhost: {
    paddingHorizontal: theme.spacing.xl,
    paddingVertical: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.error,
    minWidth: 150,
    ...theme.shadows.md,
  },
  destructiveGhostText: {
    ...theme.typography.button,
    color: theme.colors.surface,
    fontWeight: '700',
  },
  statsRow: {
    flexDirection: 'row',
    gap: theme.spacing.md,
    flexWrap: 'wrap',
  },
  statPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    paddingVertical: theme.spacing.sm,
    paddingHorizontal: theme.spacing.lg,
    backgroundColor: theme.colors.primaryLight,
    borderRadius: theme.borderRadius.lg,
  },
  statValue: {
    ...theme.typography.h4,
    color: theme.colors.primary,
    fontWeight: '700',
  },
  statLabel: {
    ...theme.typography.caption,
    color: theme.colors.textSecondary,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: theme.spacing.xl,
    backgroundColor: theme.colors.background,
  },
  loadingText: {
    ...theme.typography.body,
    color: theme.colors.textSecondary,
    marginTop: theme.spacing.md,
  },
  sectionCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.xl,
    gap: theme.spacing.lg,
    ...theme.shadows.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  questionsSection: {
    flex: 1,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.md,
  },
  sectionTitle: {
    ...theme.typography.h3,
    color: theme.colors.textPrimary,
  },
  sectionSubtitle: {
    ...theme.typography.body,
    color: theme.colors.textSecondary,
    marginTop: theme.spacing.xs,
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.primary,
    paddingVertical: theme.spacing.md,
    paddingHorizontal: theme.spacing.xl,
    borderRadius: theme.borderRadius.md,
    gap: theme.spacing.xs,
    ...theme.shadows.sm,
  },
  addBtnIcon: {
    fontSize: 22,
    color: theme.colors.surface,
    fontWeight: '600',
  },
  addBtnText: {
    ...theme.typography.button,
    color: theme.colors.surface,
    fontWeight: '700',
  },
  questionsGrid: {
    gap: theme.spacing.lg,
  },
  questionCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.xl,
    ...theme.shadows.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  questionCardInvalid: {
    borderColor: theme.colors.error,
  },
  validationHint: {
    ...theme.typography.caption,
    color: theme.colors.error,
    marginTop: theme.spacing.sm,
    fontWeight: '600',
  },
  questionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.md,
  },
  questionBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: theme.colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  questionBadgeText: {
    ...theme.typography.caption,
    color: theme.colors.surface,
    fontWeight: '600',
  },
  questionLabel: {
    ...theme.typography.h4,
    color: theme.colors.textPrimary,
    flex: 1,
  },
  deleteBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: theme.colors.errorLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  deleteBtnText: {
    fontSize: 18,
    color: theme.colors.error,
    fontWeight: '600',
  },
  questionInput: {
    ...theme.typography.body,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.lg,
    backgroundColor: theme.colors.background,
    color: theme.colors.textPrimary,
    minHeight: 96,
    textAlignVertical: 'top',
  },
  answersSection: {
    marginTop: theme.spacing.lg,
    gap: theme.spacing.sm,
  },
  answersLabel: {
    ...theme.typography.caption,
    color: theme.colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: theme.spacing.xs,
  },
  answerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  answerNumberBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: theme.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  answerNumberText: {
    ...theme.typography.button,
    color: theme.colors.surface,
    fontWeight: '700',
  },
  answerInput: {
    ...theme.typography.body,
    flex: 1,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    backgroundColor: theme.colors.background,
    color: theme.colors.textPrimary,
  },
  correctBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 2,
    borderColor: theme.colors.success,
    backgroundColor: theme.colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    ...theme.shadows.md,
  },
  correctBtnActive: {
    backgroundColor: theme.colors.success,
    borderColor: theme.colors.success,
  },
  correctBtnText: {
    color: theme.colors.success,
    fontSize: 22,
    fontWeight: 'bold',
  },
  correctBtnTextActive: {
    color: theme.colors.surface,
  },
  deleteAnswerBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: theme.colors.error,
    alignItems: 'center',
    justifyContent: 'center',
    ...theme.shadows.md,
  },
  deleteAnswerText: {
    fontSize: 22,
    color: theme.colors.surface,
    fontWeight: '700',
  },
  addAnswerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.primaryLight,
    borderRadius: theme.borderRadius.md,
    paddingVertical: theme.spacing.md,
    gap: theme.spacing.xs,
    marginTop: theme.spacing.sm,
  },
  addAnswerBtnIcon: {
    fontSize: 20,
    color: theme.colors.primary,
    fontWeight: '600',
  },
  addAnswerBtnText: {
    ...theme.typography.button,
    color: theme.colors.primary,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: theme.spacing.xxxl,
    paddingHorizontal: theme.spacing.xl,
  },
  emptyIcon: {
    fontSize: 64,
    marginBottom: theme.spacing.md,
  },
  emptyText: {
    ...theme.typography.h4,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.xs,
  },
  emptySubtext: {
    ...theme.typography.body,
    color: theme.colors.textTertiary,
    textAlign: 'center',
  },
});
