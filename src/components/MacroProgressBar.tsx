import { StyleSheet, Text, View } from 'react-native'

type Props = {
  label: string
  current: number
  target: number
  unit?: string
  color: string
}

export function MacroProgressBar({ label, current, target, unit = 'g', color }: Props) {
  const pct = target > 0 ? Math.min(current / target, 1) : 0
  const remaining = Math.max(0, target - current)

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.label}>{label}</Text>
        <Text style={styles.values}>
          <Text style={[styles.current, { color }]}>{current}{unit}</Text>
          <Text style={styles.target}> / {target}{unit}</Text>
        </Text>
      </View>
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${pct * 100}%`, backgroundColor: color }]} />
      </View>
      <Text style={styles.remaining}>{remaining}{unit} remaining</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  container:  { marginBottom: 12 },
  header:     { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  label:      { fontSize: 13, fontFamily: 'Roboto_500Medium', color: '#555' },
  values:     { fontSize: 12 },
  current:    { fontFamily: 'Roboto_700Bold', fontSize: 13 },
  target:     { fontFamily: 'Roboto_400Regular', color: '#aaa' },
  track:      { height: 6, backgroundColor: '#f0f0f0', borderRadius: 3, overflow: 'hidden' },
  fill:       { height: '100%', borderRadius: 3 },
  remaining:  { fontSize: 10, color: '#bbb', fontFamily: 'Roboto_400Regular', marginTop: 3 },
})
