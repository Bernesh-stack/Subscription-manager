import SubscriptionCard from "@/app/components/SubscriptionCard";
import { HOME_SUBSCRIPTIONS } from "@/constants/data";
import { colors } from "@/constants/theme";
import { styled } from "nativewind";
import { useMemo, useState } from "react";
import { FlatList, Pressable, Text, TextInput, View } from "react-native";
import { SafeAreaView as RNSafeAreaView } from "react-native-safe-area-context";

const SafeAreaView = styled(RNSafeAreaView);

export default function SubscriptionsScreen() {
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const filteredSubscriptions = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return HOME_SUBSCRIPTIONS;

    return HOME_SUBSCRIPTIONS.filter((item) =>
      [item.name, item.category, item.plan, item.billing, item.status]
        .filter(Boolean)
        .some((field) => field!.toLowerCase().includes(query))
    );
  }, [searchQuery]);

  const handleToggle = (id: string) => {
    setExpandedId((current) => (current === id ? null : id));
  };

  return (
    <SafeAreaView className="flex-1 bg-background px-5 pt-5">
      <View className="mb-4 flex-row items-center justify-between">
        <Text className="text-2xl font-sans-bold text-primary">
          Subscriptions
        </Text>
        <Text className="text-sm font-sans-semibold text-muted-foreground">
          {filteredSubscriptions.length} of {HOME_SUBSCRIPTIONS.length}
        </Text>
      </View>

      <View className="mb-5 flex-row items-center rounded-2xl border border-border bg-card px-4 py-3">
        <TextInput
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder="Search by name, category, plan, or status..."
          placeholderTextColor={colors.mutedForeground}
          className="flex-1 text-base font-sans-medium text-primary"
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="search"
        />
        {searchQuery.length > 0 && (
          <Pressable
            onPress={() => setSearchQuery("")}
            className="ml-2 rounded-full bg-muted px-2.5 py-1"
            hitSlop={8}
          >
            <Text className="text-xs font-sans-bold text-primary">Clear</Text>
          </Pressable>
        )}
      </View>

      <FlatList
        data={filteredSubscriptions}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <SubscriptionCard
            {...item}
            expanded={expandedId === item.id}
            onPress={() => handleToggle(item.id)}
          />
        )}
        extraData={expandedId}
        ItemSeparatorComponent={() => <View className="h-4" />}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerClassName="pb-24"
        ListEmptyComponent={
          <Text className="home-empty-state text-center">
            No subscriptions match &ldquo;{searchQuery.trim()}&rdquo;
          </Text>
        }
      />
    </SafeAreaView>
  );
}
