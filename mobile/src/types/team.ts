/** Metas em grupo ("juntos"): a soma de todos precisa bater o alvo no período. */

export type TeamPeriod = 'week' | 'month';
/** distance: alvo em metros; runs: alvo em número de corridas. */
export type TeamTargetKind = 'distance' | 'runs';

export type TeamGoal = {
  id: number;
  name: string;
  period: TeamPeriod;
  target_kind: TeamTargetKind;
  target_value: number;
  invite_code: string;
  member_count: number;
  /** Quando você entrou (ms): corridas anteriores não contam. */
  joined_at_ms: number;
  /** Pedaladas também contam (servidores antigos não mandam: só corridas). */
  includes_bike?: boolean;
};

export type TeamMemberProgress = {
  user_id: number;
  display_name: string;
  distance_m: number;
  run_count: number;
  is_me: boolean;
};

export type TeamFeedItem = {
  display_name: string;
  is_me: boolean;
  local_date: string;
  started_at_ms: number;
  distance_m: number;
  duration_ms: number;
  kind?: 'run' | 'bike';
};

export type TeamGoalProgress = {
  group: TeamGoal;
  /** AAAA-MM-DD, inclusive. */
  period_start: string;
  period_end: string;
  /** Na unidade do alvo (metros ou corridas). */
  total: number;
  completed: boolean;
  members: TeamMemberProgress[];
  feed: TeamFeedItem[];
};

export type NewTeamGoal = {
  name: string;
  period: TeamPeriod;
  target_kind: TeamTargetKind;
  target_value: number;
  display_name: string;
  includes_bike: boolean;
};
