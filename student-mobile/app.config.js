const APP_ENV = process.env.APP_ENV || 'development';
const API_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:4000';

module.exports = {
  expo: {
    name: APP_ENV === 'production' ? 'Tech E-Learn Student' : `Tech E-Learn Student (${APP_ENV})`,
    slug: 'tech-elearn-student',
    version: '1.0.0',
    jsEngine: 'hermes',
    updates: {
      url: 'https://u.expo.dev/3eaa02be-1e04-4adc-8039-db3e6c60aff6'
    },
    runtimeVersion: '1.0.0',
    extra: {
      appEnv: APP_ENV,
      apiUrl: API_URL,
      eas: {
        projectId: '3eaa02be-1e04-4adc-8039-db3e6c60aff6'
      }
    }
  }
};
