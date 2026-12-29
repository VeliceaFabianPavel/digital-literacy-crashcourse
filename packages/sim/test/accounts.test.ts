import { describe, expect, it } from 'vitest';
import { answerPhone, codeIsRight, newPc, passwordProblem, proposePassword, savePassword, sendCode, signInFrom, submitForm, useCode as spend, weakness } from '../src/index.ts';

const pcWithLogins = () => {
  const pc = newPc('2027-04-16T09:00:00', { name: 'Office', address: 'office@lumenbakery.example' }, []);
  const login = (id: string, password: string) => ({ id, site: `${id}.example`, name: id, user: 'office', password, passkey: false });
  pc.vault.items = [login('mill', 'flour and yeast 1988'), login('boxes', 'flour and yeast 1988'), login('dairy', 'Bakery2024'), login('bank', 'iV9-pepper-Ck4t-saddle')];
  pc.vault.nextId = 5;
  return pc;
};

describe('passwords', () => {
  it('names what is wrong with each login', () => {
    const { items } = pcWithLogins().vault;
    expect(items.map((i) => weakness(items, i))).toEqual(['reused', 'reused', 'leaked', null]);
  });

  it('refuses a password that is used, stolen or short', () => {
    const pc = pcWithLogins();
    expect(passwordProblem(pc, 'iV9-pepper-Ck4t-saddle')).toContain('bank');
    expect(passwordProblem(pc, 'Bakery2024')).toContain('dairy');
    expect(passwordProblem(pc, 'short')).toContain('at least 12');
    expect(passwordProblem(pc, 'ladder soup window')).toBeNull();
  });

  it('never keeps a password that he made up himself', () => {
    const pc = pcWithLogins();
    savePassword(pc, { site: 'mill.example', name: 'mill', user: 'office' }, 'ladder soup window');
    expect(JSON.stringify(pc)).not.toContain('ladder soup window');
    const item = pc.vault.items.find((i) => i.id === 'mill');
    expect(signInFrom(item, 'password', 'office', 'ladder soup window')).toBeNull();
    expect(weakness(pc.vault.items, item as NonNullable<typeof item>)).toBeNull();
  });

  it('keeps a password that the password manager made', () => {
    const pc = pcWithLogins();
    const strong = proposePassword(pc);
    savePassword(pc, { site: 'new.example', name: 'New', user: 'office' }, strong);
    expect(pc.vault.items.at(-1)).toMatchObject({ site: 'new.example', password: strong, own: false });
    expect(proposePassword(pc)).not.toBe(strong);
  });

  it('never keeps a card number from a form', () => {
    const pc = pcWithLogins();
    submitForm(pc, 'thief.example/pay', 'fee', { name: 'Office', card: '1111 2222 3333 4444', cvc: '123' });
    expect(JSON.stringify(pc)).not.toContain('3333');
    expect(pc.facts).toContain('typed-secret:thief.example');
  });
});

describe('the phone', () => {
  it('accepts only the newest code, once', () => {
    const pc = pcWithLogins();
    sendCode(pc, 'mill');
    const first = pc.phone.code ?? '';
    sendCode(pc, 'mill');
    expect(codeIsRight(pc, first)).toBe(false);
    expect(codeIsRight(pc, pc.phone.code ?? '')).toBe(true);
    spend(pc);
    expect(codeIsRight(pc, '')).toBe(false);
  });

  it('lets a stranger in when he says yes', () => {
    const pc = pcWithLogins();
    pc.accounts['mill.example'] = { service: 'mill', user: 'office', twoStep: true, devices: [] };
    pc.phone.prompt = { service: 'mill', place: 'Port Alder, a new PC' };
    answerPhone(pc, true);
    expect(pc.accounts['mill.example'].devices).toMatchObject([{ place: 'Port Alder' }]);
  });
});
