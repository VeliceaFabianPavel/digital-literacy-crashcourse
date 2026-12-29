import { config, databaseFile } from './config.ts';
import { hashPin, newKey, newPin } from './secrets.ts';
import { Store } from './store.ts';

const [role, ...words] = process.argv.slice(2);
const name = words.join(' ').trim();
if ((role !== 'learner' && role !== 'mentor') || !name) {
  console.error('Write who gets a link, and the name. For example:\n  npm run invite -- learner Sam\n  npm run invite -- mentor Kim');
  process.exit(1);
}
const store = new Store(databaseFile());
const key = newKey();
const pin = newPin();
store.invite(role, name, key, await hashPin(pin));
store.close();
console.log(`Link for ${name} (${role}):\n  ${config.publicUrl}/join#${key}\nPIN:\n  ${pin}\n\nThey are shown only now. Send the link and the PIN in two different messages.\nIf ${name} had a link before, the old one does not work any more.`);
