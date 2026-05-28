import { StyleSheet, View, type ViewStyle } from 'react-native'
import { CardStyle } from '@/constants/theme'

type Props = {
  children: React.ReactNode
  style?: ViewStyle
  /** Remove default padding for cards with full-bleed content */
  noPadding?: boolean
}

export function Card({ children, style, noPadding = false }: Props) {
  return (
    <View style={[styles.card, !noPadding && styles.padding, style]}>
      {children}
    </View>
  )
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#fff',
    borderRadius: CardStyle.borderRadius,
    shadowColor: CardStyle.shadowColor,
    shadowOffset: CardStyle.shadowOffset,
    shadowOpacity: CardStyle.shadowOpacity,
    shadowRadius: CardStyle.shadowRadius,
    elevation: CardStyle.elevation,
  },
  padding: {
    padding: 14,
  },
})
