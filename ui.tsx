import React from "react";
import {
  Pressable,
  Text,
  StyleSheet,
  TextInput,
  TextInputProps,
  View,
} from "react-native";
import Icon from "@expo/vector-icons/Ionicons";
export type Glyph = React.ComponentProps<typeof Icon>["name"];
export const ink = "#122f42",
  teal = "#00695e",
  muted = "#506476",
  pale = "#e1f3ee",
  red = "#ab293a";
export const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: "#f3f6f8" },
  body: { padding: 20, gap: 16, paddingBottom: 90 },
  title: { fontSize: 28, fontWeight: "800", letterSpacing: -0.8, color: ink },
  label: { fontSize: 16, fontWeight: "700", color: ink },
  small: { fontSize: 14, color: muted, lineHeight: 21 },
  card: {
    padding: 16,
    gap: 10,
    borderRadius: 18,
    backgroundColor: "white",
    borderWidth: 1,
    borderColor: "#dce5e9",
  },
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  input: {
    borderWidth: 1,
    borderColor: "#adbec8",
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    minHeight: 50,
    color: ink,
    fontSize: 16,
    backgroundColor: "white",
  },
  btn: {
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 14,
    minHeight: 48,
    borderRadius: 13,
    flexDirection: "row",
    gap: 7,
  },
  error: { color: red, fontSize: 14 },
  photo: {
    width: "100%",
    height: 215,
    borderRadius: 14,
    backgroundColor: "#dee8eb",
  },
  badge: {
    fontSize: 12,
    fontWeight: "700",
    paddingVertical: 5,
    paddingHorizontal: 9,
    borderRadius: 8,
    overflow: "hidden",
    alignSelf: "flex-start",
  },
});
export function Button({
  label,
  action,
  icon,
  secondary,
  danger,
  disabled,
}: {
  label: string;
  action: () => void;
  icon?: Glyph;
  secondary?: boolean;
  danger?: boolean;
  disabled?: boolean;
}) {
  const color = danger ? red : secondary ? teal : "white";
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={action}
      style={({ pressed }) => [
        s.btn,
        {
          backgroundColor: danger ? "#ffeaed" : secondary ? pale : teal,
          opacity: disabled || pressed ? 0.55 : 1,
        },
      ]}
    >
      {icon && <Icon name={icon} size={19} color={color} />}
      <Text style={{ fontWeight: "700", color, fontSize: 15 }}>{label}</Text>
    </Pressable>
  );
}
export function Field({
  label,
  error,
  ...props
}: TextInputProps & { label: string; error?: string }) {
  return (
    <View style={{ gap: 6 }}>
      <Text style={s.label}>{label}</Text>
      <TextInput
        {...props}
        accessibilityLabel={label}
        placeholderTextColor={muted}
        style={[
          s.input,
          props.multiline && { minHeight: 105, textAlignVertical: "top" },
          !!error && { borderColor: red },
        ]}
      />
      {!!error && <Text style={s.error}>{error}</Text>}
    </View>
  );
}
export function Options({
  values,
  value,
  change,
}: {
  values: readonly string[];
  value: string;
  change: (v: string) => void;
}) {
  return (
    <View style={s.wrap}>
      {values.map((v) => (
        <Button
          key={v}
          label={v}
          secondary={value !== v}
          action={() => change(v)}
        />
      ))}
    </View>
  );
}
export function Badge({ status }: { status: string }) {
  const [color, backgroundColor] =
    status === "Pendiente"
      ? ["#834300", "#ffedcb"]
      : status === "En revisión"
        ? ["#244b96", "#e4ecff"]
        : [teal, pale];
  return <Text style={[s.badge, { color, backgroundColor }]}>{status}</Text>;
}
