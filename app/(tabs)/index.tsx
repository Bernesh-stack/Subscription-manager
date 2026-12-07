
import "@/global.css";
import { Link } from "expo-router";
import { Pressable, Text, View } from "react-native";

export default function Index() {
  return (
    <View className="flex-1 items-center justify-center bg-background">
      <Text className="text-xl font-bold text-success">
        Welcome to NativeWind!
      </Text>

      <Link href="/onboarding" asChild>
        <Pressable className="mt-5 rounded-lg bg-blue-600 p-4">
          <Text className="font-bold text-white">Go to Onboarding</Text>
        </Pressable>
      </Link>

      <Link href="/sign-in" asChild>
        <Pressable className="mt-5 rounded-lg bg-blue-600 p-4">
          <Text className="font-bold text-white">Go to Signin</Text>
        </Pressable>
      </Link>

      <Link href="/sign-up" asChild>
        <Pressable className="mt-5 rounded-lg bg-black p-4">
          <Text className="font-bold text-white">Go to Signup</Text>
        </Pressable>
      </Link>

      <Link href="/subscriptions/spotify">
        <Text>Spotify Subscription</Text>
      </Link>


    </View>
  );
}
