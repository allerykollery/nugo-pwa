export interface TeamAccount {
  email: string;
  emailVerified: boolean;
}

export const TEAM_EMAIL = 'rladbstjrladbstj@naver.com';

export function isTeamAccount(account: TeamAccount | null) {
  return Boolean(account?.emailVerified && account.email.toLowerCase() === TEAM_EMAIL);
}
