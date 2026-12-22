import { fuentes } from '../theme/fuentes';
import React from 'react';
import { Pressable, Text, StyleSheet, ActivityIndicator, ViewStyle, TextStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../theme/ThemeContext';
import { Icon, IconName } from './Icon';

interface GoldButtonProps {
  label: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  icon?: IconName;
  iconPosition?: 'left' | 'right';
  style?: ViewStyle;
  textStyle?: TextStyle;
  variant?: 'primary' | 'secondary' | 'outline';
  /**
   * Botón dorado de 44 de alto (2026-11-03, pedido del dueño: «Redúcele el tamaño de texto, es muy grande»; la tarjeta de acciones
   * de Hoy). Solo cambia el alto y el relleno del degradado: la letra la pone quien lo usa con `textStyle`. Apagado por
   * defecto: el botón dorado es el de 52 de siempre.
   */
  compacto?: boolean;
  /** Lo que oye el lector de pantalla si tiene que decir más que el texto del botón (por defecto, el mismo texto). */
  accessibilityLabel?: string;
}

export function GoldButton({
  label,
  onPress,
  loading = false,
  disabled = false,
  icon,
  iconPosition = 'right',
  style,
  textStyle,
  variant = 'primary',
  compacto = false,
  accessibilityLabel,
}: GoldButtonProps) {
  const { c } = useTheme();

  const isDisabled = disabled || loading;

  if (variant === 'outline') {
    return (
      <Pressable
        onPress={onPress}
        disabled={isDisabled}
        accessibilityRole="button"
        accessibilityState={{ disabled: isDisabled, busy: loading }}
        style={({ pressed }) => [
          styles.outlineBtn,
          {
            borderColor: c.borderStrong,
            backgroundColor: c.cardBg,
            opacity: isDisabled ? 0.6 : pressed ? 0.72 : 1,
            transform: [{ scale: pressed && !isDisabled ? 0.985 : 1 }],
          },
          style,
        ]}
      >
        {loading ? (
          <ActivityIndicator color={c.goldInk} size="small" />
        ) : (
          <>
            {icon && iconPosition === 'left' && <Icon name={icon} size={16} color={c.goldInk} />}
            <Text style={[styles.outlineText, { color: c.text }, textStyle]}>
              {label}
            </Text>
            {icon && iconPosition === 'right' && <Icon name={icon} size={16} color={c.goldInk} />}
          </>
        )}
      </Pressable>
    );
  }

  if (variant === 'secondary') {
    return (
      <Pressable
        onPress={onPress}
        disabled={isDisabled}
        accessibilityRole="button"
        accessibilityState={{ disabled: isDisabled, busy: loading }}
        style={({ pressed }) => [
          styles.outlineBtn,
          {
            borderColor: c.border,
            backgroundColor: c.cardBgAlt,
            opacity: isDisabled ? 0.6 : pressed ? 0.72 : 1,
            transform: [{ scale: pressed && !isDisabled ? 0.985 : 1 }],
          },
          style,
        ]}
      >
        {loading ? (
          <ActivityIndicator color={c.textSoft} size="small" />
        ) : (
          <>
            {icon && iconPosition === 'left' && <Icon name={icon} size={16} color={c.textSoft} />}
            <Text style={[styles.outlineText, { color: c.textSoft }, textStyle]}>
              {label}
            </Text>
            {icon && iconPosition === 'right' && <Icon name={icon} size={16} color={c.textSoft} />}
          </>
        )}
      </Pressable>
    );
  }

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      style={({ pressed }) => [
        styles.primaryBtn,
        {
          opacity: isDisabled ? 0.65 : pressed ? 0.88 : 1,
          transform: [{ scale: pressed && !isDisabled ? 0.985 : 1 }],
        },
        style,
      ]}
    >
      <LinearGradient
        colors={c.goldGrad}
        start={{ x: 0.1, y: 0 }}
        end={{ x: 0.9, y: 1 }}
        style={[styles.gradient, compacto && styles.gradientCompacto]}
      >
        {loading ? (
          <ActivityIndicator color={c.onGold} size="small" />
        ) : (
          <>
            {icon && iconPosition === 'left' && <Icon name={icon} size={16} color={c.onGold} />}
            <Text style={[styles.primaryText, { color: c.onGold }, textStyle]}>
              {label}
            </Text>
            {icon && iconPosition === 'right' && <Icon name={icon} size={16} color={c.onGold} />}
          </>
        )}
      </LinearGradient>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  primaryBtn: {
    // Plano, sin sombra y con radio 16, como el del mockup de Entrenar (2026-12-21).
    borderRadius: 16,
    overflow: 'hidden',
  },
  gradient: {
    /* La regla §4 de .arnes/AGENTS.md pide 48-52px de area tactil; con 15 de padding el boton medía ~45. */
    minHeight: 52,
    paddingVertical: 15,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  /* 44 de alto: el mínimo táctil de la regla §4 de .arnes/AGENTS.md para un botón de apoyo dentro de una tarjeta. */
  gradientCompacto: { minHeight: 44, paddingVertical: 10, paddingHorizontal: 16 },
  /* El texto de TODO botón dorado: tipo oración, 16 px y sin espaciar (decisión del dueño, 2026-11-02:
     «unificar al estilo nuevo»). Era `t.micro` en versales: 11 px y `letterSpacing` 2,2 / 1,6, que en tipo
     oración se leía «G u a r d a r». Nada aquí pasa el texto a mayúsculas: el botón dice lo que dice su
     `label`. `flexShrink: 1` deja que un texto largo baje de renglón en vez de salirse del botón en 360 dp. */
  primaryText: {
    /* `fontFamily` explicito en vez de `fontWeight`: sobre una familia personalizada Android
       sintetiza la negrita y deforma la fuente en lugar de usar el corte real. */
    fontFamily: fuentes.redondaFuerte,
    fontSize: 17,
    letterSpacing: 0,
    flexShrink: 1,
    textAlign: 'center',
  },
  outlineBtn: {
    borderWidth: 1,
    borderRadius: 14,
    minHeight: 52,
    paddingVertical: 14,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  outlineText: {
    fontFamily: fuentes.media,
    fontSize: 16,
    letterSpacing: 0,
    flexShrink: 1,
    textAlign: 'center',
  },
});
