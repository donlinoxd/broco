import { Platform } from 'react-native'

export const Colors = {
    // Brand greens (gradient header: dark → DEFAULT)
    brandDark:    '#243F20',   // broccoli-700 — gradient start
    brandDefault: '#2E5624',   // broccoli-600 — gradient end
    brandLight:   '#3B6E2E',   // broccoli-500 — primary action
    brandPale:    '#E4F0E1',   // broccoli-100 — tinted backgrounds

    // Page
    pageBg:       '#F4F4F4',   // light grey page background
    cardBg:       '#FFFFFF',   // white card background

    // Text
    textPrimary:   '#1A2E18',
    textSecondary: '#4A7040',
    textMuted:     '#999999',

    // Macro accents
    protein: '#FF7043',
    carbs:   '#F9A825',
    fat:     '#00ACC1',
    water:   '#00ACC1',
} as const

export const Fonts = Platform.select({
    ios: {
        sans:       'Roboto_400Regular',
        sansMedium: 'Roboto_500Medium',
        sansBold:   'Roboto_700Bold',
        mono:       'ui-monospace',
    },
    default: {
        sans:       'Roboto_400Regular',
        sansMedium: 'Roboto_500Medium',
        sansBold:   'Roboto_700Bold',
        mono:       'monospace',
    },
})

export const Spacing = {
    xs:  4,
    sm:  8,
    md:  16,
    lg:  24,
    xl:  32,
    xxl: 64,
} as const

// Card style constants (used in StyleSheet.create calls)
export const CardStyle = {
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 3,
} as const
