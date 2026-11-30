import { Redirect, useRouter, type Href } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';
import { AdminCrudList, type CrudField, type CrudRow } from '@/components/AdminCrudList';
import { ClayBackground } from '@/components/clay/ClayBackground';
import { useAdminCrud } from '@/hooks/useAdminCrud';
import { useRequireAuth } from '@/hooks/useRequireAuth';
import { resolveAssetUrl } from '@/lib/cosmetics';
import type { Food } from '@/lib/types';
import { clay } from '@/estilos';

const fields: CrudField[] = [
  { key: 'name', label: 'Nombre', placeholder: 'Ej: Taco' },
  { key: 'description', label: 'Descripción' },
  {
    key: 'size',
    label: 'Tamaño',
    defaultValue: 'medium',
    options: [
      { label: 'Pequeña', value: 'small' },
      { label: 'Mediana', value: 'medium' },
      { label: 'Grande', value: 'large' },
    ],
  },
];

function toRow(food: Food): CrudRow {
  return {
    id: String(food.id),
    name: food.name,
    description: food.description ?? '',
    size: food.size ?? 'medium',
    imageUrl: resolveAssetUrl(food.imageUrl) ?? '',
  };
}

function fromRow(data: Record<string, string>) {
  return {
    name: data.name,
    description: data.description || null,
    size: data.size || 'medium',
  };
}

export default function AdminFoodsScreen() {
  const router = useRouter();
  const { rows, loading, onDelete } = useAdminCrud<Food>({
    resourcePath: '/foods',
    toRow,
    fromRow,
  });
  const authStatus = useRequireAuth({ extraLoading: loading });

  if (authStatus === 'loading') {
    return (
      <ClayBackground>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <ActivityIndicator size="large" color={clay.violeta[0]} />
        </View>
      </ClayBackground>
    );
  }

  if (authStatus === 'anonymous') {
    return <Redirect href="/login" />;
  }

  return (
    <AdminCrudList
      title="Comidas"
      singular="comida"
      emptyMessage="Aún no hay comidas. Crea la primera con el botón Nuevo."
      fields={fields}
      rows={rows}
      onCreate={async () => {}}
      onUpdate={async () => {}}
      onDelete={onDelete}
      onNew={() => router.push('/admin/foods/new')}
      onEdit={(id) => router.push({ pathname: '/admin/foods/[id]', params: { id } } as Href)}
      imageKey="imageUrl"
    />
  );
}
