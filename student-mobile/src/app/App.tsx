import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { View, Text, TextInput, Pressable, StyleSheet, Platform } from 'react-native';
import { AuthProvider, useAuth } from 'src/store/AuthContext';
import { LanguageProvider, useLanguage } from 'src/store/LanguageContext';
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
  const { t } = useLanguage();
  const localizedHeaderOptions: NativeStackNavigationOptions = {
    ...darkHeaderOptions,
    headerBackTitle: t('navBack'),
  };

  if (!isAuthReady) {
    return (
      <View style={styles.container}>
        <View style={styles.card}>
          <Text style={styles.subtitle}>{t('authRestoringSession')}</Text>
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
              title: t('navCourseDetails'),
              ...localizedHeaderOptions,
            }} 
          />
          <Stack.Screen 
            name={ROUTES.MODULE}
            component={ModuleScreen} 
            options={{ 
              title: t('navModule'),
              ...localizedHeaderOptions,
            }} 
          />
          <Stack.Screen 
            name={ROUTES.LESSON}
            component={LessonScreen} 
            options={{ 
              title: t('navLesson'),
              ...localizedHeaderOptions,
            }} 
          />
          <Stack.Screen 
            name={ROUTES.QUIZ}
            component={QuizScreen} 
            options={{ 
              title: t('navQuiz'),
              ...localizedHeaderOptions,
            }} 
          />
          <Stack.Screen
            name={ROUTES.PDF_VIEWER}
            component={PdfViewerScreen}
            options={{
              title: t('navPdfViewer'),
              ...localizedHeaderOptions,
            }}
          />
          <Stack.Screen 
            name="ChangePassword" 
            component={ChangePasswordScreen} 
            options={{ 
              title: t('commonChangePassword'),
              ...localizedHeaderOptions,
            }} 
          />
          <Stack.Screen 
            name="EditProfile" 
            component={EditProfileScreen} 
            options={{ 
              title: t('navEditFullName'),
              ...localizedHeaderOptions,
            }} 
          />
          <Stack.Screen 
            name="LessonDetail" 
            component={LessonDetailScreen} 
            options={{ 
              title: t('navLesson'),
              ...localizedHeaderOptions,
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
  const { t } = useLanguage();

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.title}>{t('studentOnlyTitle')}</Text>
        <Text style={styles.subtitle}>{t('studentOnlySubtitle')}</Text>
        <Pressable style={({ pressed }) => [styles.button, pressed && styles.buttonPressed]} onPress={logout}>
          <Text style={styles.buttonText}>{t('profileLogout')}</Text>
        </Pressable>
      </View>
    </View>
  );
}

function validateEmail(email: string): boolean {
  return /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(email);
}

function LoginScreen() {
  const { login, register } = useAuth();
  const { t } = useLanguage();
  const [isRegistering, setIsRegistering] = React.useState(false);
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [firstName, setFirstName] = React.useState('');
  const [lastName, setLastName] = React.useState('');
  const [error, setError] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);

  const handleNamePartChange = (setter: (value: string) => void) => (text: string) => {
    if (isRegistering && text && !/^[a-zA-Z]+$/.test(text)) {
      setError(t('errorNameLatinOnly'));
      return;
    }
    setError(null);
    setter(text);
  };

  const handleEmailChange = (text: string) => {
    setEmail(text);
    if (isRegistering && text && !validateEmail(text)) {
      setError(t('errorValidEmail'));
    } else {
      setError(null);
    }
  };

  const handleLogin = async () => {
    try {
      setError(null);
      if (!email || !password) {
        setError(t('errorEmailPasswordRequired'));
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
        setError(t('errorAllFieldsRequired'));
        return;
      }

      if (!/^[a-zA-Z]+$/.test(firstName) || !/^[a-zA-Z]+$/.test(lastName)) {
        setError(t('errorNameLatinOnly'));
        return;
      }

      if (!validateEmail(email)) {
        setError(t('errorValidEmail'));
        return;
      }

      if (password.length < 6) {
        setError(t('errorPasswordMinLength'));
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
          {isRegistering ? t('authCreateAccount') : t('authLoginAccount')}
        </Text>

        {isRegistering ? (
          <>
            <TextInput
              placeholder={t('authFirstName')}
              placeholderTextColor="#6B7280"
              value={firstName}
              onChangeText={handleNamePartChange(setFirstName)}
              style={styles.input}
              autoCapitalize="words"
            />
            <TextInput
              placeholder={t('authLastName')}
              placeholderTextColor="#6B7280"
              value={lastName}
              onChangeText={handleNamePartChange(setLastName)}
              style={styles.input}
              autoCapitalize="words"
            />
            <TextInput
              placeholder={t('authEmail')}
              placeholderTextColor="#6B7280"
              value={email}
              onChangeText={handleEmailChange}
              style={styles.input}
              autoCapitalize="none"
              keyboardType="email-address"
            />
          </>
        ) : (
          <TextInput
            placeholder={t('authEmail')}
            placeholderTextColor="#6B7280"
            value={email}
            onChangeText={handleEmailChange}
            style={styles.input}
            autoCapitalize="none"
            keyboardType="email-address"
          />
        )}

        <TextInput
          placeholder={t('authPassword')}
          placeholderTextColor="#6B7280"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          style={styles.input}
          onSubmitEditing={isRegistering ? handleRegister : handleLogin}
          returnKeyType="go"
        />

        {error && <Text style={styles.error}>{error}</Text>}

        <Pressable
          style={({ pressed }) => [styles.button, loading && styles.buttonDisabled, pressed && !loading && styles.buttonPressed]}
          onPress={isRegistering ? handleRegister : handleLogin}
          disabled={loading}
        >
          <Text style={styles.buttonText}>
            {loading
              ? (isRegistering ? t('authRegistering') : t('authLoggingIn'))
              : (isRegistering ? t('authRegister') : t('authLogin'))}
          </Text>
        </Pressable>

        <Pressable
          style={({ pressed }) => [styles.switchButton, pressed && styles.switchButtonPressed]}
          onPress={() => {
            setIsRegistering(!isRegistering);
            setError(null);
            setEmail('');
            setFirstName('');
            setLastName('');
          }}
        >
          <Text style={styles.switchButtonText}>
            {isRegistering ? t('authAlreadyHaveAccount') : t('authNoAccount')}
          </Text>
        </Pressable>

        {!isRegistering && (
          <View style={styles.hint}>
            <Text style={styles.hintText}>{t('authDemoAccounts')}</Text>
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
    color: '#111827',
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
  buttonPressed: {
    opacity: 0.9,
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
  switchButtonPressed: {
    opacity: 0.8,
  },
  switchButtonText: {
    color: '#007AFF',
    fontSize: 14,
  },
});
