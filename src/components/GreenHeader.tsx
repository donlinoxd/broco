import { LinearGradient } from 'expo-linear-gradient'
import { StyleSheet, type ViewStyle } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Colors } from '@/constants/theme'

type Props = {
  children: React.ReactNode
  style?: ViewStyle
  /** Extra bottom padding below header content — use for overlap card effect */
  extraBottomPad?: number
}

export function GreenHeader({ children, style, extraBottomPad = 0 }: Props) {
  const insets = useSafeAreaInsets()

  return (
    <LinearGradient
      colors={[Colors.brandDark, Colors.brandDefault]}
      start={{ x: 0.1, y: 0 }}
      end={{ x: 0.9, y: 1 }}
      style={[
        styles.gradient,
        {
          paddingTop: insets.top + 12,
          paddingBottom: 20 + extraBottomPad,
        },
        style,
      ]}
    >
      {children}
    </LinearGradient>
  )
}

const styles = StyleSheet.create({
  gradient: {
    paddingHorizontal: 16,
    width: '100%',
  },
})
