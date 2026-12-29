import type { WebPage } from '@lumen/sim';

const MILLBROOK = 'millbrook.example';
const TOWN = 'Town of Millbrook';

/** Public pages: the towns and the Food Office. */
export const TOWNS: WebPage[] = [
  {
    url: MILLBROOK, title: 'Online services', site: TOWN, style: 'public', words: 'millbrook town hall services online recycling street report council', snippet: 'Book, report and take part, without a visit to the town hall.',
    blocks: [
      { kind: 'links', items: [
        { text: 'Recycling centre', url: `${MILLBROOK}/recycling`, note: 'Opening hours and booking for companies' },
        { text: 'Report a problem in the street', url: `${MILLBROOK}/report`, note: 'Lamps, holes, rubbish' },
        { text: 'Have your say', url: `${MILLBROOK}/have-your-say`, note: 'Open questions of the town' },
      ] },
    ],
  },
  {
    url: `${MILLBROOK}/recycling`, title: 'Recycling centre', site: TOWN, style: 'public', date: 'Updated 2 March 2027', words: 'millbrook recycling centre waste company booking cardboard opening hours', snippet: 'Companies book a time first. It is free for paper and cardboard.',
    blocks: [
      { kind: 'table', rows: [['Day', 'Open for companies'], ['Tuesday', '08:00 to 12:00'], ['Thursday', '13:00 to 17:00']] },
      { kind: 'p', text: 'Companies book a time first. Paper and cardboard cost nothing.' },
      { kind: 'button', text: 'Book a time', action: { kind: 'go', url: `${MILLBROOK}/recycling/booking` } },
    ],
  },
  {
    url: `${MILLBROOK}/recycling/booking`, title: 'Book a time at the recycling centre', site: TOWN, style: 'public',
    blocks: [
      { kind: 'small', text: 'Fields with * are needed. We use your data only for this booking and delete it after 30 days.' },
      { kind: 'form', id: 'recycling', submit: 'Send the booking', next: `${MILLBROOK}/recycling/booked`, fields: [
        { name: 'company', label: 'Company', type: 'text', required: true },
        { name: 'email', label: 'Email for the answer', type: 'email', required: true, hint: 'We send the confirmation to this address.' },
        { name: 'waste', label: 'What do you bring?', type: 'choice', options: ['Paper and cardboard', 'Wood', 'Metal'], required: true },
        { name: 'time', label: 'When?', type: 'choice', options: ['Tuesday 08:00', 'Tuesday 10:00', 'Thursday 13:00', 'Thursday 15:00'], required: true },
        { name: 'birthday', label: 'Date of birth of the driver', type: 'text', hint: 'Not needed. For our statistics.' },
      ] },
    ],
  },
  { url: `${MILLBROOK}/recycling/booked`, title: 'Your booking has arrived', site: TOWN, style: 'public', blocks: [{ kind: 'p', text: 'Booking number RC-2094. Show this number at the gate. You also get it by email.' }] },
  {
    url: `${MILLBROOK}/report`, title: 'Report a problem in the street', site: TOWN, style: 'public', words: 'millbrook report street lamp light broken hole road rubbish', snippet: 'Tell us about a broken lamp or a hole in the road. We usually repair it within a week.',
    blocks: [
      { kind: 'small', text: 'Fields with * are needed.' },
      { kind: 'form', id: 'report', submit: 'Send the report', next: `${MILLBROOK}/report/sent`, fields: [
        { name: 'kind', label: 'What is the problem?', type: 'choice', options: ['Street lamp', 'Hole in the road', 'Rubbish'], required: true },
        { name: 'place', label: 'Where exactly?', type: 'text', required: true, hint: 'Street and house number, or something that we can see from the road.' },
        { name: 'what', label: 'What do you see?', type: 'long', required: true },
        { name: 'email', label: 'Your email', type: 'email', hint: 'Only if you want an answer.' },
      ] },
    ],
  },
  { url: `${MILLBROOK}/report/sent`, title: 'Thank you for your report', site: TOWN, style: 'public', blocks: [{ kind: 'p', text: 'Report number ST-518. Our team looks at it within two working days.' }] },
  {
    url: `${MILLBROOK}/have-your-say`, title: 'Have your say: quiet mornings at Canal Yard', site: TOWN, style: 'public', date: 'Open until 30 April 2027', words: 'millbrook have your say canal yard delivery vans quiet morning opinion council question', snippet: 'Should delivery vans wait until 07:00? Companies and neighbours can answer until 30 April.',
    blocks: [
      { kind: 'p', text: 'Neighbours of Canal Yard ask for quiet mornings. The town plans to allow delivery vans only after 07:00. Before the council decides on 12 May, everybody who lives or works there can answer.' },
      { kind: 'form', id: 'say', submit: 'Send my answer', next: `${MILLBROOK}/have-your-say/thanks`, fields: [
        { name: 'who', label: 'I answer for', type: 'choice', options: ['Myself', 'A company'], required: true },
        { name: 'view', label: 'Vans only after 07:00?', type: 'choice', options: ['Yes', 'Yes, but not on every day', 'No'], required: true },
        { name: 'why', label: 'Why?', type: 'long', required: true, hint: 'Answers are public. Do not write private things.' },
        { name: 'public', label: 'I know that everybody can read my answer.', type: 'check', required: true },
      ] },
    ],
  },
  { url: `${MILLBROOK}/have-your-say/thanks`, title: 'Your answer is on the list', site: TOWN, style: 'public', blocks: [{ kind: 'p', text: 'The council reads all answers before 12 May. You find the decision on this page.' }] },
  {
    url: 'portalder.example/van-badge', title: 'Green badge for vans in the old town', site: 'Town of Port Alder', style: 'public', date: '14 April 2027', words: 'port alder green badge van vans old town cost price euro start june may rule', snippet: 'What the badge costs, who needs it, and when it starts.',
    blocks: [
      { kind: 'p', text: 'From 1 June 2027, vans need a green badge to drive into the old town. The first plan was 1 May. The council moved the date on 13 April.' },
      { kind: 'table', rows: [['Badge', 'Price for one year'], ['Van up to 3.5 tonnes', '€35'], ['Bigger van', '€120']] },
      { kind: 'p', text: 'Delivery vans of shops and suppliers are usually lighter than 3.5 tonnes. The weight is in the papers of the van.' },
    ],
  },
  {
    url: 'portalder.example', title: 'Port Alder', site: 'Town of Port Alder', style: 'public', words: 'port alder town harbour', snippet: 'News and services of the town.',
    blocks: [{ kind: 'links', items: [{ text: 'Green badge for vans', url: 'portalder.example/van-badge' }, { text: 'Harbour bridge', url: 'portalder.example/bridge' }, { text: 'Spring market 2027', url: 'portalder.example/market' }] }],
  },
  {
    url: 'portalder.example/bridge', title: 'Harbour bridge is open again', site: 'Town of Port Alder', style: 'public', date: '11 April 2027', words: 'port alder harbour bridge open closed road repair', snippet: 'Since 9 April cars and vans can cross the bridge again.',
    blocks: [{ kind: 'p', text: 'The repair was finished three weeks early. Since 9 April cars and vans up to 7.5 tonnes can cross the bridge again.' }],
  },
  {
    url: 'portalder.example/market', title: 'Spring market 2027', site: 'Town of Port Alder', style: 'public', date: '20 March 2027', asks: 'location', words: 'port alder spring market 2027 stall price stalls', snippet: '8 May 2027. Stalls, prices and the plan.',
    blocks: [
      { kind: 'p', text: 'Saturday 8 May 2027, from 09:00 to 17:00.' },
      { kind: 'table', rows: [['Stall', 'Price for the day'], ['Small, 3 metres', '€42'], ['Large, 6 metres', '€78']] },
      { kind: 'button', text: 'Plan of the stalls (PDF)', action: { kind: 'download', name: 'Stall plan.pdf', file: 'Stall plan.pdf' } },
    ],
  },
  {
    url: 'portalder.example/archive/market-2026', title: 'Spring market 2026', site: 'Town of Port Alder', style: 'public', date: '12 March 2026', words: 'port alder spring market 2026 stall price stalls small large', snippet: 'Stalls and prices. A small stall costs €35.',
    blocks: [{ kind: 'p', text: 'Saturday 9 May 2026.' }, { kind: 'table', rows: [['Stall', 'Price for the day'], ['Small, 3 metres', '€35'], ['Large, 6 metres', '€65']] }],
  },
  {
    url: 'eastholt.example/market', title: 'Market in Eastholt', site: 'Town of Eastholt', style: 'public', date: 'Updated 5 January 2027', words: 'eastholt market days times mill square', snippet: 'Every Thursday on Mill Square.',
    blocks: [{ kind: 'p', text: 'Every Thursday from 08:00 to 13:00 on Mill Square. Vans can unload until 07:45.' }],
  },
  {
    url: 'foodoffice.example/recalls', title: 'Food recalls this month', site: 'Food Office', style: 'public', date: '12 April 2027', words: 'food office recall recalls flour northmill lot april', snippet: 'The official list of food that shops must take back.',
    blocks: [
      { kind: 'table', rows: [['Date', 'Product', 'Lot'], ['12 April', 'Northmill bread flour 16 kg', '3980'], ['8 April', 'Greenleaf dried apples 200 g', 'A12 to A15']] },
      { kind: 'p', text: 'Only the lots in this list are affected.' },
    ],
  },
];
