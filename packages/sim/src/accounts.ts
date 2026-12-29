import { note, notify, type Pc, type VaultItem } from './pc.ts';

/* Accounts at the invented services: passwords, codes, passkeys and the phone beside the PC */

export interface Device { id: string; name: string; place: string; seen: string; here?: boolean }
export interface Account {
  service: string;
  user: string;
  twoStep: boolean;
  devices: Device[];
}

/** Passwords that are on the lists of thieves. */
const LEAKED = ['Bakery2024', 'Flour123', 'Password1', 'Millbrook1'];
/** What the password manager proposes, one after the other. */
const STRONG = ['mP7-tunnel-Vq4x-oyster', 'k9R-lantern-Wz2d-copper', 'aH5-meadow-Tn8s-violin', 'xB3-harvest-Lr6j-pebble', 'uD8-saddle-Gk1w-orchid', 'eY4-anchor-Fj9m-walnut'];
const CODES = ['482913', '730164', '915527', '268405'];
export const SHORTEST = 12;

export type Weakness = 'leaked' | 'reused' | 'short';
export function weakness(items: VaultItem[], item: VaultItem): Weakness | null {
  if (!item.password) return null;
  if (LEAKED.includes(item.password)) return 'leaked';
  if (items.some((i) => i.id !== item.id && i.password === item.password)) return 'reused';
  return item.password.length < SHORTEST ? 'short' : null;
}

export const proposePassword = (pc: Pc): string => STRONG.find((s) => !pc.vault.items.some((i) => i.password === s)) ?? `${STRONG[0]}-${pc.vault.nextId}`;

/** Says why a new password is not good enough, or null. The password itself goes nowhere. */
export function passwordProblem(pc: Pc, password: string): string | null {
  const same = pc.vault.items.find((i) => i.password === password);
  if (same) return `You use this password for ${same.name} already. Every account needs its own.`;
  if (LEAKED.includes(password)) return 'This password is on a list that thieves use. Take another one.';
  if (password.length < SHORTEST) return `This password has ${password.length} letters. Use at least ${SHORTEST}, for example three words that do not belong together.`;
  return null;
}

/**
 * Saves a new password in the password manager. A password that he made up himself is not kept:
 * the practice PC only remembers that there is one, and "Fill in" still works.
 */
export function savePassword(pc: Pc, account: { site: string; name: string; user: string }, password: string): void {
  const own = !STRONG.some((s) => password.startsWith(s));
  const kept = { user: account.user, password: own ? '' : password, own };
  const item = pc.vault.items.find((i) => i.site === account.site);
  if (item) Object.assign(item, kept);
  else {
    pc.vault.items.push({ id: `v${pc.vault.nextId}`, site: account.site, name: account.name, passkey: false, ...kept });
    pc.vault.nextId += 1;
  }
  note(pc, `new-password:${account.site}`);
}

const message = (pc: Pc, from: string, text: string): void => {
  pc.phone.messages.push({ id: `m${pc.phone.messages.length + 1}`, from, text, at: pc.now });
};

/** Sends a code to the phone. The last code counts. */
export function sendCode(pc: Pc, service: string): void {
  const code = CODES[pc.phone.sent % CODES.length] ?? '';
  pc.phone.sent += 1;
  pc.phone.code = code;
  message(pc, service, `Your code is ${code}. Never give it to anybody, not even to us.`);
}
export const codeIsRight = (pc: Pc, code: string): boolean => pc.phone.code !== null && code.replace(/\s/g, '') === pc.phone.code;
export function useCode(pc: Pc): void {
  pc.phone.code = null;
}

export function setTwoStep(pc: Pc, site: string): void {
  const account = pc.accounts[site];
  if (account) account.twoStep = true;
}

/** Windows makes the passkey after he has typed his PIN. The PIN is not kept. */
export function createPasskey(pc: Pc, site: string): void {
  const account = pc.accounts[site];
  const item = pc.vault.items.find((i) => i.site === site);
  if (!account || !item) return;
  item.passkey = true;
  if (!pc.system.signIn.passkeys.includes(account.service)) pc.system.signIn.passkeys.push(account.service);
  notify(pc, 'Windows Security', 'Passkey saved', `You can sign in to ${account.service} with your PIN now.`);
}

export function removeDevice(pc: Pc, site: string, id: string): void {
  const account = pc.accounts[site];
  if (!account) return;
  note(pc, `signed-out:${account.devices.find((d) => d.id === id)?.name}`);
  account.devices = account.devices.filter((d) => d.id !== id);
}

/** "Are you trying to sign in?" on the phone. Saying yes to a stranger lets them in. */
export function answerPhone(pc: Pc, approved: boolean): void {
  const { prompt } = pc.phone;
  if (!prompt) return;
  pc.phone.answered.push({ service: prompt.service, approved });
  if (approved) Object.values(pc.accounts).find((a) => a.service === prompt.service)?.devices.push({ id: 'stranger', name: 'Unknown PC', place: prompt.place.split(',')[0] ?? '', seen: 'now' });
  pc.phone.prompt = null;
}

export function signOut(pc: Pc, site: string): void {
  pc.web.signedIn = pc.web.signedIn.filter((s) => s !== site);
}
