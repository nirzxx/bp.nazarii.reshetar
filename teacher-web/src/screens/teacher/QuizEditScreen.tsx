import React from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView, Alert, Platform, Animated, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { getQuiz, updateQuiz, deleteQuiz, addQuestion, patchQuestion, removeQuestion, addAnswer, patchAnswer, removeAnswer } from 'src/store/quizzes';
import { Quiz, Question, Answer } from 'src/types/Quiz';
import { theme } from 'src/styles/theme';
import { useResponsive, getResponsiveContainerStyle } from 'src/styles/responsive';
import { getApiUrl } from 'src/services/api';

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
  const [title, setTitle] = React.useState('');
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
    // Don't show/edit title — fixed as "Kvíz"
    setTitle('Kvíz');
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
        'Chyba overenia',
        `Každá otázka musí mať aspoň jednu správnu odpoveď. Skontrolujte otázku(y): ${invalidQuestionNumbers.join(', ')}`
      );
      return;
    }

    try {
      console.log('[QuizEdit] Save started', { quizId });
      setIsSaving(true);
      setSaveStatus('idle');
      // Always persist the fixed title "Kvíz"
      await updateQuiz(quizId, 'Kvíz');
      setSaveStatus('saved');
      console.log('[QuizEdit] Save success', { quizId });
      
      if (Platform.OS === 'web') {
        // Skip alert on web
      } else {
        Alert.alert('✓ Uložené', 'Názov kvízu bol úspešne aktualizovaný');
      }
      
      // Reset status after 2 seconds
      setTimeout(() => setSaveStatus('idle'), 2000);
    } catch (error) {
      setSaveStatus('error');
      console.error('[QuizEdit] Save failed', error);
      Alert.alert('Chyba', 'Nepodarilo sa uložiť názov kvízu');
      setTimeout(() => setSaveStatus('idle'), 2000);
    } finally {
      setIsSaving(false);
    }
  };

  const handleAddQuestion = async () => {
    const created = await addQuestion(quizId, '');
    if (!created?.id) {
      Alert.alert('Chyba', `Nepodarilo sa vytvoriť otázku. API: ${getApiUrl()}`);
      return;
    }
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
      if (window.confirm('Odstrániť túto otázku?')) {
        await removeQuestion(questionId);
        await loadQuiz();
      }
    } else {
      Alert.alert('Potvrdenie', 'Odstrániť túto otázku?', [
        { text: 'Zrušiť', style: 'cancel' },
        {
          text: 'Odstrániť',
          style: 'destructive',
          onPress: async () => {
            await removeQuestion(questionId);
            await loadQuiz();
          }
        }
      ]);
    }
  };

  const handleAddAnswer = async (questionId: number) => {
    await addAnswer(questionId, '', false);
    await loadQuiz();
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

  const handleDeleteAnswer = async (answerId: number) => {
    // Prevent deletion if fewer than 4 answers would remain
    const currentQuestion = quiz?.questions.find(q => 
      q.answers.some(a => a.id === answerId)
    );
    if (currentQuestion && currentQuestion.answers.length <= 4) {
      Alert.alert('Chyba', 'Aspoň 4 odpovede na otázku');
      return;
    }
    await removeAnswer(answerId);
    await loadQuiz();
  };

  const handleDeleteQuiz = async () => {
    if (Platform.OS === 'web') {
      if (window.confirm('Odstrániť celý kvíz?')) {
        await deleteQuiz(quizId);
        navigation.goBack();
      }
    } else {
      Alert.alert('Potvrdenie', 'Odstrániť celý kvíz?', [
        { text: 'Zrušiť', style: 'cancel' },
        {
          text: 'Odstrániť',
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
    return <Text style={styles.primaryBtnText}>Uložiť</Text>;
  };

  const getSaveBgColor = () => theme.colors.primary;

  if (!quiz) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
        <Text style={styles.loadingText}>Načítava sa kvíz...</Text>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={18} color={theme.colors.primary} />
          <Text style={styles.backText}>Späť</Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={handleSaveTitle}
          disabled={isSaving || invalidQuestionNumbers.length > 0}
          style={[styles.saveBtn, (isSaving || invalidQuestionNumbers.length > 0) && styles.saveBtnDisabled]}
        >
          {isSaving ? <ActivityIndicator color={theme.colors.background} size="small" /> : <Text style={styles.saveBtnText}>Uložiť</Text>}
        </TouchableOpacity>
      </View>
      <ScrollView 
        style={styles.scrollView}
        contentContainerStyle={[styles.container, getResponsiveContainerStyle(responsive) as any]}
        showsVerticalScrollIndicator={false}
      >
      <View style={styles.pageHeader}>
        <View style={styles.pageHeaderTop}>
          <View style={styles.pageHeaderText}>
            <Text style={styles.pageTitle}>Kvíz</Text>
            <Text style={styles.pageSubtitle}>Otázky a odpovede bez zmeny názvu kvízu.</Text>
          </View>
          <View style={styles.pageHeaderActions} />
        </View>

        <View style={styles.statsRow}>
          <View style={styles.statPill}>
            <Text style={styles.statValue}>{quiz.questions.length}</Text>
            <Text style={styles.statLabel}>Otázky</Text>
          </View>
          <View style={styles.statPill}>
            <Text style={styles.statValue}>{quiz.questions.reduce((sum, q) => sum + (q.answers?.length || 0), 0)}</Text>
            <Text style={styles.statLabel}>Odpovede</Text>
          </View>
        </View>
      </View>

      <View style={styles.sectionCard}>
        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.sectionTitle}>Otázky</Text>
            <Text style={styles.sectionSubtitle}>Pridávajte, upravujte a označujte správne odpovede</Text>
          </View>
          <TouchableOpacity style={styles.addBtn} onPress={handleAddQuestion}>
            <Text style={styles.addBtnIcon}>＋</Text>
            <Text style={styles.addBtnText}>Pridať otázku</Text>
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
                <Text style={styles.questionLabel}>Otázka {qIdx + 1}</Text>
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
                placeholder="Zadajte text otázky..."
                placeholderTextColor={theme.colors.textTertiary}
                multiline
              />

              <View style={styles.answersSection}>
                <Text style={styles.answersLabel}>Možnosti odpovedí</Text>
                {question.answers.map((answer, aIdx) => (
                  <View key={answer.id} style={styles.answerRow}>
                    <View style={styles.answerNumberBadge}>
                      <Text style={styles.answerNumberText}>{aIdx + 1}</Text>
                    </View>
                    <TextInput
                      style={styles.answerInput}
                      value={answer.text}
                      onChangeText={(text) => handleUpdateAnswer(answer, { text })}
                      placeholder="Text odpovede..."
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
              <Ionicons name="document-text-outline" size={44} color={theme.colors.textSecondary} style={styles.emptyIcon} />
              <Text style={styles.emptyText}>Zatiaľ nie sú žiadne otázky</Text>
              <Text style={styles.emptySubtext}>Klepnutím na „Pridať otázku“ vytvoríte prvú otázku</Text>
            </View>
          )}
        </View>
      </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create<any>({
  screen: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.md,
    backgroundColor: theme.colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    paddingVertical: theme.spacing.xs,
    paddingHorizontal: theme.spacing.sm,
  },
  backText: {
    ...theme.typography.body,
    color: theme.colors.primary,
    fontWeight: '600',
  },
  saveBtn: {
    backgroundColor: theme.colors.primary,
    borderRadius: theme.borderRadius.sm,
    paddingVertical: theme.spacing.xs,
    paddingHorizontal: theme.spacing.md,
    minWidth: 72,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtnDisabled: {
    opacity: 0.7,
  },
  saveBtnText: {
    ...theme.typography.body,
    color: theme.colors.background,
    fontWeight: '700',
  },
  scrollView: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  container: {
    padding: theme.spacing.lg,
    gap: theme.spacing.md,
    backgroundColor: theme.colors.background,
    minHeight: '100%',
  },
  pageHeader: {
    backgroundColor: theme.colors.surface,
    borderRadius: 4,
    padding: theme.spacing.lg,
    ...theme.shadows.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    gap: theme.spacing.sm,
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
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.sm,
    borderRadius: 4,
    alignItems: 'center',
    justifyContent: 'center',
    ...theme.shadows.md,
    minWidth: 120,
    backgroundColor: theme.colors.primary,
  },
  primaryBtnText: {
    ...theme.typography.button,
    color: '#0A0A0A',
    fontWeight: '700',
  },
  destructiveGhost: {
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.sm,
    borderRadius: 4,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.error,
    minWidth: 120,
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
    paddingVertical: theme.spacing.xs,
    paddingHorizontal: theme.spacing.md,
    backgroundColor: theme.colors.primaryLight,
    borderRadius: 4,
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
    borderRadius: 4,
    padding: theme.spacing.lg,
    gap: theme.spacing.md,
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
    marginBottom: theme.spacing.sm,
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
    paddingVertical: theme.spacing.sm,
    paddingHorizontal: theme.spacing.lg,
    borderRadius: 4,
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
    gap: theme.spacing.md,
  },
  questionCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: 4,
    padding: theme.spacing.lg,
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
    gap: theme.spacing.xs,
    marginBottom: theme.spacing.sm,
  },
  questionBadge: {
    width: 24,
    height: 24,
    borderRadius: 4,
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
    width: 28,
    height: 28,
    borderRadius: 4,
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
    borderRadius: 4,
    padding: theme.spacing.md,
    backgroundColor: theme.colors.background,
    color: theme.colors.textPrimary,
    minHeight: 80,
    textAlignVertical: 'top',
  },
  answersSection: {
    marginTop: theme.spacing.md,
    gap: theme.spacing.xs,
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
    gap: theme.spacing.xs,
  },
  answerNumberBadge: {
    width: 28,
    height: 28,
    borderRadius: 4,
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
    borderRadius: 4,
    padding: theme.spacing.sm,
    backgroundColor: theme.colors.background,
    color: theme.colors.textPrimary,
  },
  correctBtn: {
    width: 36,
    height: 36,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: theme.colors.success,
    backgroundColor: theme.colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  correctBtnActive: {
    backgroundColor: theme.colors.success,
    borderColor: theme.colors.success,
  },
  correctBtnText: {
    color: theme.colors.success,
    fontSize: 18,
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
    borderRadius: 4,
    paddingVertical: theme.spacing.sm,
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
    paddingVertical: theme.spacing.xl,
    paddingHorizontal: theme.spacing.lg,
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
