import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Platform } from 'react-native';
import { AuthProvider, useAuth } from 'src/store/AuthContext';
import { LanguageProvider } from 'src/store/LanguageContext';
import { ThemeProvider } from 'src/styles/ThemeProvider';
import { StudentBottomTabs } from 'src/navigation/BottomTabs';
import LessonDetailScreen from 'src/screens/student/LessonDetailScreen';
import CourseDetailsScreen from 'src/screens/student/CourseDetailsScreen';
import ModuleScreen from 'src/screens/student/ModuleScreen';
import LessonScreen from 'src/screens/student/LessonScreen';
import QuizScreen from 'src/screens/student/QuizScreen';
import ChangePasswordScreen from 'src/screens/student/ChangePasswordScreen';
import EditProfileScreen from 'src/screens/student/EditProfileScreen';
import PdfViewerScreen from 'src/screens/student/PdfViewerScreen';
import { RootStackParamList, ROUTES } from 'src/types/navigation';
import { NativeStackNavigationOptions } from '@react-navigation/native-stack';

type AppStackParamList = RootStackParamList;

const Stack = createNativeStackNavigator<AppStackParamList>();

const linking = {
  prefixes: [Platform.OS === 'web' && typeof window !== 'undefined' ? window.location.origin : 'tech-elearn://'],
  config: {
    screens: {
      Login: 'login',
      StudentHome: 'student',
    },
  },
};

const darkHeaderOptions: NativeStackNavigationOptions = {
  headerStyle: {
    backgroundColor: '#0B1026',
  },
  headerTintColor: '#FFFFFF',
  headerTitleStyle: { fontSize: 18, fontWeight: '600' },
  headerBackTitle: 'Back',
};

export default function App() {
  return (
    <AuthProvider>
      <LanguageProvider>
        <ThemeProvider>
          <NavigationContainer linking={linking}>
            <AppNavigator />
          </NavigationContainer>
        </ThemeProvider>
      </LanguageProvider>
    </AuthProvider>
  );
}

function AppNavigator() {
  const { isAuthReady, isLoggedIn, role } = useAuth();

  if (!isAuthReady) {
    return (
      <View style={styles.container}>
        <View style={styles.card}>
          <Text style={styles.subtitle}>Restoring session...</Text>
        </View>
      </View>
    );
  }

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
            name={ROUTES.COURSE_DETAILS}
            component={CourseDetailsScreen} 
            options={{ 
              title: 'Course details',
              ...darkHeaderOptions,
            }} 
          />
          <Stack.Screen 
            name={ROUTES.MODULE}
            component={ModuleScreen} 
            options={{ 
              title: 'Module',
              ...darkHeaderOptions,
            }} 
          />
          <Stack.Screen 
            name={ROUTES.LESSON}
            component={LessonScreen} 
            options={{ 
              title: 'Lesson',
              ...darkHeaderOptions,
            }} 
          />
          <Stack.Screen 
            name={ROUTES.QUIZ}
            component={QuizScreen} 
            options={{ 
              title: 'Quiz',
              ...darkHeaderOptions,
            }} 
          />
          <Stack.Screen
            name={ROUTES.PDF_VIEWER}
            component={PdfViewerScreen}
            options={{
              title: 'PDF Viewer',
              ...darkHeaderOptions,
            }}
          />
          <Stack.Screen 
            name="ChangePassword" 
            component={ChangePasswordScreen} 
            options={{ 
              title: 'Change Password',
              ...darkHeaderOptions,
            }} 
          />
          <Stack.Screen 
            name="EditProfile" 
            component={EditProfileScreen} 
            options={{ 
              title: 'Edit Full Name',
              ...darkHeaderOptions,
            }} 
          />
          <Stack.Screen 
            name="LessonDetail" 
            component={LessonDetailScreen} 
            options={{ 
              title: 'Lesson',
              ...darkHeaderOptions,
            }} 
          />
        </>
      ) : (
        <Stack.Screen
          name="StudentHome"
          component={StudentOnlyScreen}
          options={{ headerShown: false }}
        />
      )}
    </Stack.Navigator>
  );
}

function StudentOnlyScreen() {
  const { logout } = useAuth();

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.title}>Student App</Text>
        <Text style={styles.subtitle}>This app is available only for student accounts.</Text>
        <TouchableOpacity style={styles.button} onPress={logout}>
          <Text style={styles.buttonText}>Log out</Text>
        </TouchableOpacity>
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
  const { login, register } = useAuth();
  const [isRegistering, setIsRegistering] = React.useState(false);
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [firstName, setFirstName] = React.useState('');
  const [lastName, setLastName] = React.useState('');
  const [error, setError] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);

  const handleNamePartChange = (setter: (value: string) => void) => (text: string) => {
    if (isRegistering && text && !validateLatinOnly(text)) {
      setError('Name can only contain Latin letters');
      return;
    }
    setError(null);
    setter(text);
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
      if (!email || !password) {
        setError('Email and password are required');
        return;
      }
      setLoading(true);
      await login(email, password);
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
      if (!password || !email || !firstName || !lastName) {
        setError('All fields are required');
        return;
      }

      if (!validateLatinOnly(firstName) || !validateLatinOnly(lastName)) {
        setError('Name can only contain Latin letters');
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
      await register(password, email, `${firstName.trim()} ${lastName.trim()}`);

      // Auto-login after successful registration
      await login(email, password);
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

        {isRegistering ? (
          <>
            <TextInput
              placeholder="First Name"
              value={firstName}
              onChangeText={handleNamePartChange(setFirstName)}
              style={styles.input}
              autoCapitalize="words"
            />
            <TextInput
              placeholder="Last Name"
              value={lastName}
              onChangeText={handleNamePartChange(setLastName)}
              style={styles.input}
              autoCapitalize="words"
            />
            <TextInput
              placeholder="Email"
              value={email}
              onChangeText={handleEmailChange}
              style={styles.input}
              autoCapitalize="none"
              keyboardType="email-address"
            />
          </>
        ) : (
          <TextInput
            placeholder="Email"
            value={email}
            onChangeText={handleEmailChange}
            style={styles.input}
            autoCapitalize="none"
            keyboardType="email-address"
          />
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
            setFirstName('');
            setLastName('');
          }}
        >
          <Text style={styles.switchButtonText}>
            {isRegistering ? 'Already have an account? Login' : "Don't have an account? Register"}
          </Text>
        </TouchableOpacity>

        {!isRegistering && (
          <View style={styles.hint}>
            <Text style={styles.hintText}>Demo accounts:</Text>
            <Text style={styles.hintText}>student1@techlearn.edu/student123</Text>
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
