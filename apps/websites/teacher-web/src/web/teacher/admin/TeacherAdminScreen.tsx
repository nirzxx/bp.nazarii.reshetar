import React from 'react';
import { Platform, View, StyleSheet, TextInput, Text, Alert } from 'react-native';
import { useAuth } from 'src/store/AuthContext';
import { theme } from 'src/styles/theme';
import { apiJson } from 'src/services/api';
import { Course } from 'src/types/Course';
import { Quiz } from 'src/types/Quiz';
import CourseListSidebar from './components/CourseListSidebar';
import CourseEditorPanel from './components/CourseEditorPanel';
import ModalForm from './components/ModalForm';
import LessonEditScreen from './LessonEditScreen';
import QuizEditScreen from 'src/screens/teacher/QuizEditScreen';
import TeacherCoursesManageScreen from 'src/screens/teacher/CoursesManageScreen';
import { LessonItemData } from './components/LessonItem';

const TeacherAdminScreen: React.FC<any> = (props) => {
  const { role } = useAuth();
  const isWebTeacher = Platform.OS === 'web' && role === 'teacher';

  const [courses, setCourses] = React.useState<Course[]>([]);
  const [selectedCourseId, setSelectedCourseId] = React.useState<string | number | null>(null);
  const [selectedCourse, setSelectedCourse] = React.useState<Course | null>(null);
  const [lessons, setLessons] = React.useState<LessonItemData[]>([]);
  const [quizzesByLesson, setQuizzesByLesson] = React.useState<Record<string | number, Quiz[]>>({});
  const [loadingCourses, setLoadingCourses] = React.useState(false);
  const [loadingLessons, setLoadingLessons] = React.useState(false);

  // Modals state
  const [courseModalVisible, setCourseModalVisible] = React.useState(false);
  const [lessonModalVisible, setLessonModalVisible] = React.useState(false);
  const [quizModalVisible, setQuizModalVisible] = React.useState(false);
  const [courseDraft, setCourseDraft] = React.useState<{ title: string; description: string; password: string }>({ title: '', description: '', password: '' });
  const [lessonDraft, setLessonDraft] = React.useState<{ title: string }>({ title: '' });
  const [quizDraft, setQuizDraft] = React.useState<{ title: string }>({ title: '' });
  const [courseSubmitting, setCourseSubmitting] = React.useState(false);
  const [lessonSubmitting, setLessonSubmitting] = React.useState(false);
  const [quizSubmitting, setQuizSubmitting] = React.useState(false);
  const [editingLesson, setEditingLesson] = React.useState<LessonItemData | null>(null);
  const [editingQuiz, setEditingQuiz] = React.useState<Quiz | null>(null);
  const [targetLesson, setTargetLesson] = React.useState<LessonItemData | null>(null);
  const [editingCourseId, setEditingCourseId] = React.useState<string | number | null>(null);
  const [editingLessonData, setEditingLessonData] = React.useState<LessonItemData | null>(null);
  const [editingQuizData, setEditingQuizData] = React.useState<Quiz | null>(null);

  const confirm = (message: string) => {
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      return window.confirm(message);
    }
    Alert.alert('Confirm', message, [{ text: 'OK' }]);
    return true;
  };

  const loadCourses = React.useCallback(async () => {
    setLoadingCourses(true);
    try {
      const data = await apiJson<Course[]>('/courses');
      setCourses(Array.isArray(data) ? data : []);
      if (!selectedCourseId && Array.isArray(data) && data.length) {
        setSelectedCourseId(data[0].id);
      }
    } finally {
      setLoadingCourses(false);
    }
  }, [selectedCourseId]);

  const loadCourseDetails = React.useCallback(async (courseId: string | number | null) => {
    if (!courseId) {
      setSelectedCourse(null);
      return;
    }
    try {
      const detail = await apiJson<Course>(`/courses/${courseId}`);
      setSelectedCourse(detail);
    } catch (err) {
      setSelectedCourse(null);
    }
  }, []);

  const loadQuizzesForLessons = React.useCallback(async (lessonList: LessonItemData[]) => {
    const pairs = await Promise.all(lessonList.map(async (lesson) => {
      try {
        const qs = await apiJson<Quiz[]>(`/quizzes?lessonId=${lesson.id}`);
        return [lesson.id, Array.isArray(qs) ? [...qs] : []] as [string | number, Quiz[]];
      } catch (e) {
        return [lesson.id, []] as [string | number, Quiz[]];
      }
    }));
    const map: Record<string | number, Quiz[]> = {};
    pairs.forEach(([id, qs]) => { map[id] = qs; });
    setQuizzesByLesson(map);
  }, []);

  const loadLessons = React.useCallback(async (courseId: string | number | null) => {
    if (!courseId) {
      setLessons([]);
      setQuizzesByLesson({});
      return;
    }
    setLoadingLessons(true);
    try {
      const data = await apiJson<LessonItemData[]>(`/courses/${courseId}/lessons`);
      const lessonList = Array.isArray(data) ? data : [];
      setLessons(lessonList);
      await loadQuizzesForLessons(lessonList);
    } finally {
      setLoadingLessons(false);
    }
  }, [loadQuizzesForLessons]);

  React.useEffect(() => {
    if (isWebTeacher) {
      loadCourses();
    }
  }, [isWebTeacher, loadCourses]);

  React.useEffect(() => {
    loadCourseDetails(selectedCourseId);
    loadLessons(selectedCourseId);
  }, [selectedCourseId, loadCourseDetails, loadLessons]);

  const openCourseModal = (course?: Course) => {
    if (course) {
      setEditingCourseId(course.id);
      setCourseDraft({ title: course.title, description: course.description, password: course.password || '' });
    } else {
      setEditingCourseId(null);
      setCourseDraft({ title: '', description: '', password: '' });
    }
    setCourseModalVisible(true);
  };

  const handleSaveCourse = async () => {
    if (!courseDraft.title.trim()) return;
    if (!editingCourseId && !courseDraft.password?.trim()) {
      alert('Please set a course password');
      return;
    }
    setCourseSubmitting(true);
    try {
      const payload = {
        title: courseDraft.title,
        description: courseDraft.description,
        ...(courseDraft.password?.trim() ? { password: courseDraft.password } : {}),
      };
      if (editingCourseId) {
        const updated = await apiJson<Course>(`/courses/${editingCourseId}`, { method: 'PATCH' }, payload);
        if (selectedCourse?.id === updated.id) {
          setSelectedCourse(updated);
        }
        setCourses(prev => prev.map(c => c.id === updated.id ? updated : c));
      } else {
        const created = await apiJson<Course>('/courses', { method: 'POST' }, { ...payload, lessons: [] });
        setCourses(prev => [...prev, created]);
        setSelectedCourseId(created.id);
        setSelectedCourse(created);
      }
    } finally {
      setCourseSubmitting(false);
      setCourseModalVisible(false);
      setEditingCourseId(null);
      setCourseDraft({ title: '', description: '', password: '' });
    }
  };

  const handleDeleteCourse = async () => {
    if (!selectedCourse) return;
    const courseId = selectedCourse.id;
    if (!confirm('Delete this course?')) return;
    await apiJson(`/courses/${courseId}`, { method: 'DELETE' });
    setSelectedCourse(null);
    setLessons([]);
    setQuizzesByLesson({});
    setCourses(prev => {
      const updated = prev.filter(c => c.id !== courseId);
      setSelectedCourseId(updated[0]?.id ?? null);
      return updated;
    });
  };

  const handleAddLesson = () => {
    if (!selectedCourse) return;
    setEditingLessonData({
      id: '',
      title: '',
      content: '[]',
      attachment_url: null,
    });
  };

  const handleEditLesson = (lesson: LessonItemData) => {
    setEditingLessonData(lesson);
  };

  const handleSaveLessonFromEditor = async (lessonData: { title: string; content: string }, lessonId: string | number | null) => {
    if (!selectedCourse) return;
    try {
      if (lessonId) {
        // Editing an existing lesson
        const updated = await apiJson<LessonItemData>(`/lessons/${lessonId}`, { method: 'PATCH' }, lessonData);
        setLessons(prev => prev.map(l => l.id === updated.id ? updated : l));
      } else {
        // Creating a new lesson
        const created = await apiJson<LessonItemData>(`/courses/${selectedCourse.id}/lessons`, { method: 'POST' }, { ...lessonData, attachment_url: null });
        setLessons(prev => [...prev, created]);
        
        // Automatically create an empty quiz for the new lesson
        const newQuiz = await apiJson<Quiz>('/quizzes', { method: 'POST' }, { 
          title: 'Quiz', // create a quiz without a name (simple title "Quiz")
          lessonId: created.id 
        });
        
        // Link the quiz to the lesson
        await apiJson(`/lessons/${created.id}`, { method: 'PATCH' }, { quizId: newQuiz.id });
        
        // Update the quiz list
        setQuizzesByLesson(prev => ({ ...prev, [created.id]: [newQuiz] }));
      }
      await loadLessons(selectedCourse.id);
    } catch (error) {
      alert('Error: ' + (error instanceof Error ? error.message : String(error)));
    }
  };

  const handleOpenQuizFromLessonEditor = async (lessonId: string | number) => {
    try {
      const existing = await apiJson<Quiz[]>(`/quizzes?lessonId=${lessonId}`);
      let quiz = Array.isArray(existing) && existing.length ? existing[0] : null;

      if (!quiz) {
        quiz = await apiJson<Quiz>('/quizzes', { method: 'POST' }, { title: 'Quiz', lessonId });
        await apiJson(`/lessons/${lessonId}`, { method: 'PATCH' }, { quizId: quiz.id });
      }

      if (quiz) {
        setEditingLessonData(null);
        setEditingQuizData(quiz);
      }
    } catch (error) {
      alert('Error: ' + (error instanceof Error ? error.message : String(error)));
    }
  };

  const handleSaveLesson = async () => {
    if (!selectedCourse || !lessonDraft.title.trim()) return;
    setLessonSubmitting(true);
    try {
      if (editingLesson) {
        const updated = await apiJson<LessonItemData>(`/lessons/${editingLesson.id}`, { method: 'PATCH' }, { title: lessonDraft.title });
        setLessons(prev => prev.map(l => l.id === updated.id ? updated : l));
      } else {
        const created = await apiJson<LessonItemData>(`/courses/${selectedCourse.id}/lessons`, { method: 'POST' }, { title: lessonDraft.title, content: '[]', attachment_url: null });
        setLessons(prev => [...prev, created]);
      }
      await loadLessons(selectedCourse.id);
    } finally {
      setLessonSubmitting(false);
      setLessonModalVisible(false);
      setEditingLesson(null);
    }
  };

  const handleDeleteLesson = async (lesson: LessonItemData) => {
    if (!confirm('Delete this lesson?')) return;
    await apiJson(`/lessons/${lesson.id}`, { method: 'DELETE' });
    setLessons(prev => prev.filter(l => l.id !== lesson.id));
    setQuizzesByLesson(prev => {
      const copy = { ...prev };
      delete copy[lesson.id];
      return copy;
    });
  };

  const handleAddQuiz = (lesson: LessonItemData) => {
    setTargetLesson(lesson);
    setEditingQuiz(null);
    setQuizDraft({ title: '' });
    setQuizModalVisible(true);
  };

  const handleEditQuiz = (quiz: Quiz, _lesson: LessonItemData) => {
    setEditingQuizData(quiz);
  };

  const handleSaveQuiz = async () => {
    if (!targetLesson || !quizDraft.title.trim()) return;
    setQuizSubmitting(true);
    try {
      const quizTitle = quizDraft.title.trim() || 'Quiz';
      if (editingQuiz) {
        const updated = await apiJson<Quiz>(`/quizzes/${editingQuiz.id}`, { method: 'PATCH' }, { title: quizTitle });
        setQuizzesByLesson(prev => ({ ...prev, [targetLesson.id]: (prev[targetLesson.id] || []).map(q => q.id === updated.id ? updated : q) }));
      } else {
        const created = await apiJson<Quiz>('/quizzes', { method: 'POST' }, { title: quizTitle, lessonId: targetLesson.id });
        setQuizzesByLesson(prev => ({ ...prev, [targetLesson.id]: [...(prev[targetLesson.id] || []), created] }));
        
        // Link the quiz to the lesson
        await apiJson(`/lessons/${targetLesson.id}`, { method: 'PATCH' }, { quizId: created.id });
        
        // Immediately open the inline editor
        setQuizModalVisible(false);
        setEditingQuiz(null);
        setTargetLesson(null);
        setQuizSubmitting(false);
        setEditingQuizData(created);
        return;
      }
    } catch (error) {
      alert('Error: ' + (error instanceof Error ? error.message : String(error)));
    } finally {
      setQuizSubmitting(false);
      setQuizModalVisible(false);
      setEditingQuiz(null);
      setTargetLesson(null);
    }
  };

  const handleDeleteQuiz = async (quiz: Quiz, lesson: LessonItemData) => {
    if (!confirm('Delete this quiz?')) return;
    await apiJson(`/quizzes/${quiz.id}`, { method: 'DELETE' });
    setQuizzesByLesson(prev => ({ ...prev, [lesson.id]: (prev[lesson.id] || []).filter(q => q.id !== quiz.id) }));
  };

  if (!isWebTeacher) {
    return <TeacherCoursesManageScreen {...props} />;
  }

  return (
    <View style={styles.root}>
      <CourseListSidebar
        courses={courses}
        selectedId={selectedCourseId}
        loading={loadingCourses}
        onSelect={setSelectedCourseId}
        onAdd={() => openCourseModal()}
        onRefresh={loadCourses}
      />

      <View style={[styles.main, (editingLessonData || editingQuizData) && styles.mainNoPadding]}>
        {editingLessonData ? (
          <LessonEditScreen
            navigation={{ setOptions: () => {}, goBack: () => setEditingLessonData(null) }}
            route={{
              params: {
                lesson: editingLessonData,
                courseId: selectedCourse?.id,
                onSave: async (lessonData: any) => {
                  await handleSaveLessonFromEditor(lessonData, editingLessonData.id || null);
                  setEditingLessonData(null);
                },
                onOpenQuiz: async (lessonId: string | number) => {
                  await handleOpenQuizFromLessonEditor(lessonId);
                },
              },
            }}
          />
        ) : editingQuizData ? (
          <QuizEditScreen
            navigation={{ setOptions: () => {}, goBack: () => setEditingQuizData(null) }}
            route={{
              params: {
                quizId: editingQuizData.id,
              },
            }}
          />
        ) : (
          <CourseEditorPanel
            course={selectedCourse}
            lessons={lessons}
            quizzesByLesson={quizzesByLesson}
            loadingLessons={loadingLessons}
            onEditCourse={() => openCourseModal(selectedCourse || undefined)}
            onDeleteCourse={handleDeleteCourse}
            onAddLesson={handleAddLesson}
            onEditLesson={handleEditLesson}
            onDeleteLesson={handleDeleteLesson}
            onAddQuiz={handleAddQuiz}
            onEditQuiz={handleEditQuiz}
            onDeleteQuiz={handleDeleteQuiz}
          />
        )}
      </View>

      <ModalForm
        visible={courseModalVisible}
        title={editingCourseId ? 'Edit Course' : 'Create Course'}
        submitting={courseSubmitting}
        onClose={() => setCourseModalVisible(false)}
        onSubmit={handleSaveCourse}
      >
        <Text style={styles.label}>Title</Text>
        <TextInput
          editable
          value={courseDraft.title}
          onChangeText={(text) => setCourseDraft(prev => ({ ...prev, title: text }))}
          placeholder="Course title"
          placeholderTextColor={theme.colors.textTertiary}
          style={styles.input}
        />
        <Text style={styles.label}>Description</Text>
        <TextInput
          editable
          value={courseDraft.description}
          onChangeText={(text) => setCourseDraft(prev => ({ ...prev, description: text }))}
          placeholder="Description"
          placeholderTextColor={theme.colors.textTertiary}
          style={[styles.input, styles.multiline]}
          multiline
        />
        <Text style={styles.label}>Password {editingCourseId ? '(optional)' : '(required)'}</Text>
        <TextInput
          editable
          value={courseDraft.password}
          onChangeText={(text) => setCourseDraft(prev => ({ ...prev, password: text }))}
          placeholder="Course password"
          placeholderTextColor={theme.colors.textTertiary}
          style={styles.input}
          secureTextEntry={false}
        />
      </ModalForm>

      <ModalForm
        visible={lessonModalVisible}
        title={editingLesson ? 'Edit Lesson' : 'Add Lesson'}
        submitting={lessonSubmitting}
        onClose={() => { setLessonModalVisible(false); setEditingLesson(null); }}
        onSubmit={handleSaveLesson}
      >
        <Text style={styles.label}>Lesson title</Text>
        <TextInput
          editable
          value={lessonDraft.title}
          onChangeText={(text) => setLessonDraft({ title: text })}
          placeholder="Lesson title"
          placeholderTextColor={theme.colors.textTertiary}
          style={styles.input}
        />
      </ModalForm>

      <ModalForm
        visible={quizModalVisible}
        title={editingQuiz ? 'Edit Quiz' : 'Add Quiz'}
        submitting={quizSubmitting}
        onClose={() => { setQuizModalVisible(false); setEditingQuiz(null); setTargetLesson(null); }}
        onSubmit={handleSaveQuiz}
      >
        <Text style={styles.label}>Quiz title</Text>
        <TextInput
          editable
          value={quizDraft.title}
          onChangeText={(text) => setQuizDraft({ title: text })}
          placeholder="Quiz title"
          placeholderTextColor={theme.colors.textTertiary}
          style={styles.input}
        />
      </ModalForm>
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    flexDirection: 'row',
    minHeight: '100vh' as any,
    backgroundColor: theme.colors.background,
  },
  main: {
    flex: 1,
    padding: theme.spacing.xl,
  },
  mainNoPadding: {
    padding: 0,
  },
  label: {
    ...theme.typography.label,
    color: theme.colors.textSecondary,
  },
  input: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    color: theme.colors.text,
    backgroundColor: theme.colors.backgroundSecondary,
  },
  multiline: {
    minHeight: 100,
    textAlignVertical: 'top',
  },
});

export default TeacherAdminScreen;
