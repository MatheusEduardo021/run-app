import type { IconName } from '@/components/ui';
import type { ActivityKind } from '@/types/activity';

/** Textos e ícone de cada tipo de atividade, num lugar só. */
export const ACTIVITY_KINDS: Record<ActivityKind, { label: string; action: string; icon: IconName }> = {
  run: { label: 'Corrida', action: 'Correr', icon: 'run' },
  bike: { label: 'Pedalada', action: 'Pedalar', icon: 'bike' },
};

export const ACTIVITY_KIND_OPTIONS: { value: ActivityKind; label: string }[] = [
  { value: 'run', label: 'Corrida' },
  { value: 'bike', label: 'Bike' },
];

/** Parâmetro de rota ("run" | "bike"); qualquer outra coisa vira corrida. */
export function parseActivityKind(value: string | string[] | undefined): ActivityKind {
  const raw = Array.isArray(value) ? value[0] : value;
  return raw === 'bike' ? 'bike' : 'run';
}

// Lembra a última escolha enquanto o app estiver aberto (quem pedala costuma pedalar de novo).
let lastKind: ActivityKind = 'run';
export const getLastActivityKind = () => lastKind;
export const setLastActivityKind = (kind: ActivityKind) => {
  lastKind = kind;
};
