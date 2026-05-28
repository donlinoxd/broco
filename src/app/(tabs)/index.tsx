import { ScrollView, Text, View } from 'react-native'
import { Card } from '@/components/Card'
import { GreenHeader } from '@/components/GreenHeader'

export default function HomeScreen() {
  return (
    <View className="flex-1 bg-page">
      <GreenHeader>
        <Text className="font-bold text-xl text-white">Good morning!</Text>
        <Text className="font-sans text-sm text-white/70">Wednesday, May 28</Text>
      </GreenHeader>
      <ScrollView className="flex-1 px-4 pt-4" contentContainerStyle={{ gap: 12 }}>
        <Card>
          <Text className="font-medium text-broccoli-500">Calories card — coming soon</Text>
        </Card>
        <Card>
          <Text className="font-medium text-broccoli-500">Macros card — coming soon</Text>
        </Card>
      </ScrollView>
    </View>
  )
}
