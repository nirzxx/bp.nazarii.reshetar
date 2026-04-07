import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RouteProp } from '@react-navigation/native';

export const ROUTES = {
  COURSE_DETAILS: 'CourseDetails',
  MODULE: 'Module',
  LESSON: 'Lesson',
  QUIZ: 'Quiz',
  PDF_VIEWER: 'PdfViewer',
} as const;

export type RootStackParamList = {
  Login: undefined;
  StudentHome: undefined;
  CourseDetails: { courseId: string };
  Module: { courseId: string; moduleId: string };
  Lesson: { 
    courseId: string; 
    moduleId: string; 
    lessonId: string; 
    quizCompleted?: boolean; 
    quizScore?: number;
    quizPassed?: boolean;
  };
  Quiz: { quizId: string; lessonId: string; courseId: string; moduleId: string };
  PdfViewer: { url: string; title?: string };
  LessonDetail: { lesson: any };
  ChangePassword: undefined;
  EditProfile: undefined;
};

export type CourseDetailsScreenNavigationProp = NativeStackNavigationProp<
  RootStackParamList,
  'CourseDetails'
>;

export type CourseDetailsScreenRouteProp = RouteProp<
  RootStackParamList,
  'CourseDetails'
>;

export type ModuleScreenNavigationProp = NativeStackNavigationProp<
  RootStackParamList,
  'Module'
>;

export type ModuleScreenRouteProp = RouteProp<RootStackParamList, 'Module'>;

export type LessonScreenNavigationProp = NativeStackNavigationProp<
  RootStackParamList,
  'Lesson'
>;

export type LessonScreenRouteProp = RouteProp<RootStackParamList, 'Lesson'>;

export type QuizScreenNavigationProp = NativeStackNavigationProp<
  RootStackParamList,
  'Quiz'
>;

export type QuizScreenRouteProp = RouteProp<RootStackParamList, 'Quiz'>;
