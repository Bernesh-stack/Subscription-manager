import { icons } from "@/constants/icons";
import { colors } from "@/constants/theme";
import { resolveSubscriptionIcon } from "@/lib/utils";
import { clsx } from "clsx";
import dayjs from "dayjs";
import { useEffect, useState } from "react";
import {
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";

const FREQUENCIES = ["Monthly", "Yearly"] as const;
type Frequency = (typeof FREQUENCIES)[number];

const CATEGORIES = [
  "Entertainment",
  "AI Tools",
  "Developer Tools",
  "Design",
  "Productivity",
  "Cloud",
  "Music",
  "Other",
] as const;

type Category = (typeof CATEGORIES)[number];

const CATEGORY_COLORS: Record<Category, string> = {
  Entertainment: "#fbd3c4",
  "AI Tools": "#b8d4e3",
  "Developer Tools": "#e8def8",
  Design: "#f5c542",
  Productivity: "#b8e8d0",
  Cloud: "#cde4f7",
  Music: "#f9d5e5",
  Other: "#f6eecf",
};

interface CreateSubscriptionModalProps {
  visible: boolean;
  onClose: () => void;
  onCreate: (subscription: Subscription) => void;
}

export function CreateSubscriptionModal({
  visible,
  onClose,
  onCreate,
}: CreateSubscriptionModalProps) {
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [frequency, setFrequency] = useState<Frequency>("Monthly");
  const [category, setCategory] = useState<Category>("Entertainment");
  const [nameError, setNameError] = useState<string | null>(null);
  const [priceError, setPriceError] = useState<string | null>(null);
  const [debouncedName, setDebouncedName] = useState("");
  const [iconFailed, setIconFailed] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedName(name);
      setIconFailed(false);
    }, 300);
    return () => clearTimeout(timer);
  }, [name]);

  const previewIcon = iconFailed
    ? icons.wallet
    : resolveSubscriptionIcon(debouncedName);

  const parsedPrice = Number(price);
  const isPriceValid =
    price.trim().length > 0 && Number.isFinite(parsedPrice) && parsedPrice > 0;
  const isFormValid = name.trim().length > 0 && isPriceValid;

  const resetForm = () => {
    setName("");
    setDebouncedName("");
    setIconFailed(false);
    setPrice("");
    setFrequency("Monthly");
    setCategory("Entertainment");
    setNameError(null);
    setPriceError(null);
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const handleSubmit = () => {
    const trimmedName = name.trim();
    const nextNameError = trimmedName ? null : "Subscription name is required.";
    const nextPriceError = isPriceValid
      ? null
      : "Enter a valid positive price.";

    setNameError(nextNameError);
    setPriceError(nextPriceError);

    if (nextNameError || nextPriceError) {
      return;
    }

    const now = dayjs();
    const renewal =
      frequency === "Yearly" ? now.add(1, "year") : now.add(1, "month");
    const slug =
      trimmedName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "") || "subscription";

    const newSubscription: Subscription = {
      id: `${slug}-${Date.now()}`,
      name: trimmedName,
      price: parsedPrice,
      currency: "USD",
      frequency,
      billing: frequency,
      category,
      status: "active",
      startDate: now.toISOString(),
      renewalDate: renewal.toISOString(),
      icon: iconFailed ? icons.wallet : resolveSubscriptionIcon(trimmedName),
      color: CATEGORY_COLORS[category],
    };

    onCreate(newSubscription);
    resetForm();
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={handleClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        className="flex-1"
      >
        <View className="modal-overlay">
          <Pressable className="flex-1" onPress={handleClose} />

          <View className="modal-container">
            <View className="modal-header">
              <Text className="modal-title">New Subscription</Text>
              <Pressable
                onPress={handleClose}
                className="modal-close"
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel="Close modal"
              >
                <Text className="modal-close-text">×</Text>
              </Pressable>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              <View className="modal-body">
                <View className="auth-field">
                  <Text className="auth-label">Name</Text>
                  <View className="flex-row items-center gap-3">
                    <View className="size-14 items-center justify-center rounded-2xl border border-border bg-card">
                      <Image
                        source={previewIcon}
                        className="size-9"
                        resizeMode="contain"
                        onError={() => setIconFailed(true)}
                      />
                    </View>
                    <TextInput
                      value={name}
                      onChangeText={(text) => {
                        setName(text);
                        if (nameError) setNameError(null);
                      }}
                      placeholder="e.g. Spotify, Notion, Netflix"
                      placeholderTextColor={colors.mutedForeground}
                      className={clsx(
                        "auth-input flex-1",
                        nameError && "auth-input-error"
                      )}
                      autoCapitalize="words"
                      returnKeyType="next"
                    />
                  </View>
                  {nameError ? (
                    <Text className="auth-error">{nameError}</Text>
                  ) : null}
                </View>

                <View className="auth-field">
                  <Text className="auth-label">Price (USD)</Text>
                  <TextInput
                    value={price}
                    onChangeText={(text) => {
                      setPrice(text);
                      if (priceError) setPriceError(null);
                    }}
                    placeholder="0.00"
                    placeholderTextColor={colors.mutedForeground}
                    keyboardType="decimal-pad"
                    className={clsx(
                      "auth-input",
                      priceError && "auth-input-error"
                    )}
                    returnKeyType="done"
                  />
                  {priceError ? (
                    <Text className="auth-error">{priceError}</Text>
                  ) : null}
                </View>

                <View className="auth-field">
                  <Text className="auth-label">Frequency</Text>
                  <View className="picker-row">
                    {FREQUENCIES.map((option) => {
                      const isActive = frequency === option;
                      return (
                        <Pressable
                          key={option}
                          onPress={() => setFrequency(option)}
                          className={clsx(
                            "picker-option",
                            isActive && "picker-option-active"
                          )}
                          accessibilityRole="button"
                          accessibilityState={{ selected: isActive }}
                        >
                          <Text
                            className={clsx(
                              "picker-option-text",
                              isActive && "picker-option-text-active"
                            )}
                          >
                            {option}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>

                <View className="auth-field">
                  <Text className="auth-label">Category</Text>
                  <View className="category-scroll">
                    {CATEGORIES.map((item) => {
                      const isActive = category === item;
                      return (
                        <Pressable
                          key={item}
                          onPress={() => setCategory(item)}
                          className={clsx(
                            "category-chip",
                            isActive && "category-chip-active"
                          )}
                          accessibilityRole="button"
                          accessibilityState={{ selected: isActive }}
                        >
                          <Text
                            className={clsx(
                              "category-chip-text",
                              isActive && "category-chip-text-active"
                            )}
                          >
                            {item}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>

                <Pressable
                  onPress={handleSubmit}
                  disabled={!isFormValid}
                  className={clsx(
                    "auth-button",
                    !isFormValid && "auth-button-disabled"
                  )}
                  accessibilityRole="button"
                  accessibilityState={{ disabled: !isFormValid }}
                >
                  <Text className="auth-button-text">Add Subscription</Text>
                </Pressable>
              </View>
            </ScrollView>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
