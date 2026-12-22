import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { useState, type ComponentProps, type ReactNode } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type TextProps,
  type ViewStyle,
} from 'react-native';
import Animated, { FadeInDown, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { Colors, Fonts, glow, Gradients, Radius, Shadow, Spacing, type FontWeight } from '@/constants/theme';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

/** Springy press-in scale shared by buttons, cards and tiles. */
export function usePressScale(to = 0.97) {
  const scale = useSharedValue(1);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));
  return {
    style,
    onPressIn: () => {
      scale.set(withSpring(to, { damping: 15, stiffness: 400 }));
    },
    onPressOut: () => {
      scale.set(withSpring(1, { damping: 12, stiffness: 300 }));
    },
  };
}

/** Fades + slides children up when the screen opens. Pass an increasing `index` for a staggered cascade. */
export function Reveal({ index = 0, children, style }: { index?: number; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <Animated.View entering={FadeInDown.delay(60 + index * 70).duration(480)} style={style}>
      {children}
    </Animated.View>
  );
}

/** Saffron (or other) gradient background with soft decorative circles: used by the big screen headers. */
export function GradientHeader({
  colors = Gradients.saffron,
  style,
  children,
}: {
  colors?: readonly [string, string, ...string[]];
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}) {
  return (
    <LinearGradient colors={colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[{ overflow: 'hidden' }, style]}>
      <View pointerEvents="none" style={[styles.orb, { width: 260, height: 260, top: -110, right: -80 }]} />
      <View pointerEvents="none" style={[styles.orb, { width: 170, height: 170, bottom: -70, left: -50, opacity: 0.7 }]} />
      <View pointerEvents="none" style={[styles.orb, { width: 70, height: 70, top: 40, left: '55%', opacity: 0.5 }]} />
      {children}
    </LinearGradient>
  );
}

type IconName = ComponentProps<typeof Ionicons>['name'];

export const haptic = () => {
  if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
};

/* ---------- Text ---------- */

type AppTextProps = TextProps & {
  size?: number;
  weight?: FontWeight;
  color?: string;
  align?: 'left' | 'center' | 'right';
};

/**
 * Some Android phones (Oppo, Realme, OnePlus, Xiaomi…) render text slightly wider than React Native
 * measured it, so the last word wraps onto a line that is clipped away (e.g. "पाटील" disappears).
 * A trailing non-breaking space makes the measured box a little wider than the rendered text.
 * https://github.com/facebook/react-native/issues/15114
 */
const ANDROID_TEXT_PAD = Platform.OS === 'android' ? '  ' : '';

export function AppText({ size = 15, weight = 'regular', color = Colors.text, align, style, children, ...rest }: AppTextProps) {
  return (
    <Text
      textBreakStrategy="simple"
      {...rest}
      style={[
        { fontFamily: Fonts[weight], fontSize: size, color, lineHeight: Math.round(size * 1.5), textAlign: align },
        style,
      ]}>
      {children}
      {ANDROID_TEXT_PAD}
    </Text>
  );
}

/* ---------- Button ---------- */

type ButtonVariant = 'primary' | 'secondary' | 'success' | 'outline' | 'danger' | 'ghost';

const BUTTON_COLORS: Record<
  ButtonVariant,
  { bg: string; fg: string; border?: string; gradient?: readonly [string, string, ...string[]] }
> = {
  primary: { bg: Colors.primary, fg: Colors.textOnPrimary, gradient: Gradients.saffron },
  secondary: { bg: Colors.navy, fg: '#fff', gradient: Gradients.navy },
  outline: { bg: Colors.surface, fg: Colors.navy, border: Colors.border },
  success: { bg: Colors.green, fg: '#fff', gradient: Gradients.green },
  danger: { bg: Colors.red, fg: '#fff', gradient: Gradients.red },
  ghost: { bg: 'transparent', fg: Colors.primaryDark },
};

export function Button({
  title,
  onPress,
  variant = 'primary',
  icon,
  disabled,
  loading,
  style,
  small,
}: {
  title: string;
  onPress?: () => void;
  variant?: ButtonVariant;
  icon?: IconName;
  disabled?: boolean;
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
  small?: boolean;
}) {
  const c = BUTTON_COLORS[variant];
  const press = usePressScale(0.96);
  const inactive = disabled || loading;
  const content = loading ? (
    <ActivityIndicator color={c.fg} />
  ) : (
    <>
      {icon && <Ionicons name={icon} size={small ? 16 : 20} color={c.fg} />}
      <AppText weight="semibold" size={small ? 13 : 15} color={c.fg}>
        {title}
      </AppText>
    </>
  );
  return (
    <AnimatedPressable
      accessibilityRole="button"
      disabled={inactive}
      onPressIn={press.onPressIn}
      onPressOut={press.onPressOut}
      onPress={() => {
        haptic();
        onPress?.();
      }}
      style={[
        styles.buttonOuter,
        small && styles.buttonOuterSmall,
        { backgroundColor: c.bg },
        c.border && { borderColor: c.border, borderWidth: 1.5 },
        c.gradient && !inactive && glow(c.bg),
        inactive && { opacity: 0.5 },
        press.style,
        style,
      ]}>
      {c.gradient ? (
        <LinearGradient
          colors={c.gradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.button, small && styles.buttonSmall]}>
          <LinearGradient colors={Gradients.sheen} style={styles.sheen} pointerEvents="none" />
          {content}
        </LinearGradient>
      ) : (
        <View style={[styles.button, small && styles.buttonSmall]}>{content}</View>
      )}
    </AnimatedPressable>
  );
}

/* ---------- Card ---------- */

export function Card({
  children,
  style,
  onPress,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
}) {
  const press = usePressScale(0.975);
  if (onPress) {
    return (
      <AnimatedPressable
        onPressIn={press.onPressIn}
        onPressOut={press.onPressOut}
        onPress={() => {
          haptic();
          onPress();
        }}
        style={[styles.card, style, press.style]}>
        {children}
      </AnimatedPressable>
    );
  }
  return <View style={[styles.card, style]}>{children}</View>;
}

/* ---------- Section header ---------- */

export function SectionHeader({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  return (
    <View style={styles.sectionHeader}>
      <View style={styles.sectionTitle}>
        <LinearGradient colors={Gradients.saffron} style={styles.sectionAccent} />
        <AppText size={17} weight="bold" color={Colors.navy}>
          {title}
        </AppText>
      </View>
      {action && (
        <Pressable onPress={onAction} hitSlop={10}>
          <AppText size={13} weight="semibold" color={Colors.primaryDark}>
            {action} →
          </AppText>
        </Pressable>
      )}
    </View>
  );
}

/* ---------- Chip ---------- */

export function Chip({
  label,
  selected,
  onPress,
  icon,
  color = Colors.primary,
}: {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  icon?: IconName;
  color?: string;
}) {
  return (
    <Pressable
      onPress={() => {
        haptic();
        onPress?.();
      }}
      style={[
        styles.chip,
        selected && { backgroundColor: color, borderColor: color, ...glow(color) },
      ]}>
      {icon && <Ionicons name={icon} size={16} color={selected ? '#fff' : Colors.textMuted} />}
      <AppText size={13} weight={selected ? 'semibold' : 'medium'} color={selected ? '#fff' : Colors.text}>
        {label}
      </AppText>
    </Pressable>
  );
}

/* ---------- Input ---------- */

export function Field({
  label,
  error,
  icon,
  style,
  ...rest
}: TextInputProps & { label: string; error?: string; icon?: IconName }) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={{ gap: 6 }}>
      <AppText size={13} weight="semibold" color={Colors.textMuted}>
        {label}
      </AppText>
      <View
        style={[
          styles.inputWrap,
          focused && styles.inputFocused,
          error ? { borderColor: Colors.red } : null,
          rest.multiline && { alignItems: 'flex-start' },
        ]}>
        {icon && (
          <Ionicons
            name={icon}
            size={18}
            color={focused ? Colors.primary : Colors.textMuted}
            style={rest.multiline ? { marginTop: 12 } : null}
          />
        )}
        <TextInput
          placeholderTextColor="#A3A3A3"
          {...rest}
          onFocus={(e) => {
            setFocused(true);
            rest.onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            rest.onBlur?.(e);
          }}
          style={[
            styles.input,
            rest.multiline && { minHeight: 100, textAlignVertical: 'top', paddingTop: 12 },
            Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
            style,
          ]}
        />
      </View>
      {error ? (
        <AppText size={12} color={Colors.red}>
          {error}
        </AppText>
      ) : null}
    </View>
  );
}

/* ---------- Icon bubble ---------- */

export function IconBubble({ name, color, bg, size = 44 }: { name: IconName; color: string; bg: string; size?: number }) {
  return (
    <LinearGradient
      colors={['#FFFFFF', bg]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={{
        width: size,
        height: size,
        borderRadius: size / 3,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1,
        borderColor: `${color}22`,
      }}>
      <Ionicons name={name} size={size * 0.5} color={color} />
    </LinearGradient>
  );
}

/* ---------- Empty state ---------- */

export function EmptyState({ icon, title, body, action }: { icon: IconName; title: string; body?: string; action?: ReactNode }) {
  return (
    <View style={styles.empty}>
      <View style={glow(Colors.primary)}>
        <IconBubble name={icon} color={Colors.primary} bg={Colors.primarySoft} size={72} />
      </View>
      <AppText size={17} weight="bold" align="center">
        {title}
      </AppText>
      {body && (
        <AppText size={14} color={Colors.textMuted} align="center">
          {body}
        </AppText>
      )}
      {action}
    </View>
  );
}

const styles = StyleSheet.create({
  buttonOuter: { borderRadius: Radius.lg },
  buttonOuterSmall: { borderRadius: Radius.md },
  button: {
    minHeight: 52,
    borderRadius: Radius.lg,
    overflow: 'hidden',
    paddingHorizontal: Spacing.xl,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
  },
  buttonSmall: { minHeight: 38, paddingHorizontal: Spacing.md, borderRadius: Radius.md },
  sheen: { position: 'absolute', top: 0, left: 0, right: 0, height: '55%' },
  orb: { position: 'absolute', borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.10)' },
  sectionTitle: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  sectionAccent: { width: 4, height: 18, borderRadius: 2 },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.xl,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    ...Shadow.card,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: Spacing.xxl,
    marginBottom: Spacing.md,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.surface,
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: Radius.lg,
    paddingHorizontal: Spacing.md,
  },
  inputFocused: { borderColor: Colors.primary, backgroundColor: '#FFFCF9', ...glow(Colors.primary), shadowOpacity: 0.15, elevation: 2 },
  input: {
    flex: 1,
    minHeight: 48,
    fontFamily: Fonts.regular,
    fontSize: 15,
    color: Colors.text,
  },
  empty: { alignItems: 'center', gap: Spacing.md, paddingVertical: 48, paddingHorizontal: Spacing.xxl },
});
