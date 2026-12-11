import SubscriptionCard from "@/app/components/SubscriptionCard";
import { HOME_SUBSCRIPTIONS } from "@/constants/data";
import { colors } from "@/constants/theme";
import { formatCurrency } from "@/lib/utils";
import { clsx } from "clsx";
import { styled } from "nativewind";
import { useMemo, useState } from "react";
import { FlatList, Pressable, Text, View } from "react-native";
import { SafeAreaView as RNSafeAreaView } from "react-native-safe-area-context";
import Svg, { Circle, G } from "react-native-svg";

const SafeAreaView = styled(RNSafeAreaView);

type ChartType = "bar" | "pie";

const PIE_SIZE = 180;
const PIE_STROKE_WIDTH = 28;
const PIE_CENTER = PIE_SIZE / 2;
const PIE_RADIUS = (PIE_SIZE - PIE_STROKE_WIDTH) / 2;
const PIE_CIRCUMFERENCE = 2 * Math.PI * PIE_RADIUS;
const BAR_MAX_HEIGHT = 136;

export default function InsightsScreen() {
  const [chartType, setChartType] = useState<ChartType>("bar");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const sortedSubscriptions = useMemo(
    () => [...HOME_SUBSCRIPTIONS].sort((a, b) => b.price - a.price),
    []
  );

  const totalSpend = useMemo(
    () => sortedSubscriptions.reduce((sum, item) => sum + item.price, 0),
    [sortedSubscriptions]
  );

  const maxPrice = sortedSubscriptions[0]?.price || 1;

  const pieSlices = useMemo(() => {
    const safeTotal = totalSpend > 0 ? totalSpend : 1;

    return sortedSubscriptions.reduce<
      (Subscription & {
        percentage: number;
        sliceLength: number;
        strokeDashoffset: number;
        fillColor: string;
        cumulativeEnd: number;
      })[]
    >((acc, item) => {
      const prevEnd = acc.length > 0 ? acc[acc.length - 1].cumulativeEnd : 0;
      const ratio = item.price / safeTotal;
      const sliceLength = ratio * PIE_CIRCUMFERENCE;

      acc.push({
        ...item,
        percentage: Math.round(ratio * 100),
        sliceLength,
        strokeDashoffset: -prevEnd,
        fillColor: item.color || colors.accent,
        cumulativeEnd: prevEnd + sliceLength,
      });

      return acc;
    }, []);
  }, [sortedSubscriptions, totalSpend]);

  const handleToggle = (id: string) => {
    setExpandedId((current) => (current === id ? null : id));
  };

  return (
    <SafeAreaView className="flex-1 bg-background px-5 pt-5">
      <FlatList
        ListHeaderComponent={
          <>
            <View className="mb-4 flex-row items-center justify-between">
              <Text className="text-2xl font-sans-bold text-primary">
                Insights
              </Text>
              <Text className="text-sm font-sans-semibold text-muted-foreground">
                {sortedSubscriptions.length} subscriptions
              </Text>
            </View>

            <View className="mb-4 rounded-3xl border border-border bg-card p-5">
              <View className="mb-4 flex-row items-baseline justify-between">
                <View>
                  <Text className="text-sm font-sans-semibold text-muted-foreground">
                    Total Spend
                  </Text>
                  <Text className="mt-1 text-3xl font-sans-extrabold text-primary">
                    {formatCurrency(totalSpend)}
                  </Text>
                </View>
                {sortedSubscriptions[0] ? (
                  <View className="items-end">
                    <Text className="text-xs font-sans-medium text-muted-foreground">
                      Highest
                    </Text>
                    <Text className="text-sm font-sans-bold text-accent">
                      {sortedSubscriptions[0].name}
                    </Text>
                  </View>
                ) : null}
              </View>

              <View className="picker-row mb-5">
                <Pressable
                  onPress={() => setChartType("bar")}
                  className={clsx(
                    "picker-option",
                    chartType === "bar" && "picker-option-active"
                  )}
                  accessibilityRole="button"
                  accessibilityState={{ selected: chartType === "bar" }}
                >
                  <Text
                    className={clsx(
                      "picker-option-text",
                      chartType === "bar" && "picker-option-text-active"
                    )}
                  >
                    Bar Chart
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => setChartType("pie")}
                  className={clsx(
                    "picker-option",
                    chartType === "pie" && "picker-option-active"
                  )}
                  accessibilityRole="button"
                  accessibilityState={{ selected: chartType === "pie" }}
                >
                  <Text
                    className={clsx(
                      "picker-option-text",
                      chartType === "pie" && "picker-option-text-active"
                    )}
                  >
                    Pie Chart
                  </Text>
                </Pressable>
              </View>

              {chartType === "bar" ? (
                <View>
                  <View
                    className="flex-row items-end justify-between gap-3 border-b border-border pb-3"
                    style={{ height: BAR_MAX_HEIGHT + 36 }}
                  >
                    {sortedSubscriptions.map((item) => {
                      const barHeight = Math.max(
                        12,
                        Math.round((item.price / maxPrice) * BAR_MAX_HEIGHT)
                      );
                      const shortName = item.name.split(" ")[0];

                      return (
                        <View
                          key={item.id}
                          className="flex-1 items-center justify-end"
                        >
                          <Text
                            className="mb-1.5 text-xs font-sans-bold text-primary"
                            numberOfLines={1}
                          >
                            {formatCurrency(item.price, item.currency)}
                          </Text>
                          <View
                            className="w-full max-w-[44px] rounded-t-xl"
                            style={{
                              height: barHeight,
                              backgroundColor: item.color || colors.accent,
                            }}
                          />
                          <Text
                            className="mt-2 text-xs font-sans-semibold text-muted-foreground"
                            numberOfLines={1}
                          >
                            {shortName}
                          </Text>
                        </View>
                      );
                    })}
                  </View>
                </View>
              ) : (
                <View className="items-center">
                  <View
                    className="items-center justify-center"
                    style={{ width: PIE_SIZE, height: PIE_SIZE }}
                  >
                    <Svg width={PIE_SIZE} height={PIE_SIZE}>
                      <G
                        rotation={-90}
                        origin={`${PIE_CENTER}, ${PIE_CENTER}`}
                      >
                        {pieSlices.map((slice) => (
                          <Circle
                            key={slice.id}
                            cx={PIE_CENTER}
                            cy={PIE_CENTER}
                            r={PIE_RADIUS}
                            stroke={slice.fillColor}
                            strokeWidth={PIE_STROKE_WIDTH}
                            strokeDasharray={`${slice.sliceLength} ${PIE_CIRCUMFERENCE}`}
                            strokeDashoffset={slice.strokeDashoffset}
                            fill="none"
                          />
                        ))}
                      </G>
                    </Svg>
                    <View className="absolute items-center">
                      <Text className="text-xs font-sans-semibold text-muted-foreground">
                        Total
                      </Text>
                      <Text className="text-base font-sans-extrabold text-primary">
                        {formatCurrency(totalSpend)}
                      </Text>
                    </View>
                  </View>

                  <View className="mt-5 w-full gap-2.5">
                    {pieSlices.map((slice) => (
                      <View
                        key={slice.id}
                        className="flex-row items-center justify-between"
                      >
                        <View className="flex-1 flex-row items-center gap-2.5">
                          <View
                            className="size-3 rounded-full"
                            style={{ backgroundColor: slice.fillColor }}
                          />
                          <Text
                            className="flex-1 text-sm font-sans-semibold text-primary"
                            numberOfLines={1}
                          >
                            {slice.name}
                          </Text>
                        </View>
                        <Text className="text-sm font-sans-bold text-primary">
                          {formatCurrency(slice.price, slice.currency)}{" "}
                          <Text className="text-xs font-sans-medium text-muted-foreground">
                            ({slice.percentage}%)
                          </Text>
                        </Text>
                      </View>
                    ))}
                  </View>
                </View>
              )}
            </View>

            <View className="my-4 flex-row items-center justify-between">
              <Text className="list-title">By Highest Amount</Text>
              <Text className="text-xs font-sans-semibold text-muted-foreground">
                High to low
              </Text>
            </View>
          </>
        }
        data={sortedSubscriptions}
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
        contentContainerClassName="pb-24"
        ListEmptyComponent={
          <Text className="home-empty-state text-center">
            No subscriptions available
          </Text>
        }
      />
    </SafeAreaView>
  );
}
