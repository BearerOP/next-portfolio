import { useCallback, useState } from "react";
import { Image, Pressable, StyleSheet, Text, View, type AccessibilityActionEvent } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  cancelAnimation,
  Extrapolation,
  interpolate,
  runOnJS,
  useAnimatedReaction,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";
import { APP_ICONS, type AppIconId, type AppIconOption } from "./app-icons";
import { useAppIcon } from "./use-app-icon";

const ICON_SIZE = 112;
/** Distance between two icons' centres. */
const ICON_GAP = 148;
/** A release faster than this (points per second) moves on even after a short drag. */
const FLICK_VELOCITY = 400;
/** Past the first or last icon the drag follows the finger at this share of its speed. */
const END_RESISTANCE = 0.25;
const SPRING = { damping: 22, stiffness: 220, mass: 1 };

export interface AppIconPickerProps {
  /** The icons to offer, e.g. `availableAppIcons(inSeason)`. Defaults to all of them. */
  icons?: readonly AppIconOption[];
  /** Called when the system refuses a change. The icon is already back to the old one. */
  onError?: (error: unknown) => void;
}

/**
 * A carousel of app icons with the name of the one in front and a button to
 * use it. One shared value, `progress`, says where the carousel is, in
 * icons: 2.5 is halfway between the third and the fourth. Everything else is
 * derived from it.
 */
export function AppIconPicker({ icons = APP_ICONS, onError }: AppIconPickerProps) {
  const { selected, changing, change } = useAppIcon();
  const reduceMotion = useReducedMotion();
  const last = icons.length - 1;
  const [front, setFront] = useState(() => Math.max(0, icons.findIndex((icon) => icon.id === selected)));
  const progress = useSharedValue(front);
  const dragStart = useSharedValue(0);

  // The words follow whichever icon is nearest the front
  useAnimatedReaction(
    () => Math.min(last, Math.max(0, Math.round(progress.value))),
    (index, previous) => {
      if (index !== previous) runOnJS(setFront)(index);
    }
  );

  const goTo = useCallback(
    (index: number) => {
      const target = Math.min(last, Math.max(0, index));
      progress.value = reduceMotion ? withTiming(target, { duration: 180 }) : withSpring(target, SPRING);
    },
    [last, progress, reduceMotion]
  );

  const pan = Gesture.Pan()
    .activeOffsetX([-8, 8])
    .onBegin(() => {
      // It can be caught: a new drag starts from where the icons are, not from where they were heading
      cancelAnimation(progress);
      dragStart.value = progress.value;
    })
    .onUpdate((event) => {
      const raw = dragStart.value - event.translationX / ICON_GAP;
      // The ends resist
      if (raw < 0) progress.value = raw * END_RESISTANCE;
      else if (raw > last) progress.value = last + (raw - last) * END_RESISTANCE;
      else progress.value = raw;
    })
    .onEnd((event) => {
      // One icon per flick: velocity decides the direction, and the target is at most one step from the start
      const origin = Math.round(dragStart.value);
      let target = Math.round(progress.value);
      if (event.velocityX <= -FLICK_VELOCITY) target = origin + 1;
      else if (event.velocityX >= FLICK_VELOCITY) target = origin - 1;
      target = Math.min(origin + 1, Math.max(origin - 1, target));
      target = Math.min(last, Math.max(0, target));
      progress.value = reduceMotion
        ? withTiming(target, { duration: 180 })
        : withSpring(target, { ...SPRING, velocity: -event.velocityX / ICON_GAP });
    });

  // The words fade out halfway between two icons, so they change while they are invisible
  const wordsStyle = useAnimatedStyle(() => ({
    opacity: interpolate(Math.abs(progress.value - Math.round(progress.value)), [0, 0.5], [1, 0], Extrapolation.CLAMP),
  }));

  const icon = icons[front] ?? icons[0];
  const inUse = icon.id === selected;

  const use = (id: AppIconId) => {
    change(id).catch((error) => onError?.(error));
  };

  // For a screen reader the whole stage is one adjustable control: swipe up or down to step through the icons
  const onAccessibilityAction = (event: AccessibilityActionEvent) => {
    if (event.nativeEvent.actionName === "increment") goTo(front + 1);
    if (event.nativeEvent.actionName === "decrement") goTo(front - 1);
  };

  return (
    <View style={styles.root}>
      <GestureDetector gesture={pan}>
        <View
          style={styles.stage}
          accessible
          accessibilityRole="adjustable"
          accessibilityLabel="App icon"
          accessibilityValue={{ text: `${icon.name}, ${front + 1} of ${icons.length}. ${icon.subtitle}` }}
          accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
          onAccessibilityAction={onAccessibilityAction}
        >
          {icons.map((option, index) => (
            <IconCell key={option.id} option={option} index={index} progress={progress} onPress={() => goTo(index)} />
          ))}
        </View>
      </GestureDetector>

      <Animated.View style={[styles.words, wordsStyle]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <Text style={styles.name}>{icon.name}</Text>
        <Text style={styles.subtitle}>{icon.subtitle}</Text>
      </Animated.View>

      <View style={styles.dots} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {icons.map((option, index) => (
          <View key={option.id} style={[styles.dot, index === front && styles.dotActive]} />
        ))}
      </View>

      <Pressable
        onPress={() => use(icon.id)}
        disabled={inUse || changing}
        accessibilityRole="button"
        accessibilityState={{ disabled: inUse || changing, selected: inUse }}
        style={({ pressed }) => [styles.button, inUse && styles.buttonInUse, pressed && styles.buttonPressed]}
      >
        <Text style={[styles.buttonLabel, inUse && styles.buttonLabelInUse]}>{inUse ? "In use" : "Use this icon"}</Text>
      </Pressable>
    </View>
  );
}

interface IconCellProps {
  option: AppIconOption;
  index: number;
  progress: SharedValue<number>;
  onPress: () => void;
}

function IconCell({ option, index, progress, onPress }: IconCellProps) {
  const style = useAnimatedStyle(() => {
    const distance = index - progress.value;
    const away = Math.abs(distance);
    return {
      opacity: interpolate(away, [0, 1, 2], [1, 0.45, 0], Extrapolation.CLAMP),
      zIndex: away < 0.5 ? 1 : 0,
      transform: [
        { translateX: distance * ICON_GAP },
        { scale: interpolate(away, [0, 1], [1, 0.72], Extrapolation.CLAMP) },
      ],
    };
  });

  return (
    <Animated.View style={[styles.cell, style]}>
      {/* A tap on a neighbour brings it to the front; the stage is the accessible control */}
      <Pressable onPress={onPress} accessible={false}>
        <Image source={option.image} style={styles.icon} />
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: { alignItems: "center", gap: 20, paddingVertical: 24 },
  stage: { height: ICON_SIZE + 32, alignSelf: "stretch", alignItems: "center", justifyContent: "center", overflow: "hidden" },
  cell: { position: "absolute" },
  // 22.5% is the corner iOS draws on a Home Screen icon
  icon: { width: ICON_SIZE, height: ICON_SIZE, borderRadius: ICON_SIZE * 0.225 },
  words: { alignItems: "center", gap: 4, paddingHorizontal: 24 },
  name: { fontSize: 20, fontWeight: "600", color: "#111111" },
  subtitle: { fontSize: 14, color: "#6B6B6B", textAlign: "center" },
  dots: { flexDirection: "row", gap: 6 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: "#D4D4D4" },
  dotActive: { backgroundColor: "#111111" },
  button: { minWidth: 200, height: 48, borderRadius: 24, alignItems: "center", justifyContent: "center", backgroundColor: "#111111", paddingHorizontal: 24 },
  buttonInUse: { backgroundColor: "#EDEDED" },
  buttonPressed: { opacity: 0.8 },
  buttonLabel: { fontSize: 16, fontWeight: "600", color: "#FFFFFF" },
  buttonLabelInUse: { color: "#6B6B6B" },
});
