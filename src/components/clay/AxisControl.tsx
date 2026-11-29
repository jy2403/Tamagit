import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { ClaySlider } from '@/components/clay/ClaySlider';
import { ClaySurface } from '@/components/clay/ClaySurface';
import { clay, radios } from '@/estilos';
import type { Vec3 } from '@/lib/types';

type AxisControlProps = {
  title: string;
  value: Vec3;
  min: number;
  max: number;
  step?: number;
  allowLink?: boolean;
  formatValue: (value: number) => string;
  onChange: (axis: number, value: number) => void;
};

const AXES = ['X', 'Y', 'Z'] as const;

function toInputValue(value: number) {
  return String(Number(value.toFixed(3)));
}

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

export function AxisControl({
  title,
  value,
  min,
  max,
  step,
  allowLink = false,
  formatValue,
  onChange,
}: AxisControlProps) {
  const [axis, setAxis] = useState(1);
  const [linked, setLinked] = useState(false);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');

  const applyValue = (next: number) => {
    const clamped = clamp(next, min, max);
    if (linked && allowLink) {
      AXES.forEach((_, index) => onChange(index, clamped));
    } else {
      onChange(axis, clamped);
    }
  };

  const commitDraft = (raw: string) => {
    const parsed = Number(raw.replace(',', '.').trim());
    if (raw.trim() && Number.isFinite(parsed)) {
      applyValue(parsed);
    }
    setEditing(false);
  };

  return (
    <View style={{ gap: 8 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text style={{ fontSize: 12, fontWeight: '900', color: clay.texto }}>{title}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          {allowLink ? (
            <Pressable
              onPress={() => {
                const next = !linked;
                setLinked(next);
                if (next) AXES.forEach((_, index) => onChange(index, value[axis]));
              }}
              accessibilityRole="button"
              accessibilityState={{ selected: linked }}>
              <ClaySurface
                colors={linked ? clay.menta : clay.blanco}
                radius={radios.chip}
                border={!linked}
                contentStyle={{ paddingHorizontal: 9, paddingVertical: 5 }}>
                <Text
                  style={{
                    fontSize: 9,
                    fontWeight: '900',
                    color: linked ? '#FFFFFF' : clay.texto,
                  }}>
                  Igualar
                </Text>
              </ClaySurface>
            </Pressable>
          ) : null}
          <ClaySurface
            colors={clay.blanco}
            radius={radios.input}
            border
            contentStyle={{ paddingHorizontal: 10, paddingVertical: 0 }}>
            <TextInput
              value={editing ? draft : toInputValue(value[axis])}
              onFocus={() => {
                setDraft(toInputValue(value[axis]));
                setEditing(true);
              }}
              onChangeText={setDraft}
              onEndEditing={() => commitDraft(draft)}
              onSubmitEditing={() => commitDraft(draft)}
              keyboardType="decimal-pad"
              returnKeyType="done"
              style={{
                width: 58,
                minHeight: 36,
                color: clay.texto,
                fontSize: 12,
                fontWeight: '900',
                textAlign: 'center',
              }}
            />
          </ClaySurface>
        </View>
      </View>
      <View style={{ flexDirection: 'row', gap: 6 }}>
        {AXES.map((label, index) => {
          const active = axis === index;
          return (
            <Pressable
              key={label}
              onPress={() => setAxis(index)}
              accessibilityRole="radio"
              accessibilityState={{ selected: active }}
              style={{ flex: 1 }}>
              <ClaySurface
                colors={active ? clay.violeta : clay.blanco}
                radius={radios.chip}
                border={!active}
                shadow={active ? 'suave' : false}
                contentStyle={{ paddingVertical: 8, alignItems: 'center' }}>
                <Text
                  style={{
                    fontSize: 11,
                    fontWeight: '900',
                    color: active ? '#FFFFFF' : clay.texto,
                  }}>
                  {label}
                </Text>
                <Text
                  style={{
                    fontSize: 9,
                    fontWeight: '700',
                    color: active ? 'rgba(255,255,255,0.85)' : clay.textoTenue,
                  }}>
                  {formatValue(value[index])}
                </Text>
              </ClaySurface>
            </Pressable>
          );
        })}
      </View>
      <ClaySlider
        label={`${title} ${AXES[axis]}`}
        value={value[axis]}
        min={min}
        max={max}
        step={step}
        onChange={applyValue}
        formatValue={formatValue}
      />
    </View>
  );
}
