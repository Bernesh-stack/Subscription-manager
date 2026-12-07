import { Link, useLocalSearchParams } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

const SubscriptionDetails = () => {
    const { id } = useLocalSearchParams<{ id: string }>();

    return (
        <View>
            <Text>{id}</Text>
            <Link href="/">GO back</Link>
        </View>
    )
}

export default SubscriptionDetails;