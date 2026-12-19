import type { NewTeamGoal, TeamGoal, TeamGoalProgress } from '@/types/team';

import { apiRequest } from './apiClient';

/** Chamadas da API para metas em grupo e resumos de corrida. */

export const listTeamGoals = (token: string) => apiRequest<TeamGoal[]>('/groups', { token });

export const createTeamGoal = (token: string, goal: NewTeamGoal) =>
  apiRequest<TeamGoal>('/groups', { method: 'POST', body: goal, token });

export const joinTeamGoal = (token: string, code: string, displayName: string) =>
  apiRequest<TeamGoal>('/groups/join', { method: 'POST', body: { code, display_name: displayName }, token });

/** `today` é a data local do aparelho (AAAA-MM-DD): define a semana/mês atual. */
export const getTeamGoalProgress = (token: string, id: number, today: string) =>
  apiRequest<TeamGoalProgress>(`/groups/${id}?date=${today}`, { token });

export const leaveTeamGoal = (token: string, id: number) =>
  apiRequest<null>(`/groups/${id}/membership`, { method: 'DELETE', token });

export type RunUpload = {
  started_at_ms: number;
  local_date: string;
  distance_m: number;
  duration_ms: number;
  kind: 'run' | 'bike';
};

export const uploadRuns = (token: string, runs: RunUpload[]) =>
  apiRequest<{ accepted: number[] }>('/runs', { method: 'POST', body: { runs }, token });

export const deleteRemoteRun = (token: string, startedAt: number) =>
  apiRequest<null>(`/runs/${startedAt}`, { method: 'DELETE', token });
