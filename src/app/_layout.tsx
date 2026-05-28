import {
    Roboto_400Regular,
    Roboto_500Medium,
    Roboto_700Bold,
    Roboto_800ExtraBold,
    useFonts,
} from '@expo-google-fonts/roboto'
import { useMigrations } from 'drizzle-orm/expo-sqlite/migrator'
import { Stack } from 'expo-router'
import * as SplashScreen from 'expo-splash-screen'
import { useEffect } from 'react'
import { Text, View } from 'react-native'
import { db } from '@/lib/db'
import migrations from '@/lib/db/migrations/migrations'
import '@/global.css'

SplashScreen.preventAutoHideAsync()

export default function RootLayout() {
    const [fontsLoaded] = useFonts({
        Roboto_400Regular,
        Roboto_500Medium,
        Roboto_700Bold,
        Roboto_800ExtraBold,
    })
    const { success: dbReady, error: dbError } = useMigrations(db, migrations)

    useEffect(() => {
        if (fontsLoaded && dbReady) SplashScreen.hideAsync()
    }, [fontsLoaded, dbReady])

    if (dbError) {
        return (
            <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
                <Text>DB migration failed: {dbError.message}</Text>
            </View>
        )
    }

    if (!fontsLoaded || !dbReady) return null

    return <Stack screenOptions={{ headerShown: false }} />
}
