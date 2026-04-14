const APP_ENV = process.env.APP_ENV || 'development';
const API_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:4000';

const IOS_BUNDLE_ID =
  process.env.IOS_BUNDLE_ID ||
  (APP_ENV === 'production'
    ? 'com.techelearn.student'
    : 'com.techelearn.student.dev');

const ANDROID_PACKAGE =
  process.env.ANDROID_PACKAGE ||
  (APP_ENV === 'production'
    ? 'com.techelearn.student'
    : 'com.techelearn.student.dev');

module.exports = {
  expo: {
    name: APP_ENV === 'production' ? 'Tech E-Learn Student' : `Tech E-Learn Student (${APP_ENV})`,
    slug: 'tech-elearn-student',
    version: '1.0.0',
    orientation: 'portrait',
    userInterfaceStyle: 'automatic',
    jsEngine: 'hermes',
    ios: {
      supportsTablet: true,
      bundleIdentifier: IOS_BUNDLE_ID,
    },
    android: {
      package: ANDROID_PACKAGE,
      adaptiveIcon: {
        backgroundColor: '#0A0A0A'
      }
    },
    extra: {
      appEnv: APP_ENV,
      apiUrl: API_URL,
      eas: {
        projectId: process.env.EAS_PROJECT_ID || 'REPLACE_WITH_EAS_PROJECT_ID'
      }
    }
  }
};
