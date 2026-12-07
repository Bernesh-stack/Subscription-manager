import { Pressable, Text, View } from 'react-native'
import { Link } from 'expo-router'

const Signin = () => {
  return (
    <View className="flex-1 items-center justify-center bg-white">
      <Text className="text-2xl font-bold text-black">Sign In</Text>
      <Link href="/sign-up" asChild>
        <Pressable className="mt-4 rounded-lg bg-blue-600 p-4">
          <Text className="font-bold text-white">Go to Sign Up</Text>
        </Pressable>
      </Link>
    </View>
  )
}

export default Signin