import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { View, Text, TextInput, TouchableOpacity, StyleSheet } from 'react-native';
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

const Stack = createNativeStackNavigator();

export default function App() {
  return (
    <AuthProvider>
      <ThemeProvider>
        <NavigationContainer>
          <AppNavigator />
        </NavigationContainer>
      </ThemeProvider>
    </AuthProvider>
  );
}

function AppNavigator() {
  const { isLoggedIn, role } = useAuth();

  return (
    <Stack.Navigator>
      {!isLoggedIn ? (
        <Stack.Screen name="Login" component={LoginScreen} options={{ headerShown: false }} />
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
              headerStyle: { backgroundColor: '#0B1026' },
              headerTintColor: '#fff',
            }} 
          />
          <Stack.Screen 
            name="Module" 
            component={ModuleScreen} 
            options={{ 
              title: 'Module',
              headerStyle: { backgroundColor: '#0B1026' },
              headerTintColor: '#fff',
            }} 
          />
          <Stack.Screen 
            name="Lesson" 
            component={LessonScreen} 
            options={{ 
              title: 'Lesson',
              headerStyle: { backgroundColor: '#0B1026' },
              headerTintColor: '#fff',
            }} 
          />
          <Stack.Screen 
            name="Quiz" 
            component={QuizScreen} 
            options={{ 
              title: 'Quiz',
              headerStyle: { backgroundColor: '#0B1026' },
              headerTintColor: '#fff',
            }} 
          />
          <Stack.Screen 
            name="ChangePassword" 
            component={ChangePasswordScreen} 
            options={{ 
              title: 'Change Password',
              headerStyle: { backgroundColor: '#0B1026' },
              headerTintColor: '#fff',
            }} 
          />
          <Stack.Screen name="CourseDetail" component={CourseDetailScreen} options={{ title: 'Course details' }} />
          <Stack.Screen name="LessonDetail" component={LessonDetailScreen} options={{ title: 'Lesson' }} />
        </>
      ) : (
        <Stack.Screen name="TeacherOnly" component={TeacherOnlyScreen} options={{ title: 'Teacher access' }} />
      )}
    </Stack.Navigator>
  );
}

function TeacherOnlyScreen() {
  const { logout } = useAuth();
  const { mode, setMode } = useThemeMode();
  const isDark = mode === 'dark';

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.title}>Teacher access</Text>
        <Text style={styles.subtitle}>Please use the teacher web app to manage courses.</Text>
        <View style={{ flexDirection: 'row', gap: 12, marginTop: 12 }}>
          <TouchableOpacity onPress={() => setMode(isDark ? 'light' : 'dark')} style={styles.buttonSecondary}>
            <Text style={styles.buttonSecondaryText}>{isDark ? 'Light mode' : 'Dark mode'}</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={logout} style={styles.button}>
            <Text style={styles.buttonText}>Logout</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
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
  buttonSecondary: {
    backgroundColor: '#F2F2F7',
    borderRadius: 8,
    padding: 14,
    alignItems: 'center',
    marginTop: 8,
    borderWidth: 1,
    borderColor: '#D0D0D5',
  },
  buttonDisabled: {
    backgroundColor: '#999',
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  buttonSecondaryText: {
    color: '#333',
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
