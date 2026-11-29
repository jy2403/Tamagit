import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, Switch, Text, View } from 'react-native';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import * as DocumentPicker from 'expo-document-picker';
import { File } from 'expo-file-system';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AxisControl } from '@/components/clay/AxisControl';
import { ClayButton } from '@/components/clay/ClayButton';
import { ClayIconButton } from '@/components/clay/ClayIconButton';
import { ClayInput } from '@/components/clay/ClayInput';
import { ClaySurface } from '@/components/clay/ClaySurface';
import { CosmeticPreview3D } from '@/components/CosmeticPreview3D';
import { ItemCover } from '@/components/ItemCover';
import { useAuth } from '@/context/AuthContext';
import { useRequireAuth } from '@/hooks/useRequireAuth';
import { apiFetch } from '@/lib/api';
import { captureBase64, uploadPngCover } from '@/lib/covers';
import {
  DEFAULT_TRANSFORM,
  normalizeTransform,
  resolveAssetUrl,
  SLOT_HEIGHT,
  SLOT_LABELS,
  SLOT_ORDER,
} from '@/lib/cosmetics';
import type { Asset, Item, ItemTransform, Slot, UnlockType } from '@/lib/types';
import { clay, radios, sombras } from '@/estilos';

const UNLOCK_TYPES: readonly { value: UnlockType; label: string }[] = [
  { value: 'FREE', label: 'Gratis' },
  { value: 'PURCHASE', label: 'Compra' },
  { value: 'LANGUAGE', label: 'Lenguaje' },
];

function OptionChip({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected }}>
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
          {label}
        </Text>
      </ClaySurface>
    </Pressable>
  );
}

export default function AdminModelEditorScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { token } = useAuth();
  const isNew = !id || id === 'new';

  const [loading, setLoading] = useState(!isNew);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [uploadStatus, setUploadStatus] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('');
  const [price, setPrice] = useState('0');
  const [slot, setSlot] = useState<Slot>('HEAD');
  const [unlockType, setUnlockType] = useState<UnlockType>('PURCHASE');
  const [requiredLanguage, setRequiredLanguage] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [assetId, setAssetId] = useState<number | null>(null);
  const [assetName, setAssetName] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [coverUrl, setCoverUrl] = useState<string | null>(null);
  const coverCaptureRef = useRef<(() => Promise<string | null>) | null>(null);
  const [transform, setTransform] = useState<ItemTransform>(() => ({
    ...DEFAULT_TRANSFORM,
    position: [0, SLOT_HEIGHT.HEAD, 0],
  }));

  const authStatus = useRequireAuth({ admin: true, extraLoading: loading });

  useEffect(() => {
    if (isNew || !token) return;
    let cancelled = false;
    apiFetch<Item>(`/items/${id}`, { token })
      .then((item) => {
        if (cancelled) return;
        const itemSlot = item.slot ?? 'HEAD';
        const loadedTransform = normalizeTransform(item.transform);
        setName(item.name);
        setDescription(item.description ?? '');
        setCategory(item.category ?? '');
        setPrice(String(item.price ?? 0));
        setSlot(itemSlot);
        setUnlockType(item.unlockType ?? 'PURCHASE');
        setRequiredLanguage(item.requiredLanguage ?? '');
        setIsActive(item.isActive ?? true);
        setAssetId(item.assetId ?? null);
        setAssetName(item.asset?.name ?? null);
        setPreviewUrl(resolveAssetUrl(item.modelUrl ?? item.asset?.url ?? null));
        setCoverUrl(resolveAssetUrl(item.imageUrl));
        setTransform({
          ...loadedTransform,
          position: [
            loadedTransform.position[0],
            loadedTransform.position[1] || SLOT_HEIGHT[itemSlot],
            loadedTransform.position[2],
          ],
        });
      })
      .catch((error: unknown) => {
        if (!cancelled) setFeedback(error instanceof Error ? error.message : 'No se pudo cargar');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id, isNew, token]);

  const setTransformAxis = useCallback(
    (group: keyof ItemTransform, axis: number, value: number) => {
      setTransform((current) => {
        const next = { ...current, [group]: [...current[group]] as ItemTransform[typeof group] };
        next[group][axis] = value;
        return next;
      });
    },
    []
  );

  const handleUpload = async () => {
    if (!token || uploading) return;
    setFeedback(null);
    setUploadStatus(null);
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: '*/*',
        copyToCacheDirectory: false,
        multiple: false,
      });
      if (result.canceled || !result.assets?.length) return;
      const picked = result.assets[0];
      if (!/\.glb$/i.test(picked.name ?? '')) {
        const message = 'Selecciona un archivo .glb exportado desde Blender.';
        setFeedback(message);
        Alert.alert('Archivo no válido', message);
        return;
      }
      if ((picked.size ?? 0) > 3 * 1024 * 1024) {
        const message = 'El GLB supera el límite de 3 MB. Optimiza el modelo en Blender.';
        setFeedback(message);
        Alert.alert('Modelo demasiado grande', message);
        return;
      }
      setUploading(true);
      const base64 = await new File(picked.uri).base64();
      const asset = await apiFetch<Asset>('/assets', {
        token,
        method: 'POST',
        body: {
          name: picked.name,
          kind: 'glb',
          data: base64,
          mimeType: 'model/gltf-binary',
        },
      });
      setAssetId(asset.id);
      setAssetName(asset.name);
      setPreviewUrl(resolveAssetUrl(asset.url));
      setUploadStatus(`Modelo listo: ${asset.name}`);
      Alert.alert('Modelo subido', `${asset.name}\nYa puedes guardar el cosmético.`);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'No se pudo subir el modelo';
      setFeedback(message);
      Alert.alert('Error al subir', message);
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async () => {
    if (!token || saving) return;
    if (!name.trim()) {
      setFeedback('Ponle un nombre al cosmético');
      return;
    }
    if (!assetId) {
      setFeedback('Sube un modelo GLB antes de guardar');
      return;
    }
    setSaving(true);
    setFeedback(null);
    try {
      let savedCoverUrl = coverUrl;
      if (previewUrl) {
        try {
          const base64 = await captureBase64(coverCaptureRef);
          if (base64) {
            const uploaded = await uploadPngCover(
              token,
              `cosmetico-${name.trim()}-${Date.now()}.png`,
              base64
            );
            if (uploaded) savedCoverUrl = uploaded;
          }
        } catch {
          savedCoverUrl = coverUrl;
        }
      }
      const payload = {
        name: name.trim(),
        description: description.trim() || null,
        category: category.trim() || null,
        price: Number(price) || 0,
        imageUrl: savedCoverUrl,
        slot,
        assetId,
        unlockType,
        requiredLanguage: unlockType === 'LANGUAGE' ? requiredLanguage.trim() : null,
        transform,
        isActive,
      };
      if (isNew) {
        await apiFetch<Item>('/items', { token, method: 'POST', body: payload });
      } else {
        await apiFetch<Item>(`/items/${id}`, { token, method: 'PATCH', body: payload });
      }
      router.back();
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : 'No se pudo guardar');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!token || isNew || deleting) return;
    setDeleting(true);
    setFeedback(null);
    try {
      await apiFetch(`/items/${id}`, { token, method: 'DELETE' });
      router.back();
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : 'No se pudo eliminar');
    } finally {
      setDeleting(false);
    }
  };

  const header = useMemo(
    () => (
      <View
        style={{
          paddingTop: insets.top + 8,
          paddingHorizontal: 16,
          paddingBottom: 8,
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
            {isNew ? 'Nuevo cosmético' : 'Editar cosmético'}
          </Text>
          <Text style={{ fontSize: 10, color: clay.textoSuave }}>
            Ajusta la prenda sobre la mascota base
          </Text>
        </View>
      </View>
    ),
    [insets.top, isNew, router]
  );

  if (authStatus === 'loading') {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator size="large" color={clay.violeta[0]} />
      </View>
    );
  }
  if (authStatus === 'anonymous') return <Redirect href="/login" />;
  if (authStatus === 'forbidden') return <Redirect href="/admin" />;

  return (
    <View style={{ flex: 1, backgroundColor: clay.fondo[0] }}>
      {header}
      <View style={{ marginHorizontal: 16 }}>
        <View style={[sombras.tarjeta, { borderRadius: 28, overflow: 'hidden' }]}>
          <CosmeticPreview3D
            itemUrl={previewUrl}
            transform={transform}
            slot={slot}
            captureRef={coverCaptureRef}
            style={{ height: 300 }}
          />
          <View
            style={{
              position: 'absolute',
              top: 10,
              right: 10,
              width: 76,
              height: 76,
              borderRadius: 20,
              backgroundColor: '#FFFFFF',
              borderWidth: 2,
              borderColor: '#FFFFFF',
              overflow: 'hidden',
            }}>
            <ItemCover
              item={{
                imageUrl: coverUrl,
                modelUrl: previewUrl,
                transform,
                slot,
              }}
              size={76}
            />
          </View>
        </View>
        <Text style={{ textAlign: 'center', fontSize: 9, color: clay.textoTenue, paddingTop: 6 }}>
          Arrastra para girar · Pellizca para acercar · La portada se genera al guardar
        </Text>
      </View>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 10,
          paddingBottom: Math.max(insets.bottom + 24, 40),
          gap: 14,
        }}
        showsVerticalScrollIndicator={false}>
        <ClaySurface
          colors={clay.blanco}
          radius={radios.tarjeta}
          border
          contentStyle={{ padding: 14, gap: 12 }}>
          <Text style={{ fontSize: 12, fontWeight: '900', color: clay.texto }}>Modelo GLB</Text>
          <Text style={{ fontSize: 11, color: clay.textoSuave }}>
            {assetName ?? 'Todavía no hay un modelo subido'} · GLB de hasta 3 MB
          </Text>
          <ClayButton
            title={uploading ? 'Subiendo...' : assetId ? 'Cambiar modelo' : 'Subir modelo GLB'}
            colors={clay.blanco}
            textColor={clay.texto}
            pixel={false}
            size="md"
            disabled={uploading}
            onPress={() => void handleUpload()}
          />
          {uploadStatus ? (
            <Text style={{ fontSize: 11, fontWeight: '700', color: '#177245' }}>
              {uploadStatus}
            </Text>
          ) : null}
        </ClaySurface>

        <ClaySurface
          colors={clay.blanco}
          radius={radios.tarjeta}
          border
          contentStyle={{ padding: 14, gap: 10 }}>
          <Text style={{ fontSize: 12, fontWeight: '900', color: clay.texto }}>Datos</Text>
          <ClayInput placeholder="Nombre" value={name} onChangeText={setName} />
          <ClayInput
            placeholder="Descripción (opcional)"
            value={description}
            onChangeText={setDescription}
          />
          <ClayInput
            placeholder="Categoría (opcional)"
            value={category}
            onChangeText={setCategory}
          />
          <ClayInput
            placeholder="Precio en monedas"
            value={price}
            onChangeText={setPrice}
            keyboardType="number-pad"
          />
        </ClaySurface>

        <ClaySurface
          colors={clay.blanco}
          radius={radios.tarjeta}
          border
          contentStyle={{ padding: 14, gap: 12 }}>
          <Text style={{ fontSize: 12, fontWeight: '900', color: clay.texto }}>Slot</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {SLOT_ORDER.map((value) => (
              <OptionChip
                key={value}
                label={SLOT_LABELS[value]}
                selected={slot === value}
                onPress={() => {
                  setSlot(value);
                  setTransform((current) => ({
                    ...current,
                    position: [current.position[0], SLOT_HEIGHT[value], current.position[2]],
                  }));
                }}
              />
            ))}
          </View>

          <Text style={{ fontSize: 12, fontWeight: '900', color: clay.texto }}>Desbloqueo</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {UNLOCK_TYPES.map((option) => (
              <OptionChip
                key={option.value}
                label={option.label}
                selected={unlockType === option.value}
                onPress={() => setUnlockType(option.value)}
              />
            ))}
          </View>
          {unlockType === 'LANGUAGE' ? (
            <ClayInput
              placeholder="Lenguaje requerido (ej: TypeScript)"
              value={requiredLanguage}
              onChangeText={setRequiredLanguage}
            />
          ) : null}
          {unlockType === 'PURCHASE' ? (
            <Text style={{ fontSize: 10, color: clay.textoSuave }}>
              El precio se descuenta de las monedas del usuario al desbloquear.
            </Text>
          ) : null}

          <View
            style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Text style={{ fontSize: 12, fontWeight: '900', color: clay.texto }}>
              Visible en tienda
            </Text>
            <Switch value={isActive} onValueChange={setIsActive} />
          </View>
        </ClaySurface>

        <ClaySurface
          colors={clay.blanco}
          radius={radios.tarjeta}
          border
          contentStyle={{ padding: 14, gap: 12 }}>
          <AxisControl
            title="Posición"
            value={transform.position}
            min={-2}
            max={2}
            step={0.01}
            formatValue={(value) => value.toFixed(2)}
            onChange={(axis, value) => setTransformAxis('position', axis, value)}
          />
          <AxisControl
            title="Rotación"
            value={transform.rotation}
            min={-180}
            max={180}
            step={1}
            formatValue={(value) => `${Math.round(value)}°`}
            onChange={(axis, value) => setTransformAxis('rotation', axis, value)}
          />
          <AxisControl
            title="Escala"
            value={transform.scale}
            min={0.05}
            max={4}
            step={0.01}
            allowLink
            formatValue={(value) => value.toFixed(2)}
            onChange={(axis, value) => setTransformAxis('scale', axis, value)}
          />
          <ClayButton
            title="Restablecer transformación"
            colors={clay.blanco}
            textColor={clay.texto}
            pixel={false}
            size="md"
            onPress={() =>
              setTransform({
                ...DEFAULT_TRANSFORM,
                position: [0, SLOT_HEIGHT[slot], 0],
              })
            }
          />
        </ClaySurface>

        {feedback ? (
          <Text style={{ color: '#B42318', fontSize: 12, textAlign: 'center' }}>{feedback}</Text>
        ) : null}

        <ClayButton
          title={saving ? 'Guardando...' : 'Guardar cosmético'}
          disabled={saving}
          onPress={() => void handleSave()}
        />
        {!isNew ? (
          <ClayButton
            title={deleting ? 'Eliminando...' : 'Eliminar cosmético'}
            colors={clay.blanco}
            textColor="#B42318"
            pixel={false}
            size="md"
            disabled={deleting}
            onPress={() => void handleDelete()}
          />
        ) : null}
      </ScrollView>
    </View>
  );
}
