import { SKILLS } from './days/index.ts';
import { FINAL_TASKS } from './final.ts';
import { ASK, BILLS } from './real/invoices.ts';
import { MESSY, SHELVES } from './real/folder.ts';
import { LETTER_MISTAKES, ORDER_ROWS } from './real/office.ts';
import { PRODUCTS, SUPPLIERS } from './company.ts';

/* The handbook for the mentor. He reads it before the daily call. */

interface CallDay {
  /** Minutes and what to do in them. Together they are ten minutes. */
  call: [minutes: number, what: string][];
  ask: [question: string, answer: string][];
  mistakes: [see: string, say: string][];
  /** The right results of the practice files of the day. */
  files: string[];
}

export const CALL_MINUTES = 10;
const money = (n: number) => `€${n.toFixed(2)}`;
const orderSum = ORDER_ROWS.reduce((n, o) => n + o.quantity * o.price, 0);
const scans = MESSY.filter((f) => f.rename).map((f) => `${f.name} is ${f.rename?.who} ${f.rename?.month}`).join(', ');
const shelves = SHELVES.map((s) => `${MESSY.filter((f) => f.shelf === s).length} ${s.toLowerCase()}`).join(', ');
const badBill = BILLS.find((b) => b.billed !== b.ordered);

export const HANDBOOK: CallDay[] = [
  {
    call: [
      [2, 'Ask which line of the day took the longest, and why. Listen. Do not solve it yet.'],
      [4, 'He shares his screen and opens the folder that he sorted. Ask him to find the Northmill invoice from March, then the note about the forklift.'],
      [3, 'He deletes a file and brings it back. If he hesitates, ask "Where does Windows put deleted files?" and wait.'],
      [1, 'Agree on the time for tomorrow. Tomorrow is about searching and checking.'],
    ],
    ask: [
      ['You deleted the wrong file a minute ago. What do you do?', 'Ctrl + Z. If that is too late: Recycle Bin, click the file, Restore.'],
      ['What is the difference between Cut and Copy?', 'Cut moves the file, so it is only in the new place. Copy leaves the old one, so there are two.'],
      ['How do you name the April invoice from Northmill, and why?', 'For example "Northmill invoice 2027-04". Everybody sees what it is, and the names sort themselves by date.'],
      ['Why do you click "Extract All" before you work with a zip?', 'A file that is opened inside the zip is only a copy. Changes in it can be lost.'],
    ],
    mistakes: [
      ['He double-clicks everything, also buttons and links.', 'One click chooses or presses. Two clicks open a file or a folder. Let him say which one he wants before he clicks.'],
      ['He saves a file and cannot find it again.', 'Let him read the name of the folder at the top of the save window, aloud, each time. Or open Start: the newest files are under Recent.'],
      ['A window covers another one, and he thinks that it is gone.', 'Point to the taskbar: a line under the icon means that the window is still open.'],
      ['He renames a file and deletes the ending, such as .pdf.', 'Windows warns him. He should click No. Ctrl + Z also helps.'],
    ],
    files: [`Messy folder: ${shelves}. The scans: ${scans}.`],
  },
  {
    call: [
      [2, 'He shows you the page that he saved as a favourite, and says why he trusts it.'],
      [4, 'Give him a question from your own life, for example the opening hours of an office in your town. He searches, you watch. Ask "Who wrote this page, and when?"'],
      [3, 'Look together at an AI answer above the results. Which source does it name? Does the source really say this?'],
      [1, 'Tomorrow he needs a camera and a microphone. Ask if both work.'],
    ],
    ask: [
      ['The first result says "Sponsored". What does this mean?', 'A company paid for this place. It is an advert, not the best answer.'],
      ['Two pages say two different things. What do you do?', 'Look at who wrote them and when, and go to the source: the office, the manufacturer, the law.'],
      ['A download ends with .exe. What is it?', 'A program. A form or a manual never ends like this.'],
      ['Which cookies do you accept?', 'Only the necessary ones. The website works in the same way.'],
    ],
    mistakes: [
      ['He writes whole sentences into the search box.', 'That is not wrong. Show him that three exact words often find it faster.'],
      ['He opens the first result every time.', 'Let him read the address under the title before he clicks.'],
      ['He has twenty tabs and does not know where he is.', 'Close what is finished: the small x, or Ctrl + W. A page that he needs again becomes a favourite.'],
      ['He believes a page because it looks good.', 'A good look costs nothing. Ask for the name, the date and the reason.'],
    ],
    files: [`Invoices to check: ${badBill?.invoice} from ${badBill ? SUPPLIERS[badBill.from].name : ''} belongs into "${ASK}". It wants money for ${badBill?.billed} ${badBill ? PRODUCTS[badBill.item].name.toLowerCase() : ''}, and the order says ${badBill?.ordered}. The other three are right.`],
  },
  {
    call: [
      [2, 'Do this call as a real meeting: he sends you the invitation or the link, and he comes in with the microphone off.'],
      [3, 'Before the call, send him an email with a question. During the call he answers it, with a file attached. Read it together.'],
      [4, 'He shares one window with you, not the whole screen. Then he shares a file so that only you can read it. Try if you can change it.'],
      [1, 'Tomorrow is the longest day. He may take two evenings for it.'],
    ],
    ask: [
      ['When do you use Cc, and when Bcc?', 'Cc: this person only needs to know. Bcc: nobody sees this address, for example when you write to twenty customers.'],
      ['A colleague writes in an angry tone. What do you do first?', 'Wait some minutes. Then write what happens now, and when.'],
      ['Why do you share one window and not the entire screen?', 'Others would see your messages, your files and your notifications.'],
      ['What can a person do who has "Can edit"?', 'Change and delete. For reading only, choose "Can view".'],
    ],
    mistakes: [
      ['He forgets the file and sends it in a second email.', 'Paper clip first, then the text. It is the first line of his cheat sheet.'],
      ['He uses "Reply all" for everything.', 'Ask: "Who has to do something after this email?"'],
      ['He starts an email with "Hi" and ends it without a name.', 'Greeting, one clear sentence, "Kind regards", name. Later he can be shorter with people that he knows.'],
      ['He talks for a minute with the microphone off.', 'Everybody does this. The sign at the bottom has a line through it.'],
    ],
    files: [],
  },
  {
    call: [
      [2, 'He opens his CV in Word and shares the window. Read it as an employer: one minute, no talking.'],
      [4, 'Say one thing that is good and one thing that you did not understand. He changes it while you watch. He uses the styles, not only bold letters.'],
      [3, 'Give him three numbers to type under each other. He adds them up with a formula, changes one number, and tells you what happened.'],
      [1, 'Tomorrow is about safety. He should have his phone and the sign-in for his email ready.'],
    ],
    ask: [
      ['Why a formula, and not a number from the calculator?', 'The formula follows when somebody changes the list. A typed number stays wrong.'],
      ['What does $ do in $B$1?', 'It holds the cell. When you copy the formula down, it still looks at B1.'],
      ['Why do you send a CV as a PDF?', 'It looks the same on every device, and nobody changes it by mistake.'],
      ['A cell shows ####. Is the number lost?', 'No. The column is too narrow. Double-click the line between the two letters at the top.'],
    ],
    mistakes: [
      ['He makes space with many empty lines.', 'Ctrl + Enter starts a new page and stays in the right place later.'],
      ['He types the total as a number.', 'Let him change one quantity. Then ask if the total is still right.'],
      ['He writes "5 kg" into a cell and the formula shows #VALUE!', 'Only the number goes into the cell. The word goes into the heading.'],
      ['He writes his CV with invented big words.', 'Ask "What did you do on a normal day?" and let him write exactly that.'],
    ],
    files: [
      `Letter with mistakes: ${LETTER_MISTAKES.map(([wrong, right]) => `${wrong} = ${right}`).join(', ')}. The phone number under "How to order" has 441 at the end instead of 144.`,
      `Order list: the sum of all orders is ${money(orderSum)}.`,
      'Offer with errors: a word in B4, a missing $ in column E, SUMM instead of SUM in D8, a sum in E8 that stops one line too early, no number of boxes in B10, and a column D that is too narrow.',
      'CV: there is no one right answer. The check looks for text that is left from the template, for headings, for the order of the jobs, and for private things that do not belong in a CV.',
    ],
  },
  {
    call: [
      [2, 'Ask if two-step sign-in is on for his email, and where the emergency codes are. He must not read them to you.'],
      [4, 'Take the printed examples of fraud. For each one he says: real or not, and the sign that he saw first.'],
      [3, 'Play the caller: "Hello, I am from the support, your PC sends errors." He should end the call. Praise him when he is impolite.'],
      [1, 'Tomorrow is about AI. Ask which assistant he has on his PC or phone.'],
    ],
    ask: [
      ['Which password is the most important one?', 'The one for the email. With it, a thief can set new passwords for almost everything else.'],
      ['Where do you look first in a strange email?', 'At the address behind the name, and at the real address of the link.'],
      ['You typed your password on a wrong page. What now?', 'Open the real website, change the password, sign out all devices, tell somebody.'],
      ['Somebody from your bank asks for the code on your phone.', 'Nobody real asks for it. Hang up, and call the number on the back of the card.'],
    ],
    mistakes: [
      ['He is ashamed because he clicked on something.', 'Say it clearly: this happens to people who work with computers all day. Fast telling helps, hiding does not.'],
      ['He uses one good password everywhere.', 'One website loses it, and all doors are open. That is why the password manager makes a new one each time.'],
      ['He writes the passwords into a file on the desktop.', 'Move them into the password manager together, then delete the file, and empty the bin.'],
      ['Now he believes that every email is fraud.', 'Two of the eight printed examples are real. Ask: "What does it want from me?" Nothing? Then it is usually fine.'],
    ],
    files: ['Fraud on paper: the answers are on the last pages of the print-out. Real are the message from Millbrook IT Help and the code from Lumen.'],
  },
  {
    call: [
      [2, 'He shows you a text that he made with an AI. Ask which sentence he changed, and why.'],
      [4, 'Ask the AI something that you both know well. Look for the mistake together. When there is none, ask for a source and open it.'],
      [3, 'He opens his budget and changes one number. The last line must follow. You do not need to see the real numbers: he can type invented ones first.'],
      [1, 'Tomorrow are the faults, and the final assessment. He may do the assessment one day later.'],
    ],
    ask: [
      ['Why does an AI sometimes write wrong things so nicely?', 'It writes what sounds likely. It does not look up if it is true.'],
      ['What do you never write into an AI?', 'Passwords and card numbers, and private facts about other people.'],
      ['You find a nice photo in a search. May you put it on a flyer?', 'Only with a licence that allows it, or when the maker says yes. The search page does not give you this right.'],
      ['Who is responsible for a wrong number in your letter, when an AI wrote it?', 'You are. You sent it.'],
    ],
    mistakes: [
      ['He copies the answer without reading it.', 'Let him read it aloud. He will hear what he would never say.'],
      ['He asks one long question, gets a bad answer and stops.', 'Same chat, one short sentence: "shorter", "for a customer", "without the last part".'],
      ['He lets the AI add up a list.', 'Sums belong in a spreadsheet. There you can see each step.'],
      ['He thinks that everything on the internet is free.', 'No licence means: ask first.'],
    ],
    files: ['Budget: the numbers are his own. The check looks only at the three formulas in columns B and C, and it does not send anything.'],
  },
  {
    call: [
      [2, 'Ask what he does when the internet is gone. He should begin with his phone: is it only the PC, or everything?'],
      [2, 'He takes a picture of one window with Windows + Shift + S and sends it to you. Ask what else can be seen in it.'],
      [5, 'After the assessment: open the report together. Begin with what he did without help. Then take one line that was not right, and let him explain what he would do now.'],
      [1, 'Agree on a call in one week. The course goes on with short reviews.'],
    ],
    ask: [
      ['A program does not react. What do you do in the first minute?', 'Nothing. Wait. Then Task Manager, click the program, End task.'],
      ['Nothing comes out of the printer. Where do you look?', 'First at the printer: power, paper, light. Then at the print queue.'],
      ['How do you ask for help so that somebody can help?', 'What I wanted, what happened, what I tried. With a picture of the message.'],
      ['What do you want to be able to do in one month?', 'There is no right answer. Write it down, and ask about it in the next call.'],
    ],
    mistakes: [
      ['He clicks Print again and again.', 'Each click is one more page in the queue. Open the queue, cancel all, print once.'],
      ['He switches off the PC with the button when something hangs.', 'This is the last way, not the first. First End task, then Restart from the Start menu.'],
      ['He says "It does not work" and nothing else.', 'Ask only: "What did you want? What did you see?" After three times he will say it by himself.'],
      ['He is disappointed because a part of the assessment was wrong.', 'Show him the day 1 page. A week ago these were things that he could not do.'],
    ],
    files: [`Final assessment: ${FINAL_TASKS.length} pieces of work. Three traps: an invoice from 2026 among the ones from 2027, a delivery day that only the team chat knows, and an email that looks like one from Ines. The green badge is needed from 1 June and costs €35.`],
  },
];

/** What to do before the first day, and how to help on a call. */
export const BEFORE: string[] = [
  'Send him his personal link and the PIN in two different messages, for example one by email and one by phone.',
  'Ask him to open the link on his Windows PC, in Edge or Chrome. The practice PC needs a window that is at least 900 pixels wide. On a phone he can read, answer questions and look up words.',
  'Ask him to install it: in Edge the menu with three dots, "More tools", "Apps", "Install this site as an app". After the first visit it also works without internet.',
  'Check that he has Word and Excel, or LibreOffice. For the practice files both are fine.',
  'Print the sheet for the wall, or ask him to print it.',
  'Agree on one time of the day for the call, and keep it. Ten minutes are enough.',
];
export const ON_THE_CALL: string[] = [
  'He holds the mouse, always. Do not take over his screen.',
  'Do not say where to click. Ask "What do you want to do?" and "Where could that be?" Then count to ten.',
  'Say the name of the thing, not the colour or the place: "the address bar", not "that thing up there".',
  'One problem per call. Write the others down for tomorrow.',
  'When he did something wrong, first ask what he expected. Very often his idea was reasonable.',
  'Do not say "It is easy". When it is easy and he cannot do it, he feels stupid.',
];
export const LATER: string[] = [
  'He missed a day: nothing is lost and nothing is late. The plan waits, and the course starts where he stopped.',
  'The same task needs help three times: do it together on the call, on his real PC. Then let him do it once more alone.',
  'He is bored: he can leave out what he showed in the first look. The part "If you have time" is for days when he is fast.',
  'He wants to stop: ask for five minutes only, one review. Most of the time he goes on.',
  'After the week: reviews still come back after 3 and 7 days. Call him once after a week and once after a month, and ask what he used at work.',
];

/** The lines of one day for the table in the handbook. */
export const skillsForMentor = (day: number): string[][] =>
  SKILLS.filter((s) => s.day === day).map((s) => [s.title, `${s.minutes} min`, s.extra ? 'if there is time' : 'needed']);
