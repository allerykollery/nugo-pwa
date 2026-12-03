import { isTeamAccount, TEAM_EMAIL, TEAM_EMAILS, type TeamAccount } from '@/services/teamAccount';

export { isTeamAccount, TEAM_EMAIL, TEAM_EMAILS, type TeamAccount };

export function subscribeTeamAuth(onChange: (account: TeamAccount | null) => void) {
  const timer = setTimeout(() => onChange(null), 0);
  return () => clearTimeout(timer);
}

export async function signInTeam(): Promise<TeamAccount> {
  throw Object.assign(new Error('웹에서만 로그인할 수 있어요.'), { code: 'auth/unsupported' });
}

export async function signOutTeam() {
  return undefined;
}
