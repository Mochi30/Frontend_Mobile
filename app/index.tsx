import { Redirect } from 'expo-router';

export default function Index() {
  // Show brand splash first, then route to onboarding/login/main based on session.
  return <Redirect href="/(auth)/splash" />;
}
