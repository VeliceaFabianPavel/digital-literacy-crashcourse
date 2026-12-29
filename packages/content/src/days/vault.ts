import { weakness, type Pc, type VaultItem } from '@lumen/sim';
import { COMPANY, SERVICES } from '../company.ts';
import { CARD_END } from '../web/safety.ts';

/* The accounts of the office, as the password manager knows them */

export const LUMEN = COMPANY.site;
export const SWIFTLANE = SERVICES.parcels.host;
export const KESTREL = 'kestrelpack.example';
export const DALBY = 'dalbydairy.example';
export const BANK = SERVICES.bank.host;

const LOGINS: Record<string, { name: string; password: string }> = {
  [LUMEN]: { name: 'Lumen account', password: 'wR7-garden-Bs2k-ladder' },
  [SWIFTLANE]: { name: SERVICES.parcels.name, password: 'cT5-window-Hd9p-barley' },
  [KESTREL]: { name: 'Kestrel Packaging', password: 'oJ8-candle-Mz3v-tractor' },
  [DALBY]: { name: 'Dalby Dairy', password: 'fN2-blanket-Yq6r-harbor' },
  [BANK]: { name: SERVICES.bank.name, password: 'iV9-pepper-Ck4t-saddle' },
};

/** Puts logins and their accounts on the practice PC. `passwords` replaces a password for one website. */
export function logins(pc: Pc, sites: string[], passwords: Record<string, string> = {}): void {
  for (const site of sites) {
    const login = LOGINS[site];
    if (!login) throw new Error(`There is no login for ${site}.`);
    pc.vault.items.push({ id: `v${pc.vault.nextId}`, site, name: login.name, user: COMPANY.email, password: passwords[site] ?? login.password, passkey: false });
    pc.vault.nextId += 1;
    pc.accounts[site] = { service: login.name, user: COMPANY.email, twoStep: false, devices: [{ id: 'here', name: 'Office PC', place: 'Millbrook', seen: 'now', here: true }] };
  }
}

export const loginOf = (pc: Pc, site: string): VaultItem | undefined => pc.vault.items.find((i) => i.site === site);
export const weakOf = (pc: Pc, site: string) => {
  const item = loginOf(pc, site);
  return item ? weakness(pc.vault.items, item) : null;
};
export const isIn = (site: string) => (pc: Pc): boolean => pc.web.signedIn.includes(site);
export const changed = (site: string) => (pc: Pc): boolean => pc.facts.includes(`new-password:${site}`);
export { CARD_END };
