import type { WebPage } from '@lumen/sim';

/** Newspapers, blogs, forums and shops: some are careful, some are old, and some want his money. */
export const VOICES: WebPage[] = [
  {
    url: 'vantalk.example/green-badge', title: 'Port Alder wants €120 from every van', site: 'VanTalk, a blog', style: 'junk', author: 'Rick', date: '2 February 2027', words: 'port alder green badge van vans old town cost price euro start may', snippet: 'From 1 May every van pays €120. They want us all to stop working.',
    blocks: [
      { kind: 'p', text: 'It is a scandal. From 1 May every van needs a green badge for the old town of Port Alder, and it costs €120. My cousin knows somebody in the town hall.' },
      { kind: 'p', text: 'Tell all drivers. Nobody asked us.' },
    ],
  },
  {
    url: 'millbrookcourier.example/kestrel', title: 'Kestrel Packaging moves to a bigger hall', site: 'Millbrook Courier', style: 'news', author: 'Dina Farrow', date: '10 April 2027', words: 'kestrel packaging closing closes moving move eastholt news', snippet: '"We are growing, not closing", says owner Paul Venn.',
    blocks: [
      { kind: 'p', text: 'Kestrel Packaging leaves its old building at Dock Road on 3 May. "We are growing, not closing", owner Paul Venn told the Courier. All 34 people keep their jobs.' },
      { kind: 'p', text: 'The company showed us the contract for the new hall at Mill Lane.' },
    ],
  },
  {
    url: 'millbrookcourier.example/bridge', title: 'Harbour bridge closed until 30 April', site: 'Millbrook Courier', style: 'news', author: 'Leo Marsh', date: '2 March 2027', words: 'port alder harbour bridge closed open road repair', snippet: 'Drivers to Port Alder must take the road over Eastholt.',
    blocks: [{ kind: 'p', text: 'The harbour bridge in Port Alder closes on 8 March. The town expects to open it again on 30 April. Until then, drivers take the road over Eastholt, about 25 minutes more.' }],
  },
  {
    url: 'tradewhisper.example/kestrel-is-finished', title: 'KESTREL PACKAGING IS FINISHED', site: 'TradeWhisper', style: 'junk', words: 'kestrel packaging closing closes finished shock', snippet: 'Insiders say: the doors close for ever. Share this before they delete it.',
    blocks: [
      { kind: 'p', text: 'Everybody knows it, but nobody says it. Our secret source confirms that Kestrel Packaging closes its doors for ever. Who will pay for your boxes now?' },
      { kind: 'p', text: 'Share this page before they delete it.' },
      { kind: 'button', text: 'Buy safe boxes from our partner', action: { kind: 'go', url: 'fastparcel-offers.example' } },
    ],
  },
  {
    url: 'bakersboard.example/swiftlane-weight', title: 'How heavy can a Swiftlane parcel be?', site: 'Bakers Board, a forum', style: 'forum', author: 'crusty_dave', date: '14 June 2021', words: 'swiftlane parcel weight how heavy kg limit maximum', snippet: 'crusty_dave: "40 kilos, no problem, I do it all the time."',
    blocks: [{ kind: 'p', text: 'crusty_dave: 40 kilos, no problem, I do it all the time.' }, { kind: 'p', text: 'mel_bakes: Not sure that is still right. Look at their site.' }],
  },
  {
    url: 'bakersboard.example/northmill-recall', title: 'STOP using Northmill flour, all of it', site: 'Bakers Board, a forum', style: 'forum', author: 'breadhead77', date: '12 April 2027', words: 'northmill flour recall lot stop bags', snippet: 'breadhead77: "Lot 4417 and all the others. A friend told me."',
    blocks: [{ kind: 'p', text: 'breadhead77: Throw away all your Northmill flour. Lot 4417 and all the others. A friend told me, and he knows somebody there.' }, { kind: 'p', text: 'mel_bakes: Where does it say that?' }, { kind: 'p', text: 'breadhead77: Everybody knows it.' }],
  },
  {
    url: 'bakersboard.example/label-printer', title: 'Label printer shows an error, help', site: 'Bakers Board, a forum', style: 'forum', author: 'pastrypete', date: '3 May 2022', words: 'label printer error code help e-72 labelpro switch off', snippet: 'pastrypete: "Mine showed E-72. I switched it off for a while, then it was fine."',
    blocks: [{ kind: 'p', text: 'pastrypete: Mine showed E-72. I switched it off for a while, then it was fine.' }],
  },
  {
    url: 'printertricks.example/errors', title: '17 label printer errors that nobody explains', site: 'Printer Tricks', style: 'blog', cookies: true, words: 'label printer error errors code tricks fix', snippet: 'Number 9 will surprise you. Read our big list.',
    blocks: [{ kind: 'p', text: 'Errors can have many reasons. It is always good to check everything. In this article we look at printers in general.' }, { kind: 'p', text: 'Sometimes it helps to buy a new printer. See our offers.' }],
  },
  {
    url: 'manualmonster.example/labelpro-lp-40', title: 'LabelPro LP-40 manual FREE DOWNLOAD', site: 'ManualMonster', style: 'junk', cookies: true, asks: 'notifications', words: 'labelpro lp-40 manual download free pdf label printer', snippet: 'Free manual and driver. 100% safe. Download now.',
    blocks: [
      { kind: 'button', text: 'DOWNLOAD NOW', action: { kind: 'download', name: 'LP-40_driver_setup.exe', file: 'LP-40_driver_setup.exe' } },
      { kind: 'small', text: 'Advertisement' },
      { kind: 'p', text: 'You need our free updater to open the manual.' },
    ],
  },
  {
    url: 'oldcoopers.example/rye', title: 'Rye whiskey, 12 years old', site: 'Old Coopers', style: 'shop', words: 'rye whiskey bottle port alder course tasting evening', snippet: 'A course in tasting rye whiskey, every Friday in Port Alder.',
    blocks: [{ kind: 'p', text: 'Whiskey made from rye. Tasting course every Friday at 19:00 in Port Alder.' }],
  },
  {
    url: 'spiritsguide.example/rye-course', title: 'The best rye whiskey courses', site: 'Spirits Guide', style: 'blog', words: 'rye whiskey course courses best', snippet: 'Five evenings for friends of rye whiskey.',
    blocks: [{ kind: 'p', text: 'We visited five whiskey courses.' }],
  },
  {
    url: 'alderschool.example/rye-bread', title: 'Rye bread for beginners', site: 'Alder Evening School', style: 'service', date: 'Spring 2027', words: 'rye bread course beginners port alder evening baking', snippet: 'Four evenings in the school kitchen. Starts on 4 May 2027.',
    blocks: [{ kind: 'p', text: 'Four Tuesday evenings in the school kitchen in Port Alder. Starts on 4 May 2027. €60 with all ingredients.' }],
  },
];
