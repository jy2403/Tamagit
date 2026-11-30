import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, Image, Pressable, ScrollView, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as DocumentPicker from 'expo-document-picker';
import { File } from 'expo-file-system';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ClayBackground } from '@/components/clay/ClayBackground';
import { ClayButton } from '@/components/clay/ClayButton';
import { ClayIconButton } from '@/components/clay/ClayIconButton';
import { ClayInput } from '@/components/clay/ClayInput';
import { ClaySurface } from '@/components/clay/ClaySurface';
import { useAuth } from '@/context/AuthContext';
import { useRequireAuth } from '@/hooks/useRequireAuth';
import { apiFetch } from '@/lib/api';
import { resolveAssetUrl } from '@/lib/cosmetics';
import { uploadImageAsset } from '@/lib/covers';
import type { Food } from '@/lib/types';
import { clay, radios } from '@/estilos';

const SIZES = [
  { value: 'small', label: 'Pequeña' },
  { value: 'medium', label: 'Mediana' },
  { value: 'large', label: 'Grande' },
] as const;

const HUNGER_BY_SIZE: Record<string, number> = { small: 15, medium: 30, large: 45 };

function SectionLabel({ label }: { label: string }) {
  return (
    <Text
      style={{
        marginBottom: 8,
        fontSize: 10,
        fontWeight: '900',
        letterSpacing: 1,
        textTransform: 'uppercase',
        color: clay.textoTenue,
      }}>
      {label}
    </Text>
  );
}

export default function AdminFoodEditorScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { token } = useAuth();
  const isNew = !id || id === 'new';

  const [loading, setLoading] = useState(!isNew);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [size, setSize] = useState('medium');
  const [imageUrl, setImageUrl] = useState<string | null>(null);

  const authStatus = useRequireAuth({ admin: true, extraLoading: loading });

  useEffect(() => {
    if (isNew || !token) return;
    let cancelled = false;
    apiFetch<Food>(`/foods/${id}`, { token })
      .then((food) => {
        if (cancelled) return;
        setName(food.name);
        setDescription(food.description ?? '');
        setSize(food.size || 'medium');
        setImageUrl(resolveAssetUrl(food.imageUrl));
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setFeedback(error instanceof Error ? error.message : 'No se pudo cargar la comida');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id, isNew, token]);

  const handleImage = useCallback(async () => {
    if (!token || uploading) return;
    setFeedback(null);
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['image/png', 'image/jpeg'],
        copyToCacheDirectory: false,
        multiple: false,
      });
      if (result.canceled || !result.assets?.length) return;
      const picked = result.assets[0];
      if ((picked.size ?? 0) > 5 * 1024 * 1024) {
        const message = 'La imagen supera el límite de 5 MB.';
        setFeedback(message);
        Alert.alert('Imagen demasiado grande', message);
        return;
      }
      setUploading(true);
      const base64 = await new File(picked.uri).base64();
      const mimeType =
        picked.mimeType ?? (/\.jpe?g$/i.test(picked.name ?? '') ? 'image/jpeg' : 'image/png');
      const uploaded = await uploadImageAsset(
        token,
        `comida-${picked.name ?? 'imagen'}`,
        base64,
        mimeType
      );
      if (!uploaded) throw new Error('No se pudo subir la imagen');
      setImageUrl(uploaded);
      Alert.alert('Imagen lista', 'Ya puedes guardar la comida.');
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : 'No se pudo subir la imagen');
    } finally {
      setUploading(false);
    }
  }, [token, uploading]);

  const handleSave = useCallback(async () => {
    if (!token || saving) return;
    if (!name.trim()) {
      setFeedback('Ponle un nombre a la comida');
      return;
    }
    if (!imageUrl) {
      setFeedback('Sube una imagen para la comida');
      return;
    }
    setSaving(true);
    setFeedback(null);
    try {
      const payload = {
        name: name.trim(),
        description: description.trim() || null,
        imageUrl,
        size,
      };
      if (isNew) {
        await apiFetch<Food>('/foods', { token, method: 'POST', body: payload });
      } else {
        await apiFetch<Food>(`/foods/${id}`, { token, method: 'PATCH', body: payload });
      }
      router.back();
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : 'No se pudo guardar la comida');
    } finally {
      setSaving(false);
    }
  }, [description, id, imageUrl, isNew, name, router, saving, size, token]);

  const header = useMemo(
    () => (
      <View
        style={{
          paddingTop: insets.top + 8,
          paddingHorizontal: 16,
          paddingBottom: 10,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 12,
        }}>
        <ClayIconButton
          icon="←"
          accessibilityLabel="Volver"
          onPress={() => router.back()}
          size={48}
        />
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 18, fontWeight: '900', color: clay.texto }}>
            {isNew ? 'Nueva comida' : 'Editar comida'}
          </Text>
          <Text style={{ fontSize: 10, color: clay.textoSuave }}>Imagen obligatoria</Text>
        </View>
      </View>
    ),
    [insets.top, isNew, router]
  );

  if (authStatus === 'loading') {
    return (
      <ClayBackground>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <ActivityIndicator size="large" color={clay.violeta[0]} />
        </View>
      </ClayBackground>
    );
  }

  return (
    <ClayBackground>
      {header}
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
        {feedback ? (
          <Text style={{ marginBottom: 12, color: '#B4221B', fontWeight: '700' }}>{feedback}</Text>
        ) : null}

        <ClaySurface colors={clay.blanco} radius={radios.tarjeta} border>
          <View style={{ padding: 16, gap: 14 }}>
            <View>
              <SectionLabel label="Nombre" />
              <ClayInput
                value={name}
                onChangeText={setName}
                placeholder="Ej: Taco"
                maxLength={40}
              />
            </View>

            <View>
              <SectionLabel label="Descripción" />
              <ClayInput
                value={description}
                onChangeText={setDescription}
                placeholder="Opcional"
                multiline
                maxLength={120}
              />
            </View>

            <View>
              <SectionLabel label="Tamaño" />
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {SIZES.map((option) => {
                  const selected = option.value === size;
                  return (
                    <Pressable
                      key={option.value}
                      onPress={() => setSize(option.value)}
                      accessibilityRole="button"
                      accessibilityState={{ selected }}>
                      <ClaySurface
                        colors={selected ? clay.negro : clay.blanco}
                        radius={radios.pastilla}
                        contentStyle={{ paddingHorizontal: 12, paddingVertical: 8 }}>
                        <Text
                          style={{
                            fontSize: 11,
                            fontWeight: '800',
                            color: selected ? clay.textoClaro : clay.texto,
                          }}>
                          {option.label}
                        </Text>
                      </ClaySurface>
                    </Pressable>
                  );
                })}
              </View>
              <Text style={{ marginTop: 8, fontSize: 11, color: clay.textoSuave }}>
                Hambre restaurada: {HUNGER_BY_SIZE[size] ?? 30}
              </Text>
            </View>

            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
              {imageUrl ? (
                <Image
                  source={{ uri: imageUrl }}
                  style={{ width: 76, height: 76, borderRadius: 19 }}
                  resizeMode="contain"
                  accessibilityLabel="Imagen de la comida"
                />
              ) : (
                <View
                  style={{
                    width: 76,
                    height: 76,
                    borderRadius: 19,
                    backgroundColor: clay.fondoClaro[0],
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}>
                  <Text style={{ fontSize: 24 }}>🍽️</Text>
                </View>
              )}
              <View style={{ flex: 1, gap: 8 }}>
                <ClayButton
                  title={uploading ? 'Subiendo imagen…' : 'Elegir imagen'}
                  onPress={handleImage}
                  disabled={uploading}
                  size="md"
                />
                <Text style={{ fontSize: 10, color: clay.textoSuave }}>
                  {imageUrl ? 'Imagen lista' : 'Falta la imagen'}
                </Text>
              </View>
            </View>

            <ClayButton
              title={saving ? 'Guardando…' : 'Guardar comida'}
              onPress={handleSave}
              disabled={saving || uploading}
            />
          </View>
        </ClaySurface>
      </ScrollView>
    </ClayBackground>
  );
}
