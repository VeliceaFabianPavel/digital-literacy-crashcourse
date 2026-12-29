import { sendNow, type Dialog } from '@lumen/sim';
import { Box } from '../Dialogs.tsx';
import { usePcStore } from '../store.ts';
import { Button } from '../ui.tsx';

const TEXT = {
  attachment: { title: 'Attachment reminder', text: 'You wrote about an attachment, but there is no file with this message.' },
  subject: { title: 'No subject', text: 'This message has no subject. The other person sees only your name in the list.' },
};

export function SendCheckDialog({ d }: { d: Extract<Dialog, { kind: 'send-check' }> }) {
  const { update } = usePcStore();
  const { title, text } = TEXT[d.problem];
  return (
    <Box
      title={title}
      foot={
        <>
          <Button t="dont-send" accent data-focus="" onClick={() => update((pc) => { pc.dialog = null; })}>Don't send</Button>
          <Button t="send-anyway" onClick={() => update(sendNow)}>Send anyway</Button>
        </>
      }
    >
      <p>{text}</p>
    </Box>
  );
}
