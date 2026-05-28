import { router } from 'expo-router'
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { setOnboardingDone } from '@/lib/storage/user'
import { Colors } from '@/constants/theme'

export default function AiDownloadScreen() {
  const insets = useSafeAreaInsets()

  function finish() {
    setOnboardingDone()
    router.replace('/(tabs)')
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24 }]}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.stepLabel}>Step 4 of 4</Text>
        <Text style={styles.title}>Meet Your Coach</Text>
      </View>

      {/* Mascot + info */}
      <View style={styles.body}>
        <Text style={styles.mascot}>🥦</Text>
        <Text style={styles.name}>Broco Coach</Text>
        <Text style={styles.description}>
          {`An AI that knows your goals and helps you hit them — completely offline and private.\nAsk anything about nutrition, get meal suggestions, and stay accountable.`}
        </Text>

        <View style={styles.infoRow}>
          <View style={styles.infoBadge}>
            <Text style={styles.infoBadgeText}>📵 100% Offline</Text>
          </View>
          <View style={styles.infoBadge}>
            <Text style={styles.infoBadgeText}>🔒 Private</Text>
          </View>
          <View style={styles.infoBadge}>
            <Text style={styles.infoBadgeText}>🆓 Free</Text>
          </View>
        </View>

        <Text style={styles.sizeNote}>~2.0 GB · Downloads once · Works forever offline</Text>
      </View>

      {/* Actions */}
      <View style={styles.actions}>
        <TouchableOpacity style={styles.downloadButton} onPress={finish} activeOpacity={0.85}>
          <Text style={styles.downloadButtonText}>Download Broco Coach</Text>
          <Text style={styles.downloadButtonSub}>~2.0 GB — requires Wi-Fi</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.skipButton} onPress={finish} activeOpacity={0.7}>
          <Text style={styles.skipText}>Skip for now — download later from Profile</Text>
        </TouchableOpacity>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  container:          { flex: 1, backgroundColor: Colors.brandDark, paddingHorizontal: 24 },
  header:             { marginBottom: 32 },
  stepLabel:          { fontSize: 12, fontFamily: 'Roboto_500Medium', color: 'rgba(255,255,255,0.6)', marginBottom: 4 },
  title:              { fontSize: 28, fontFamily: 'Roboto_700Bold', color: '#fff' },
  body:               { flex: 1, alignItems: 'center', justifyContent: 'center' },
  mascot:             { fontSize: 72, marginBottom: 16 },
  name:               { fontSize: 24, fontFamily: 'Roboto_700Bold', color: '#fff', marginBottom: 12 },
  description:        { fontSize: 15, fontFamily: 'Roboto_400Regular', color: 'rgba(255,255,255,0.8)', textAlign: 'center', lineHeight: 22, marginBottom: 24 },
  infoRow:            { flexDirection: 'row', gap: 8, marginBottom: 16 },
  infoBadge:          { backgroundColor: 'rgba(255,255,255,0.12)', borderRadius: 20, paddingVertical: 6, paddingHorizontal: 12 },
  infoBadgeText:      { fontSize: 12, fontFamily: 'Roboto_500Medium', color: '#fff' },
  sizeNote:           { fontSize: 12, fontFamily: 'Roboto_400Regular', color: 'rgba(255,255,255,0.5)' },
  actions:            { gap: 12 },
  downloadButton:     { backgroundColor: '#fff', borderRadius: 14, paddingVertical: 16, alignItems: 'center' },
  downloadButtonText: { fontSize: 17, fontFamily: 'Roboto_700Bold', color: Colors.brandDark },
  downloadButtonSub:  { fontSize: 12, fontFamily: 'Roboto_400Regular', color: Colors.textSecondary, marginTop: 2 },
  skipButton:         { paddingVertical: 12, alignItems: 'center' },
  skipText:           { fontSize: 14, fontFamily: 'Roboto_400Regular', color: 'rgba(255,255,255,0.6)', textDecorationLine: 'underline' },
})
