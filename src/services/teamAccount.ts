export interface TeamAccount {
  email: string;
  emailVerified: boolean;
}

export const TEAM_EMAILS = [
  'rladbstjrladbstj@naver.com',
  'joowon010905@gmail.com',
] as const;
export const TEAM_EMAIL = TEAM_EMAILS[0];

export function isTeamAccount(account: TeamAccount | null) {
  return Boolean(
    account?.emailVerified &&
      TEAM_EMAILS.some((email) => email === account.email.toLowerCase()),
  );
}
