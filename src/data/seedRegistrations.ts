import type { StudentRegistration } from '../types';

export const STUDENT_NEEDS_OPTIONS = [
  'Need Certificate',
  'Workshop Kit',
  'Team Participation',
  'Refreshments',
] as const;

export const SEED_REGISTRATIONS: StudentRegistration[] = [
  {
    id: 'reg-seed-1',
    eventId: 'evt-codesprint-2026',
    studentName: 'Sneha Patil',
    studentEmail: 'sneha.patil@college.edu',
    department: 'BCA',
    mode: 'team',
    teamName: 'ByteBuilders',
    teamLeader: 'Sneha Patil',
    teamMembers: [
      { name: 'Karan Mehta', rollNo: 'BCA-204' },
      { name: 'Diya Nair', rollNo: 'BCA-211' },
      { name: 'Ritik Verma', rollNo: 'CS-118' },
    ],
    needs: ['Team Participation', 'Refreshments', 'Need Certificate'],
    note: 'Participating in a 4-member full-stack team.',
    registeredAt: '2026-02-10T10:15:00.000Z',
  },
  {
    id: 'reg-seed-2',
    eventId: 'evt-uiux-bootcamp-2026',
    studentName: 'Rohan Joshi',
    studentEmail: 'rohan.joshi@college.edu',
    department: 'MSc IT',
    mode: 'individual',
    needs: ['Workshop Kit', 'Need Certificate'],
    note: 'Bringing personal laptop with Figma pre-installed.',
    registeredAt: '2026-02-11T14:30:00.000Z',
  },
  {
    id: 'reg-seed-3',
    eventId: 'evt-science-fair-2026',
    studentName: 'Anjali Deshmukh',
    studentEmail: 'anjali.d@college.edu',
    department: 'BSc Science',
    mode: 'individual',
    needs: ['Need Certificate', 'Refreshments'],
    note: 'Presenting solar micro-grid prototype.',
    registeredAt: '2026-02-12T09:45:00.000Z',
  },
];
