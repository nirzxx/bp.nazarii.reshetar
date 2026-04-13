import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { View, Text, TextInput, TouchableOpacity, StyleSheet } from 'react-native';
import { AuthProvider, useAuth } from 'src/store/AuthContext';
import { ThemeProvider } from 'src/styles/ThemeProvider';
import TeacherAdminScreen from 'src/web/teacher/admin/TeacherAdminScreen';
import LessonEditScreen from 'src/web/teacher/admin/LessonEditScreen';
import TeacherQuizEditScreen from 'src/screens/teacher/QuizEditScreen';
import TeacherProfileSettingsScreen from 'src/screens/teacher/TeacherProfileSettingsScreen';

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
  const { isAuthReady, isLoggedIn, role } = useAuth();

  if (!isAuthReady) {
    return (
      <View style={styles.container}>
        <View style={styles.card}>
          <Text style={styles.subtitle}>Obnovuje sa relácia...</Text>
        </View>
      </View>
    );
  }

  return (
    <Stack.Navigator>
      {!isLoggedIn || role !== 'teacher' ? (
        <Stack.Screen
          name="Login"
          component={LoginScreen}
          initialParams={
            role !== 'teacher'
              ? { accessDeniedMessage: 'Prístup zamietnutý. Prihláste sa učiteľským účtom.' }
              : undefined
          }
          options={{ headerShown: false }}
        />
      ) : (
        <>
          <Stack.Screen name="TeacherAdmin" component={TeacherAdminScreen} options={{ headerShown: false }} />
          <Stack.Screen name="TeacherProfileSettings" component={TeacherProfileSettingsScreen} options={{ title: 'Nastavenia profilu' }} />
          <Stack.Screen name="EditLesson" component={LessonEditScreen} options={{ title: 'Upraviť lekciu' }} />
          <Stack.Screen name="EditQuiz" component={TeacherQuizEditScreen} options={{ title: 'Upraviť kvíz' }} />
        </>
      )}
    </Stack.Navigator>
  );
}

function LoginScreen({ route }: any) {
  const { login, register } = useAuth();
  const [isRegistering, setIsRegistering] = React.useState(false);
  // залишаємо лише одне оголошення email
  const [fullName, setFullName] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [email, setEmail] = React.useState('');
  const [registrationCode, setRegistrationCode] = React.useState('');
  const [error, setError] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);

  React.useEffect(() => {
    if (route?.params?.accessDeniedMessage) {
      setError(route.params.accessDeniedMessage);
    }
  }, [route?.params?.accessDeniedMessage]);

  const handleLogin = async () => {
    try {
      setError(null);
      if (!email || !password) {
        setError('Zadajte e-mail a heslo');
        return;
      }
      setLoading(true);
      await login(email, password);
    } catch (e: any) {
      setError(e.message || 'Prihlásenie zlyhalo');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async () => {
    try {
      setError(null);

      if (!fullName || !password || !email || !registrationCode) {
        setError('Všetky polia sú povinné');
        return;
      }

      setLoading(true);
      await register(fullName, password, email, registrationCode);
      await login(email, password);
    } catch (e: any) {
      setError(e.message || 'Registrácia zlyhala');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.title}>Tech E-Learn</Text>
        <Text style={styles.subtitle}>{isRegistering ? 'Registrácia učiteľa' : 'Prihlásenie do učiteľskej webovej aplikácie'}</Text>



        {isRegistering && (
          <>
            <TextInput
              placeholder="Celé meno"
              value={fullName}
              onChangeText={setFullName}
              style={styles.input}
              autoCapitalize="words"
            />
            <TextInput
              placeholder="E-mail"
              value={email}
              onChangeText={setEmail}
              style={styles.input}
              autoCapitalize="none"
              keyboardType="email-address"
            />
            <TextInput
              placeholder="Registračný kód učiteľa"
              value={registrationCode}
              onChangeText={setRegistrationCode}
              style={styles.input}
              autoCapitalize="none"
            />
          </>
        )}

        {!isRegistering && (
          <TextInput
            placeholder="E-mail"
            value={email}
            onChangeText={setEmail}
            style={styles.input}
            autoCapitalize="none"
            keyboardType="email-address"
          />
        )}
        <TextInput
          placeholder="Heslo"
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
            {loading ? (isRegistering ? 'Registruje sa...' : 'Prihlasuje sa...') : (isRegistering ? 'Registrovať' : 'Prihlásiť sa')}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.switchButton}
          onPress={() => {
            setIsRegistering(!isRegistering);
            setError(null);
          }}
          disabled={loading}
        >
          <Text style={styles.switchButtonText}>
            {isRegistering ? 'Už máte účet? Prihláste sa' : 'Potrebujete učiteľský účet? Zaregistrujte sa pomocou kódu'}
          </Text>
        </TouchableOpacity>

        <View style={styles.hint}>
          <Text style={styles.hintText}>Demo účet: teacher1/teacher123</Text>
        </View>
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
    maxWidth: 420,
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
  },
  switchButton: {
    marginTop: 12,
    alignItems: 'center',
  },
  switchButtonText: {
    color: '#007AFF',
    fontSize: 14,
  },
  error: {
    color: '#D93025',
    marginBottom: 12,
    textAlign: 'center',
  },
  hint: {
    marginTop: 16,
  },
  hintText: {
    color: '#666',
    textAlign: 'center',
  },
});
