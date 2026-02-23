import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Platform } from 'react-native';
import { AuthProvider, useAuth } from 'src/store/AuthContext';
import { ThemeProvider, useThemeMode } from 'src/styles/ThemeProvider';
import { StudentBottomTabs } from 'src/navigation/BottomTabs';
import CourseDetailScreen from 'src/screens/student/CourseDetailScreen';
import LessonDetailScreen from 'src/screens/student/LessonDetailScreen';
import CourseDetailsScreen from 'src/screens/student/CourseDetailsScreen';
import ModuleScreen from 'src/screens/student/ModuleScreen';
import LessonScreen from 'src/screens/student/LessonScreen';
import QuizScreen from 'src/screens/student/QuizScreen';
import ChangePasswordScreen from 'src/screens/student/ChangePasswordScreen';
import TeacherCoursesManageScreen from 'src/screens/teacher/CoursesManageScreen';
import TeacherCourseEditScreen from 'src/screens/teacher/CourseEditScreen';
import TeacherQuizEditScreen from 'src/screens/teacher/QuizEditScreen';
import TeacherAdminScreen from 'src/web/teacher/admin/TeacherAdminScreen';
import LessonEditScreen from 'src/web/teacher/admin/LessonEditScreen';

const Stack = createNativeStackNavigator();

const linking = {
  prefixes: [Platform.OS === 'web' && typeof window !== 'undefined' ? window.location.origin : 'tech-elearn://'],
  config: {
    screens: {
      Login: 'login',
      TeacherAdmin: 'teacher/admin',
    },
  },
};

export default function App() {
  return (
    <AuthProvider>
      <ThemeProvider>
        <NavigationContainer linking={linking}>
          <AppNavigator />
        </NavigationContainer>
      </ThemeProvider>
    </AuthProvider>
  );
}

function ThemeToggle() {
  const { mode, setMode } = useThemeMode();
  const isDark = mode === 'dark';
  return (
    <TouchableOpacity onPress={() => setMode(isDark ? 'light' : 'dark')} style={{ marginRight: 12 }}>
      <Text style={{ color: '#22C55E' }}>{isDark ? '☀️' : '🌙'}</Text>
    </TouchableOpacity>
  );
}

function AppNavigator() {
  const { isLoggedIn, role, logout } = useAuth();
  const isWebTeacher = Platform.OS === 'web' && role === 'teacher';

  return (
    <Stack.Navigator>
      {!isLoggedIn ? (
        <Stack.Screen name="Login" component={LoginScreen} options={{ headerShown: false }} />
      ) : isWebTeacher ? (
        <>
          <Stack.Screen name="TeacherAdmin" component={TeacherAdminScreen} options={{ headerShown: false }} />
          <Stack.Screen name="EditQuiz" component={TeacherQuizEditScreen} options={{ title: 'Edit quiz' }} />
          <Stack.Screen name="EditLesson" component={LessonEditScreen} options={{ headerShown: true }} />
        </>
      ) : role === 'student' ? (
        <>
          <Stack.Screen
            name="StudentHome"
            component={StudentBottomTabs}
            options={{ headerShown: false }}
          />
          <Stack.Screen 
            name="CourseDetails" 
            component={CourseDetailsScreen} 
            options={{ 
              title: 'Course details',
              headerStyle: { 
                backgroundColor: '#0B1026', 
                elevation: 4, 
                shadowColor: '#000', 
                shadowOpacity: 0.3, 
                shadowRadius: 8,
                shadowOffset: { width: 0, height: 2 }
              },
              headerTintColor: '#22C55E',
              headerTitleStyle: { fontSize: 18, fontWeight: '600' },
              headerBackTitle: 'Back',
            }} 
          />
          <Stack.Screen 
            name="Module" 
            component={ModuleScreen} 
            options={{ 
              title: 'Module',
              headerStyle: { 
                backgroundColor: '#0B1026', 
                elevation: 4, 
                shadowColor: '#000', 
                shadowOpacity: 0.3, 
                shadowRadius: 8,
                shadowOffset: { width: 0, height: 2 }
              },
              headerTintColor: '#22C55E',
              headerTitleStyle: { fontSize: 18, fontWeight: '600' },
              headerBackTitle: 'Back',
            }} 
          />
          <Stack.Screen 
            name="Lesson" 
            component={LessonScreen} 
            options={{ 
              title: 'Lesson',
              headerStyle: { 
                backgroundColor: '#0B1026', 
                elevation: 4, 
                shadowColor: '#000', 
                shadowOpacity: 0.3, 
                shadowRadius: 8,
                shadowOffset: { width: 0, height: 2 }
              },
              headerTintColor: '#22C55E',
              headerTitleStyle: { fontSize: 18, fontWeight: '600' },
              headerBackTitle: 'Back',
            }} 
          />
          <Stack.Screen 
            name="Quiz" 
            component={QuizScreen} 
            options={{ 
              title: 'Quiz',
              headerStyle: { 
                backgroundColor: '#0B1026', 
                elevation: 4, 
                shadowColor: '#000', 
                shadowOpacity: 0.3, 
                shadowRadius: 8,
                shadowOffset: { width: 0, height: 2 }
              },
              headerTintColor: '#22C55E',
              headerTitleStyle: { fontSize: 18, fontWeight: '600' },
              headerBackTitle: 'Back',
            }} 
          />
          <Stack.Screen 
            name="ChangePassword" 
            component={ChangePasswordScreen} 
            options={{ 
              title: 'Change Password',
              headerStyle: { 
                backgroundColor: '#0B1026', 
                elevation: 4, 
                shadowColor: '#000', 
                shadowOpacity: 0.3, 
                shadowRadius: 8,
                shadowOffset: { width: 0, height: 2 }
              },
              headerTintColor: '#22C55E',
              headerTitleStyle: { fontSize: 18, fontWeight: '600' },
              headerBackTitle: 'Back',
            }} 
          />
          <Stack.Screen 
            name="CourseDetail" 
            component={CourseDetailScreen} 
            options={{ 
              title: 'Course details',
              headerStyle: { 
                backgroundColor: '#0B1026', 
                elevation: 4, 
                shadowColor: '#000', 
                shadowOpacity: 0.3, 
                shadowRadius: 8,
                shadowOffset: { width: 0, height: 2 }
              },
              headerTintColor: '#22C55E',
              headerTitleStyle: { fontSize: 18, fontWeight: '600' },
              headerBackTitle: 'Back',
            }} 
          />
          <Stack.Screen 
            name="LessonDetail" 
            component={LessonDetailScreen} 
            options={{ 
              title: 'Lesson',
              headerStyle: { 
                backgroundColor: '#0B1026', 
                elevation: 4, 
                shadowColor: '#000', 
                shadowOpacity: 0.3, 
                shadowRadius: 8,
                shadowOffset: { width: 0, height: 2 }
              },
              headerTintColor: '#22C55E',
              headerTitleStyle: { fontSize: 18, fontWeight: '600' },
              headerBackTitle: 'Back',
            }} 
          />
        </>
      ) : (
        Platform.OS === 'web' ? (
          <>
            <Stack.Screen name="TeacherAdmin" component={TeacherAdminScreen} options={{ headerShown: false }} />
          </>
        ) : (
          <>
            <Stack.Screen 
              name="ManageCourses" 
              component={TeacherCoursesManageScreen} 
              options={{ 
                title: 'Manage courses',
                headerRight: () => (
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <ThemeToggle />
                    <TouchableOpacity onPress={logout} style={{ marginRight: 10 }}>
                      <Text style={{ color: '#22C55E' }}>Logout</Text>
                    </TouchableOpacity>
                  </View>
                )
              }} 
            />
            <Stack.Screen name="EditCourse" component={TeacherCourseEditScreen} options={{ title: 'Edit course' }} />
            <Stack.Screen name="EditQuiz" component={TeacherQuizEditScreen} options={{ title: 'Edit quiz' }} />
          </>
        )
      )}
    </Stack.Navigator>
  );
}

// Validation helpers
function validateLatinOnly(text: string): boolean {
  return /^[a-zA-Z0-9_.-]+$/.test(text);
}

function validateEmail(email: string): boolean {
  return /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(email);
}

function LoginScreen() {
  const { login } = useAuth();
  const [isRegistering, setIsRegistering] = React.useState(false);
  const [username, setUsername] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [email, setEmail] = React.useState('');
  const [fullName, setFullName] = React.useState('');
  const [error, setError] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);

  const handleUsernameChange = (text: string) => {
    if (isRegistering && text && !validateLatinOnly(text)) {
      setError('Username can only contain Latin letters, numbers, dots, dashes, and underscores');
      return;
    }
    setError(null);
    setUsername(text);
  };

  const handleFullNameChange = (text: string) => {
    if (isRegistering && text && !validateLatinOnly(text.replace(/ /g, ''))) {
      setError('Full name can only contain Latin letters and spaces');
      return;
    }
    setError(null);
    setFullName(text);
  };

  const handleEmailChange = (text: string) => {
    setEmail(text);
    if (isRegistering && text && !validateEmail(text)) {
      setError('Please enter a valid email address (e.g., user@gmail.com)');
    } else {
      setError(null);
    }
  };

  const handleLogin = async () => {
    try {
      setError(null);
      setLoading(true);
      await login(username, password);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async () => {
    try {
      setError(null);

      // Validation
      if (!username || !password || !email || !fullName) {
        setError('All fields are required');
        return;
      }

      if (!validateLatinOnly(username)) {
        setError('Username can only contain Latin letters, numbers, dots, dashes, and underscores');
        return;
      }

      if (!validateLatinOnly(fullName.replace(/ /g, ''))) {
        setError('Full name can only contain Latin letters and spaces');
        return;
      }

      if (!validateEmail(email)) {
        setError('Please enter a valid email address (e.g., user@gmail.com)');
        return;
      }

      if (password.length < 6) {
        setError('Password must be at least 6 characters');
        return;
      }

      setLoading(true);
      const API_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:4000';
      const res = await fetch(`${API_URL}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password, email, fullName }),
      });

      const data = await res.json();
      
      if (!res.ok) {
        throw new Error(data.error || 'Registration failed');
      }

      // Auto-login after successful registration
      await login(username, password);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.title}>Tech E-Learn</Text>
        <Text style={styles.subtitle}>
          {isRegistering ? 'Create your account' : 'Login to your account'}
        </Text>

        <TextInput
          placeholder="Username"
          value={username}
          onChangeText={handleUsernameChange}
          style={styles.input}
          autoCapitalize="none"
        />

        {isRegistering && (
          <>
            <TextInput
              placeholder="Full Name"
              value={fullName}
              onChangeText={handleFullNameChange}
              style={styles.input}
              autoCapitalize="words"
            />
            <TextInput
              placeholder="Email (e.g., user@gmail.com)"
              value={email}
              onChangeText={handleEmailChange}
              style={styles.input}
              autoCapitalize="none"
              keyboardType="email-address"
            />
          </>
        )}

        <TextInput
          placeholder="Password"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          style={styles.input}
        />

        {error && <Text style={styles.error}>{error}</Text>}

        <TouchableOpacity
          style={[styles.button, loading && styles.buttonDisabled]}
          onPress={isRegistering ? handleRegister : handleLogin}
          disabled={loading}
        >
          <Text style={styles.buttonText}>
            {loading ? (isRegistering ? 'Registering...' : 'Logging in...') : (isRegistering ? 'Register' : 'Login')}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.switchButton}
          onPress={() => {
            setIsRegistering(!isRegistering);
            setError(null);
            setEmail('');
            setFullName('');
          }}
        >
          <Text style={styles.switchButtonText}>
            {isRegistering ? 'Already have an account? Login' : "Don't have an account? Register"}
          </Text>
        </TouchableOpacity>

        {!isRegistering && (
          <View style={styles.hint}>
            <Text style={styles.hintText}>Demo accounts:</Text>
            <Text style={styles.hintText}>student1/student123 • teacher1/teacher123</Text>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F2F2F7',
    padding: 20,
  },
  card: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 8,
    color: '#333',
  },
  subtitle: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 24,
    color: '#666',
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
    fontSize: 16,
  },
  button: {
    backgroundColor: '#007AFF',
    borderRadius: 8,
    padding: 14,
    alignItems: 'center',
    marginTop: 8,
  },
  buttonDisabled: {
    backgroundColor: '#999',
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  error: {
    color: '#d32f2f',
    marginBottom: 12,
    textAlign: 'center',
  },
  hint: {
    marginTop: 20,
    paddingTop: 20,
    borderTopWidth: 1,
    borderTopColor: '#eee',
  },
  hintText: {
    fontSize: 12,
    color: '#999',
    textAlign: 'center',
    marginBottom: 4,
  },
  switchButton: {
    marginTop: 16,
    padding: 8,
    alignItems: 'center',
  },
  switchButtonText: {
    color: '#007AFF',
    fontSize: 14,
  },
});
