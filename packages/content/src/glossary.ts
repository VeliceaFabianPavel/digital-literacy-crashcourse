import type { Term } from './types.ts';

/** Meanings in plain words. Lessons link to them with [[word]]. */
export const TERMS: Record<string, Term> = {
  window: { word: 'Window', meaning: 'A frame on the screen with one app or one file in it. You can have many windows open at the same time.' },
  taskbar: { word: 'Taskbar', meaning: 'The bar at the bottom of the screen. It shows your apps, the open windows and the clock.' },
  folder: { word: 'Folder', meaning: 'A place with a name where you keep files that belong together. A folder can have more folders inside.' },
  'file extension': { word: 'File extension', meaning: 'The letters after the last dot in a file name, such as .pdf or .docx. They tell Windows which app opens the file.' },
  'recycle bin': { word: 'Recycle Bin', meaning: 'The place where deleted files wait. You can take them out again until the bin is emptied.' },
  'zip file': { word: 'Zip file', meaning: 'One file with other files packed inside. Take the files out ("extract") before you work with them.' },
  'usb stick': { word: 'USB stick', meaning: 'A small memory that you plug into a PC to carry files. Also called a USB drive or memory stick.' },
  browser: { word: 'Browser', meaning: 'The app that shows websites. Edge, Chrome, Firefox and Safari are browsers.' },
  address: { word: 'Address', meaning: 'The name of a page on the web, such as lumenbakery.example. The part before the first single slash says whose page it is.' },
  tab: { word: 'Tab', meaning: 'One page inside the browser window. The names of the tabs are at the top, next to each other.' },
  bookmark: { word: 'Bookmark', meaning: 'A page that you saved with the star. Also called a favourite. It opens with one click.' },
  advert: { word: 'Advert', meaning: 'A text or picture that a company paid for. Also called an ad.' },
  source: { word: 'Source', meaning: 'The place where a piece of information comes from first: the person, office or company that really knows it.' },
  ai: { word: 'AI', meaning: 'Short for artificial intelligence: a program that learned from very many texts and can write new ones. It does not know if they are true.' },
  cookie: { word: 'Cookie', meaning: 'A small note that a website keeps in your browser, for example to remember your language. Some cookies follow you for adverts.' },
  notification: { word: 'Notification', meaning: 'A short message in the corner of the screen from an app or a website.' },
  attachment: { word: 'Attachment', meaning: 'A file that you send together with an email.' },
  cc: { word: 'Cc', meaning: 'A line for people who should know about an email but do not need to answer. Everybody sees this line. The letters stand for "carbon copy".' },
  bcc: { word: 'Bcc', meaning: 'A line for people who get the email in secret. Nobody else sees their address. The letters stand for "blind carbon copy".' },
  'group chat': { word: 'Group chat', meaning: 'A place where several people write short messages, and everybody in the group reads them.' },
  mute: { word: 'Mute', meaning: 'To switch off the microphone, so that the others do not hear you. "Unmute" switches it on again.' },
  style: { word: 'Style', meaning: 'A ready-made look with a name, such as Heading 1. The program then knows what this line is, and all headings look the same.' },
  pdf: { word: 'PDF', meaning: 'A file that looks the same on every PC and on paper. Good for reading and printing, not for changing.' },
  version: { word: 'Version', meaning: 'The state of a file at one moment. Many programs keep the older ones, so you can go back.' },
  cell: { word: 'Cell', meaning: 'One box in a spreadsheet. Its address is the letter of the column and the number of the row, such as B2.' },
  formula: { word: 'Formula', meaning: 'A calculation in a cell. It begins with an equal sign, such as =B2*C2, and calculates again when the numbers change.' },
  filter: { word: 'Filter', meaning: 'It hides the rows that you do not need at the moment. Nothing is deleted.' },
  cv: { word: 'CV', meaning: 'One or two pages about your work, school and skills. You send it when you apply for a job. Also called a resume.' },
  'shared link': { word: 'Shared link', meaning: 'An address that opens a file of yours. You decide who can use it and if they can change the file.' },
};

export const termKey = (word: string): string => word.toLowerCase();
