import { insertPicture, openNode, win, type Attachment, type FsNode, type Pc } from '@lumen/sim';

export const asAttachment = (node: FsNode): Attachment[] =>
  node.kind === 'file' && node.content ? [{ name: node.name, size: node.size, content: node.content }] : [];

export function attachFiles(pc: Pc, id: string, ids: string[]): void {
  const w = win(pc, id);
  const files = ids.flatMap((file) => (pc.fs.nodes[file] ? asAttachment(pc.fs.nodes[file]) : []));
  if (w?.app === 'mail' && w.data.compose) w.data.compose.attachments = [...w.data.compose.attachments, ...files];
}

/** The Open or Insert button of the file window. */
export function finishOpen(pc: Pc, screen: { w: number; h: number }): void {
  const d = pc.dialog;
  if (d?.kind !== 'open' || !d.pick) return;
  const node = pc.fs.nodes[d.pick];
  pc.dialog = null;
  if (!node) return;
  if (d.purpose === 'attach') attachFiles(pc, d.win, [node.id]);
  else if (d.purpose === 'ask') {
    const w = win(pc, d.win);
    if (w?.app === 'assistant') w.data.attached = node.id;
  } else if (d.purpose === 'insert') {
    if (node.content?.type === 'image') insertPicture(pc, d.win, node.content);
  } else openNode(pc, node, screen);
}
