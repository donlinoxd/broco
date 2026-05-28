import { Platform } from 'react-native'

export const Colors = {
    light: {
        text: '#1A2E18',
        background: '#F5FAF4',
        backgroundElement: '#E4F0E1',
        backgroundSelected: '#CEEAC9',
        textSecondary: '#4A7040',
        primary: '#3B6E2E',
    },
    dark: {
        text: '#E4F0E1',
        background: '#0E1F0C',
        backgroundElement: '#1A3317',
        backgroundSelected: '#243F20',
        textSecondary: '#8BBF7E',
        primary: '#6AAF58',
    },
} as const

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark

export const Fonts = Platform.select({
    ios: {
        sans: 'Roboto_400Regular',
        sansMedium: 'Roboto_500Medium',
        sansBold: 'Roboto_700Bold',
        mono: 'ui-monospace',
    },
    default: {
        sans: 'Roboto_400Regular',
        sansMedium: 'Roboto_500Medium',
        sansBold: 'Roboto_700Bold',
        mono: 'monospace',
    },
    web: {
        sans: 'Roboto_400Regular',
        sansMedium: 'Roboto_500Medium',
        sansBold: 'Roboto_700Bold',
        mono: 'var(--font-mono)',
    },
})

export const Spacing = {
    half: 2,
    one: 4,
    two: 8,
    three: 16,
    four: 24,
    five: 32,
    six: 64,
} as const

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0
export const MaxContentWidth = 800
