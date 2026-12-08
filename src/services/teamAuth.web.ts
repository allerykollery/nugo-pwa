import { GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';

import { getFirebaseAuth } from '@/services/firebase';
import { isTeamAccount, TEAM_EMAIL, TEAM_EMAILS, type TeamAccount } from '@/services/teamAccount';

export { isTeamAccount, TEAM_EMAIL, TEAM_EMAILS, type TeamAccount };

function firebaseAuth() {
  return getFirebaseAuth();
}

function toAccount(user: User | null): TeamAccount | null {
  if (!user?.email) return null;
  return { email: user.email, emailVerified: user.emailVerified };
}

export function subscribeTeamAuth(onChange: (account: TeamAccount | null) => void) {
  return onAuthStateChanged(firebaseAuth(), (user) => onChange(toAccount(user)));
}

export async function signInTeam(): Promise<TeamAccount> {
  const auth = firebaseAuth();
  if (auth.currentUser && !isTeamAccount(toAccount(auth.currentUser))) {
    await signOut(auth);
  }
  if (auth.currentUser && isTeamAccount(toAccount(auth.currentUser))) {
    return toAccount(auth.currentUser) as TeamAccount;
  }
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const result = await signInWithPopup(auth, provider);
  const account = toAccount(result.user);
  if (!account) throw Object.assign(new Error('계정 이메일을 확인하지 못했어요.'), { code: 'auth/missing-email' });
  return account;
}

export async function signOutTeam() {
  await signOut(firebaseAuth());
}
