import { Redirect } from 'expo-router'
import { isOnboardingDone } from '@/lib/storage/user'

export default function Index() {
  return isOnboardingDone()
    ? <Redirect href="/(tabs)" />
    : <Redirect href="/onboarding/welcome" />
}
