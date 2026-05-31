import { FABTabButton } from '@/components/FABTabButton'
import { Colors } from '@/constants/theme'
import { Tabs } from 'expo-router'
import { Platform, StyleSheet, Text } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

function TabIcon({ emoji, focused }: { emoji: string; focused: boolean }) {
    return <Text style={{ fontSize: 22, opacity: focused ? 1 : 0.45 }}>{emoji}</Text>
}

export default function TabLayout() {
    const insets = useSafeAreaInsets()

    return (
        <Tabs
            screenOptions={{
                headerShown: false,
                tabBarStyle: [styles.tabBar, { paddingBottom: styles.tabBar.paddingBottom + insets.bottom + 30 }],
                tabBarActiveTintColor: Colors.brandLight,
                tabBarInactiveTintColor: Colors.textMuted,
                tabBarLabelStyle: styles.tabLabel,
            }}
        >
            <Tabs.Screen
                name='index'
                options={{
                    title: 'Home',
                    tabBarIcon: ({ focused }) => <TabIcon emoji='🏠' focused={focused} />,
                }}
            />
            <Tabs.Screen
                name='log'
                options={{
                    title: '',
                    tabBarButton: (props) => <FABTabButton onPress={props.onPress} />,
                }}
            />
            <Tabs.Screen
                name='insights'
                options={{
                    title: 'Insights',
                    tabBarIcon: ({ focused }) => <TabIcon emoji='📈' focused={focused} />,
                }}
            />
            <Tabs.Screen
                name='coach'
                options={{
                    title: 'Coach',
                    tabBarIcon: ({ focused }) => <TabIcon emoji='💬' focused={focused} />,
                }}
            />
            <Tabs.Screen
                name='profile'
                options={{
                    title: 'Profile',
                    tabBarIcon: ({ focused }) => <TabIcon emoji='👤' focused={focused} />,
                }}
            />
        </Tabs>
    )
}

const styles = StyleSheet.create({
    tabBar: {
        backgroundColor: '#fff',
        borderTopColor: 'rgba(0,0,0,0.06)',
        borderTopWidth: StyleSheet.hairlineWidth,
        height: Platform.OS === 'android' ? 64 : 80,
        paddingBottom: Platform.OS === 'android' ? 8 : 20,
        paddingTop: 8,
    },
    tabLabel: {
        fontFamily: 'Roboto_500Medium',
        fontSize: 11,
        marginTop: 2,
    },
})
