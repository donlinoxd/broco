import { TouchableOpacity, View, StyleSheet } from 'react-native'
import { Colors } from '@/constants/theme'

type Props = {
  onPress?: ((...args: any[]) => void) | null
  onLongPress?: () => void
}

export function FABTabButton({ onPress }: Props) {
  return (
    <View style={styles.container}>
      <TouchableOpacity style={styles.fab} onPress={onPress ?? undefined} activeOpacity={0.85}>
        <View style={styles.plus}>
          {/* Horizontal bar */}
          <View style={[styles.bar, styles.horizontal]} />
          {/* Vertical bar */}
          <View style={[styles.bar, styles.vertical]} />
        </View>
      </TouchableOpacity>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fab: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: Colors.brandLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  plus: {
    width: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bar: {
    position: 'absolute',
    backgroundColor: '#fff',
    borderRadius: 2,
  },
  horizontal: {
    width: 18,
    height: 2.5,
  },
  vertical: {
    width: 2.5,
    height: 18,
  },
})
