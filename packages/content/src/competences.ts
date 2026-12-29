/** The 21 competences of DigComp 3.0. Names from the framework, short explanations written for this course. */
export const COMPETENCES = {
  '1.1': { name: 'Browsing, searching and filtering information', plain: 'Find what you need online and on the PC' },
  '1.2': { name: 'Evaluating information', plain: 'Decide if a page or an answer can be trusted' },
  '1.3': { name: 'Managing information', plain: 'Name, sort and find files again' },
  '2.1': { name: 'Interacting through and with digital technologies', plain: 'Write emails, chat and take part in a video meeting' },
  '2.2': { name: 'Sharing information and content through digital technologies', plain: 'Send and share files with the right people' },
  '2.3': { name: 'Engaging in citizenship through digital technologies', plain: 'Use public services online' },
  '2.4': { name: 'Collaborating through digital technologies', plain: 'Work on the same file with other people' },
  '2.5': { name: 'Digital behaviour', plain: 'Choose the right tone, and the right people to write to' },
  '2.6': { name: 'Managing digital identity', plain: 'Look after your accounts and what others see of you' },
  '3.1': { name: 'Developing digital content', plain: 'Make letters, tables and a CV' },
  '3.2': { name: 'Integrating and re-elaborating digital content', plain: 'Improve and combine content that exists already' },
  '3.3': { name: 'Copyright and licences', plain: 'Know which pictures and texts you may use' },
  '3.4': { name: 'Computational thinking and programming', plain: 'Give the computer a rule, and let it do the work' },
  '4.1': { name: 'Protecting devices', plain: 'Keep the PC and its files safe' },
  '4.2': { name: 'Protecting personal data and privacy', plain: 'Decide who gets your data' },
  '4.3': { name: 'Supporting wellbeing', plain: 'Work at a PC without pain or stress' },
  '4.4': { name: 'Protecting the environment', plain: 'Use less energy and less space' },
  '5.1': { name: 'Identifying and solving technical problems', plain: 'Fix the usual faults yourself' },
  '5.2': { name: 'Identifying needs and digital technological responses', plain: 'Choose the right tool and set it up for you' },
  '5.3': { name: 'Identifying creative solutions using digital technologies', plain: 'Use tools in a new way to solve a problem' },
  '5.4': { name: 'Identifying and addressing digital competence needs', plain: 'Know what you still need to learn, and how to ask' },
} as const;
export type CompetenceId = keyof typeof COMPETENCES;
export const COMPETENCE_IDS = Object.keys(COMPETENCES) as CompetenceId[];
export const AREAS: Record<string, string> = {
  1: 'Information', 2: 'Communication and working together', 3: 'Making content', 4: 'Safety, health and the environment', 5: 'Solving problems',
};
