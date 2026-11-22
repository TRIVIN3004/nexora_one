// Unified Portal Storage & Offline State Manager for Nexora One
// Developed by Trivin

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: 'ADMIN' | 'EMPLOYEE' | 'MENTOR' | 'STUDENT';
  designation: string;
  department: string;
  isLoggedIn: boolean;
}

export const defaultTrivinUser: AuthUser = {
  id: 'NX-EMP-TRIVIN',
  name: 'Trivin',
  email: 'trivin@nexoratechs.com',
  role: 'ADMIN',
  designation: 'Lead Developer & Chief Architect',
  department: 'Core Engineering & Architecture',
  isLoggedIn: true
};

export interface ConnectBroadcast {
  id: string;
  title: string;
  content: string;
  author: string;
  category: 'General' | 'Engineering' | 'Executive' | 'HR';
  priority: 'NORMAL' | 'URGENT' | 'PINNED';
  timestamp: string;
  likes: number;
}

export interface ConnectMeeting {
  id: string;
  title: string;
  agenda: string;
  date: string;
  time: string;
  platform: 'Google Meet' | 'MS Teams' | 'Zoom';
  link: string;
  host: string;
  participants: number;
}

export interface ConnectWebinar {
  id: string;
  title: string;
  speaker: string;
  date: string;
  time: string;
  duration: string;
  tags: string[];
  registered: boolean;
}

export interface ConnectTicket {
  id: string;
  subject: string;
  category: 'IT' | 'Hardware' | 'HR' | 'Access' | 'Project';
  priority: 'LOW' | 'MEDIUM' | 'HIGH';
  status: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED';
  createdAt: string;
}

export interface AttendanceRecord {
  id: string;
  userId: string;
  userName: string;
  date: string;
  checkInTime: string;
  checkOutTime: string | null;
  hoursWorked: number;
  status: 'ACTIVE' | 'COMPLETED';
}

export interface DprEntry {
  id: string;
  date: string;
  member: string;
  department: string;
  project: string;
  tasksCompleted: string[];
  blockers: string;
  tomorrowPlan: string;
  hoursWorked: number;
  submittedAt: string;
}

export interface PrdamsCertificate {
  id: string;
  hash: string;
  recipientName: string;
  recipientEmail: string;
  projectName: string;
  role: string;
  issueDate: string;
  tenure: string;
  verified: boolean;
  signature: string;
}

export interface InternshipDailyReport {
  id: string;
  date: string;
  studentName: string;
  studentId: string;
  content: string;
  blockers: string;
  hoursWorked: number;
  qualityScore: number;
  sentiment: number;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  reviewFeedback?: string;
  submittedAt: string;
}

export interface InternshipTask {
  id: string;
  title: string;
  description: string;
  assignedToName: string;
  assignedToId: string;
  createdByName: string;
  status: 'assigned' | 'submitted' | 'completed' | 'failed' | 'expired';
  dueDate: string;
  submittedAt?: string;
  submissionUrl?: string;
  submissionText?: string;
  score?: number;
  feedback?: string;
}

export interface InternshipAttendanceRecord {
  id: string;
  personName: string;
  role: 'student' | 'mentor';
  date: string;
  status: 'present' | 'absent' | 'leave';
  markedAt: string;
}

export interface InternshipDocument {
  id: string;
  title: string;
  description: string;
  fileName: string;
  fileType: string;
  fileSize: string;
  uploadedBy: string;
  uploadedAt: string;
  downloadUrl?: string;
}

export interface InternshipAnnouncement {
  id: string;
  title: string;
  content: string;
  author: string;
  date: string;
  priority: 'NORMAL' | 'URGENT';
}

export interface InternshipStudentProfile {
  id: string;
  name: string;
  email: string;
  domain: string;
  college: string;
  mentorName: string;
  mentorId: string;
  batch: 'Platinum Batch' | 'Gold Batch' | 'Silver Batch' | 'Remedial Batch';
  attendanceRate: number;
  taskCompletionRate: number;
  avgScore: number;
  predictedGrade: 'Outstanding' | 'On Track' | 'At Risk';
  riskLevel: 'Low' | 'Medium' | 'High';
  certificateIssued: boolean;
  certificateCode?: string;
}

export interface InternshipMentorProfile {
  id: string;
  name: string;
  email: string;
  department: string;
  specialization: string;
  activeMenteesCount: number;
}

export interface InternshipAssignment {
  id: string;
  week: number;
  title: string;
  studentName: string;
  githubUrl: string;
  demoUrl: string;
  submittedAt: string;
  status: 'SUBMITTED' | 'UNDER_REVIEW' | 'APPROVED' | 'REVISION_NEEDED';
  score?: number;
  feedback?: string;
}

// Initial Seed Data with Trivin
const initialBroadcasts: ConnectBroadcast[] = [
  {
    id: 'bc-1',
    title: 'Nexora One Unified Platform Release v2.0',
    content: 'All 5 core Nexora portals have been merged into Nexora One for Android, iOS, and Desktop by Trivin. Full offline attendance and DPR logging enabled.',
    author: 'Trivin (Lead Developer & Chief Architect)',
    category: 'Engineering',
    priority: 'PINNED',
    timestamp: 'Today at 09:30 AM',
    likes: 54
  },
  {
    id: 'bc-2',
    title: 'Multi-Platform Sync: Android, iOS & Desktop Ready',
    content: 'Capacitor Android and iOS bridges, along with Electron desktop packaging, are fully operational.',
    author: 'Trivin (Lead Developer)',
    category: 'Executive',
    priority: 'NORMAL',
    timestamp: 'Yesterday at 04:15 PM',
    likes: 42
  },
  {
    id: 'bc-3',
    title: 'Portal Security & Role Verification Standard v2',
    content: 'PRDAMS cryptographic certificate verification and attendance timecards are synchronized to the active employee profile.',
    author: 'Trivin (Lead Developer)',
    category: 'General',
    priority: 'NORMAL',
    timestamp: '2 days ago',
    likes: 38
  }
];

const initialMeetings: ConnectMeeting[] = [
  {
    id: 'mt-1',
    title: 'Nexora Architecture & Multi-Platform Sync',
    agenda: 'Review Capacitor 8 Android & iOS build pipelines and desktop responsive controls.',
    date: '2026-11-14',
    time: '10:00 AM - 11:00 AM',
    platform: 'Google Meet',
    link: 'https://meet.google.com/nex-arch-sync',
    host: 'Trivin',
    participants: 8
  },
  {
    id: 'mt-2',
    title: 'Internship Cohort Weekly Demo Day',
    agenda: 'AI & Web intern presentations on modular projects and PRDAMS validation.',
    date: '2026-11-15',
    time: '03:00 PM - 04:30 PM',
    platform: 'MS Teams',
    link: 'https://teams.microsoft.com/l/meetup/nexora-demo',
    host: 'Trivin',
    participants: 24
  }
];

const initialWebinars: ConnectWebinar[] = [
  {
    id: 'wb-1',
    title: 'Building Production AI Agents & Multi-Platform Systems',
    speaker: 'Trivin, Lead Developer & Chief Architect',
    date: 'Nov 20, 2026',
    time: '05:00 PM IST',
    duration: '90 Mins',
    tags: ['AI Agents', 'Architecture', 'TypeScript'],
    registered: true
  },
  {
    id: 'wb-2',
    title: 'Full-Stack Mobile Apps with React 19 & Capacitor',
    speaker: 'Trivin, Lead Developer & Chief Architect',
    date: 'Nov 27, 2026',
    time: '04:00 PM IST',
    duration: '60 Mins',
    tags: ['Capacitor', 'React 19', 'iOS/Android'],
    registered: false
  }
];

const initialTickets: ConnectTicket[] = [
  {
    id: 'NX-8921',
    subject: 'Request Supabase Transaction Pooler Read Replica',
    category: 'IT',
    priority: 'MEDIUM',
    status: 'IN_PROGRESS',
    createdAt: '2026-11-12'
  },
  {
    id: 'NX-8922',
    subject: 'Certbot SSL Certificate Auto-renewal for Staging API',
    category: 'Project',
    priority: 'HIGH',
    status: 'OPEN',
    createdAt: '2026-11-13'
  }
];

const initialAttendanceHistory: AttendanceRecord[] = [
  {
    id: 'att-01',
    userId: 'NX-EMP-TRIVIN',
    userName: 'Trivin',
    date: new Date(Date.now() - 86400000).toISOString().split('T')[0],
    checkInTime: '09:00 AM',
    checkOutTime: '05:30 PM',
    hoursWorked: 8.5,
    status: 'COMPLETED'
  },
  {
    id: 'att-02',
    userId: 'NX-EMP-TRIVIN',
    userName: 'Trivin',
    date: new Date(Date.now() - 172800000).toISOString().split('T')[0],
    checkInTime: '09:15 AM',
    checkOutTime: '05:45 PM',
    hoursWorked: 8.5,
    status: 'COMPLETED'
  }
];

const initialDprList: DprEntry[] = [
  {
    id: 'dpr-01',
    date: new Date().toISOString().split('T')[0],
    member: 'Trivin',
    department: 'Core Engineering & Architecture',
    project: 'Nexora One',
    tasksCompleted: [
      'Configured unified mobile & desktop responsive shell',
      'Integrated PRDAMS Certificate Generator and Verification scanner',
      'Synchronized Capacitor Android & iOS platform bridges',
      'Created DPR submission & instant PDF report generator'
    ],
    blockers: 'None. All build pipelines pass successfully.',
    tomorrowPlan: 'Expand offline sync queue and fine-tune desktop window controls.',
    hoursWorked: 8.5,
    submittedAt: '06:30 PM'
  },
  {
    id: 'dpr-02',
    date: new Date(Date.now() - 86400000).toISOString().split('T')[0],
    member: 'Trivin',
    department: 'Core Engineering & Architecture',
    project: 'Nexora Connect',
    tasksCompleted: [
      'Implemented offline attendance punch card with live timer',
      'Added stress relief mini-games suite',
      'Configured meeting room integration'
    ],
    blockers: 'None.',
    tomorrowPlan: 'Unify with Nexora One master app.',
    hoursWorked: 8.0,
    submittedAt: '06:00 PM'
  }
];

const initialCertificates: PrdamsCertificate[] = [
  {
    id: 'PRD-2026-001',
    hash: 'NX-8F92A1-VERIFIED',
    recipientName: 'Trivin',
    recipientEmail: 'trivin@nexoratechs.com',
    projectName: 'Nexora One & Unified Portals Suite',
    role: 'Lead Developer & Chief Architect',
    issueDate: '2026-10-15',
    tenure: 'Permanent',
    verified: true,
    signature: 'Trivin (Lead Architect)'
  }
];

const initialInternshipStudents: InternshipStudentProfile[] = [
  {
    id: 'stud-1',
    name: 'Trivin',
    email: 'trivin@nexora.com',
    domain: 'Autonomous AI & Full-Stack Systems',
    college: 'Nexora Institute of Technology',
    mentorName: 'Shakthi J.',
    mentorId: 'ment-1',
    batch: 'Platinum Batch',
    attendanceRate: 0.96,
    taskCompletionRate: 0.88,
    avgScore: 96.5,
    predictedGrade: 'Outstanding',
    riskLevel: 'Low',
    certificateIssued: true,
    certificateCode: 'NX-CERT-2026-A94F81'
  },
  {
    id: 'stud-2',
    name: 'Kavitha R.',
    email: 'kavitha@nexora.com',
    domain: 'Cloud Infrastructure & DevOps',
    college: 'Nexora Institute of Technology',
    mentorName: 'Shakthi J.',
    mentorId: 'ment-1',
    batch: 'Gold Batch',
    attendanceRate: 0.92,
    taskCompletionRate: 0.80,
    avgScore: 88.0,
    predictedGrade: 'On Track',
    riskLevel: 'Low',
    certificateIssued: false
  },
  {
    id: 'stud-3',
    name: 'Dinesh Kumar',
    email: 'dinesh@nexora.com',
    domain: 'UI/UX Design & Human Interface',
    college: 'Nexora Institute of Technology',
    mentorName: 'Arun V.',
    mentorId: 'ment-2',
    batch: 'Silver Batch',
    attendanceRate: 0.78,
    taskCompletionRate: 0.65,
    avgScore: 74.0,
    predictedGrade: 'On Track',
    riskLevel: 'Medium',
    certificateIssued: false
  }
];

const initialInternshipMentors: InternshipMentorProfile[] = [
  {
    id: 'ment-1',
    name: 'Shakthi J.',
    email: 'shakthi@nexora.com',
    department: 'Autonomous Systems & Core Platforms',
    specialization: 'Full-Stack Web, Mobile, and Edge AI Architecture',
    activeMenteesCount: 8
  },
  {
    id: 'ment-2',
    name: 'Arun V.',
    email: 'arun@nexora.com',
    department: 'Cloud Infrastructure & DevOps',
    specialization: 'Container Orchestration, CI/CD, and Security',
    activeMenteesCount: 6
  }
];

const initialInternshipTasks: InternshipTask[] = [
  {
    id: 'task-101',
    title: 'Modern Multi-Platform UI Architecture & State Management',
    description: 'Design and implement unified responsive layouts across Android, iOS, and Desktop with Capacitor and Vite.',
    assignedToName: 'Trivin',
    assignedToId: 'stud-1',
    createdByName: 'Shakthi J.',
    status: 'completed',
    dueDate: '2026-11-15T18:00:00Z',
    submittedAt: '2026-11-14T16:20:00Z',
    submissionUrl: 'https://github.com/TRIVIN3004/nexora_one',
    submissionText: 'Engineered unified component structure with TailwindCSS 4, React 19, and capacitor bridges.',
    score: 98,
    feedback: 'Outstanding architecture and flawless execution across all targets! Evaluated by Trivin.'
  },
  {
    id: 'task-102',
    title: 'Supabase Cloud Pooler Integration & Real-Time Attendance Punch',
    description: 'Connect to Supabase transaction pooler for seamless biometric attendance sync and DPR daily logging.',
    assignedToName: 'Trivin',
    assignedToId: 'stud-1',
    createdByName: 'Shakthi J.',
    status: 'completed',
    dueDate: '2026-11-18T18:00:00Z',
    submittedAt: '2026-11-17T11:45:00Z',
    submissionUrl: 'https://github.com/TRIVIN3004/nexora_one',
    submissionText: 'Integrated Supabase pooler endpoints with offline fallback resilience.',
    score: 95,
    feedback: 'Excellent zero-latency caching mechanism and secure credential handling.'
  },
  {
    id: 'task-103',
    title: 'FastAPI Backend Endpoints & NLP Report Analyzer Integration',
    description: 'Integrate NLTK VADER sentiment analysis and structural scoring with FastAPI serverless endpoints.',
    assignedToName: 'Trivin',
    assignedToId: 'stud-1',
    createdByName: 'Shakthi J.',
    status: 'assigned',
    dueDate: '2026-11-26T18:00:00Z'
  },
  {
    id: 'task-104',
    title: 'Scikit-Learn Random Forest Classifier Pipeline & Risk Badging',
    description: 'Train and deploy student completion probability model with precision evaluation rubrics.',
    assignedToName: 'Trivin',
    assignedToId: 'stud-1',
    createdByName: 'Shakthi J.',
    status: 'assigned',
    dueDate: '2026-11-30T18:00:00Z'
  }
];

const initialInternshipReports: InternshipDailyReport[] = [
  {
    id: 'rep-1',
    date: '2026-11-21',
    studentName: 'Trivin',
    studentId: 'stud-1',
    content: 'Successfully configured multi-platform build scripts for Android APK, Windows Portable EXE, and Web deployment. Resolved secret scanning filters in CI/CD.',
    blockers: 'None. All pipelines compiling cleanly.',
    hoursWorked: 8.5,
    qualityScore: 96,
    sentiment: 0.85,
    status: 'APPROVED',
    reviewFeedback: 'Great momentum and proactive build automation.',
    submittedAt: '06:15 PM'
  },
  {
    id: 'rep-2',
    date: '2026-11-20',
    studentName: 'Trivin',
    studentId: 'stud-1',
    content: 'Engineered DPR punch credentials verification modal and unified navigation bar styling for tablet and desktop viewports.',
    blockers: 'None.',
    hoursWorked: 8.0,
    qualityScore: 94,
    sentiment: 0.78,
    status: 'APPROVED',
    reviewFeedback: 'UI looks immaculate and responsive.',
    submittedAt: '05:45 PM'
  }
];

const initialInternshipAttendance: InternshipAttendanceRecord[] = [
  { id: 'iatt-1', personName: 'Trivin', role: 'student', date: '2026-11-21', status: 'present', markedAt: '09:00 AM' },
  { id: 'iatt-2', personName: 'Trivin', role: 'student', date: '2026-11-20', status: 'present', markedAt: '09:10 AM' },
  { id: 'iatt-3', personName: 'Trivin', role: 'student', date: '2026-11-19', status: 'present', markedAt: '08:55 AM' },
  { id: 'iatt-4', personName: 'Trivin', role: 'student', date: '2026-11-18', status: 'present', markedAt: '09:05 AM' }
];

const initialInternshipDocuments: InternshipDocument[] = [
  {
    id: 'doc-1',
    title: 'Nexora Multi-Platform Engineering Architecture v2.0',
    description: 'System technical manual covering Capacitor 8 bridges, Electron packaging, and Supabase pooling.',
    fileName: 'Nexora_Architecture_Whitepaper_v2.pdf',
    fileType: 'application/pdf',
    fileSize: '1.8 MB',
    uploadedBy: 'Trivin',
    uploadedAt: '2026-11-18'
  },
  {
    id: 'doc-2',
    title: 'AI Machine Learning Performance Rubric Specification',
    description: 'Mathematical formulation of NLTK report scoring and Random Forest hyperparameter tuning.',
    fileName: 'AI_ML_Rubric_Specification.pdf',
    fileType: 'application/pdf',
    fileSize: '840 KB',
    uploadedBy: 'Trivin',
    uploadedAt: '2026-11-16'
  }
];

const initialInternshipAnnouncements: InternshipAnnouncement[] = [
  {
    id: 'iann-1',
    title: 'Mid-Term Capstone Milestone Submissions Due Friday',
    content: 'All interns enrolled in Cohort 2026-B must submit their Git repository URLs and demo links before Friday 5:00 PM for mentor grading.',
    author: 'Chief Academic Office',
    date: '2026-11-20',
    priority: 'URGENT'
  },
  {
    id: 'iann-2',
    title: 'Supabase Cloud Pooler Upgrade Completed',
    content: 'The database connection pooler has been upgraded for low-latency queries across South-East Asia. Offline sync will auto-resolve on reconnect.',
    author: 'Platform Infrastructure Team',
    date: '2026-11-17',
    priority: 'NORMAL'
  }
];

const initialAssignments: InternshipAssignment[] = [
  {
    id: 'asn-1',
    week: 1,
    title: 'Modern UI Architecture & State Management',
    studentName: 'Trivin Sakthi',
    githubUrl: 'https://github.com/TRIVIN3004/nexora_one',
    demoUrl: 'https://nexoratechs.xyz',
    submittedAt: '2026-11-10',
    status: 'APPROVED',
    score: 98,
    feedback: 'Outstanding component hierarchy and clean multi-platform architecture! Evaluated by Trivin.'
  }
];

// Helper functions for localStorage persistence
export const portalStorage = {
  // Auth user state
  getAuthUser: (): AuthUser => {
    const raw = localStorage.getItem('nexora_auth_user');
    return raw ? JSON.parse(raw) : defaultTrivinUser;
  },
  setAuthUser: (user: AuthUser) => {
    localStorage.setItem('nexora_auth_user', JSON.stringify(user));
  },
  logout: () => {
    localStorage.setItem('nexora_auth_user', JSON.stringify({ ...defaultTrivinUser, isLoggedIn: false }));
  },

  // Connect data
  getBroadcasts: (): ConnectBroadcast[] => {
    const raw = localStorage.getItem('nexora_connect_broadcasts');
    return raw ? JSON.parse(raw) : initialBroadcasts;
  },
  saveBroadcast: (bc: Omit<ConnectBroadcast, 'id' | 'likes'>) => {
    const all = portalStorage.getBroadcasts();
    const newBc: ConnectBroadcast = {
      ...bc,
      id: `bc-${Date.now()}`,
      likes: 0
    };
    const updated = [newBc, ...all];
    localStorage.setItem('nexora_connect_broadcasts', JSON.stringify(updated));
    return updated;
  },
  getMeetings: (): ConnectMeeting[] => {
    const raw = localStorage.getItem('nexora_connect_meetings');
    return raw ? JSON.parse(raw) : initialMeetings;
  },
  saveMeeting: (meeting: Omit<ConnectMeeting, 'id'>) => {
    const all = portalStorage.getMeetings();
    const newMeeting = { ...meeting, id: `mt-${Date.now()}` };
    const updated = [...all, newMeeting];
    localStorage.setItem('nexora_connect_meetings', JSON.stringify(updated));
    return updated;
  },
  getWebinars: (): ConnectWebinar[] => {
    const raw = localStorage.getItem('nexora_connect_webinars');
    return raw ? JSON.parse(raw) : initialWebinars;
  },
  toggleWebinarRegister: (id: string) => {
    const all = portalStorage.getWebinars();
    const updated = all.map(w => w.id === id ? { ...w, registered: !w.registered } : w);
    localStorage.setItem('nexora_connect_webinars', JSON.stringify(updated));
    return updated;
  },
  getTickets: (): ConnectTicket[] => {
    const raw = localStorage.getItem('nexora_connect_tickets');
    return raw ? JSON.parse(raw) : initialTickets;
  },
  saveTicket: (t: Omit<ConnectTicket, 'id' | 'status' | 'createdAt'>) => {
    const all = portalStorage.getTickets();
    const newTicket: ConnectTicket = {
      ...t,
      id: `NX-${Math.floor(1000 + Math.random() * 9000)}`,
      status: 'OPEN',
      createdAt: new Date().toISOString().split('T')[0]
    };
    const updated = [newTicket, ...all];
    localStorage.setItem('nexora_connect_tickets', JSON.stringify(updated));
    return updated;
  },

  // Attendance data
  getAttendanceStatus: () => {
    const raw = localStorage.getItem('nexora_attendance_state');
    if (raw) return JSON.parse(raw);
    return {
      clockedIn: false,
      clockInTime: null as string | null,
      todayHours: 0
    };
  },
  setAttendanceStatus: (status: { clockedIn: boolean; clockInTime: string | null; todayHours: number }) => {
    localStorage.setItem('nexora_attendance_state', JSON.stringify(status));
  },
  getAttendanceHistory: (): AttendanceRecord[] => {
    const raw = localStorage.getItem('nexora_attendance_history');
    return raw ? JSON.parse(raw) : initialAttendanceHistory;
  },
  recordAttendancePunch: (punch: Omit<AttendanceRecord, 'id'>) => {
    const history = portalStorage.getAttendanceHistory();
    const newRecord: AttendanceRecord = {
      ...punch,
      id: `att-${Date.now()}`
    };
    const updated = [newRecord, ...history];
    localStorage.setItem('nexora_attendance_history', JSON.stringify(updated));
    return updated;
  },

  // DPR data
  getDprs: (): DprEntry[] => {
    const raw = localStorage.getItem('nexora_dpr_entries');
    return raw ? JSON.parse(raw) : initialDprList;
  },
  saveDpr: (dpr: Omit<DprEntry, 'id' | 'submittedAt'>) => {
    const all = portalStorage.getDprs();
    const newEntry: DprEntry = {
      ...dpr,
      id: `dpr-${Date.now()}`,
      submittedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };
    const updated = [newEntry, ...all];
    localStorage.setItem('nexora_dpr_entries', JSON.stringify(updated));
    return updated;
  },

  // PRDAMS data
  getCertificates: (): PrdamsCertificate[] => {
    const raw = localStorage.getItem('nexora_prdams_certs');
    return raw ? JSON.parse(raw) : initialCertificates;
  },
  saveCertificate: (cert: Omit<PrdamsCertificate, 'id' | 'hash' | 'verified'>) => {
    const all = portalStorage.getCertificates();
    const hex = Math.random().toString(36).substring(2, 8).toUpperCase();
    const newCert: PrdamsCertificate = {
      ...cert,
      id: `PRD-${new Date().getFullYear()}-${String(all.length + 1).padStart(3, '0')}`,
      hash: `NX-${hex}-VERIFIED`,
      verified: true
    };
    const updated = [newCert, ...all];
    localStorage.setItem('nexora_prdams_certs', JSON.stringify(updated));
    return newCert;
  },

  // Internship data
  getAssignments: (): InternshipAssignment[] => {
    const raw = localStorage.getItem('nexora_internship_assignments');
    return raw ? JSON.parse(raw) : initialAssignments;
  },
  saveAssignment: (asn: Omit<InternshipAssignment, 'id' | 'submittedAt' | 'status'>) => {
    const all = portalStorage.getAssignments();
    const newAsn: InternshipAssignment = {
      ...asn,
      id: `asn-${Date.now()}`,
      submittedAt: new Date().toISOString().split('T')[0],
      status: 'SUBMITTED'
    };
    const updated = [newAsn, ...all];
    localStorage.setItem('nexora_internship_assignments', JSON.stringify(updated));
    return updated;
  },
  // Advanced Internship Lifecycle Methods (Developed by Trivin)
  getInternshipStudents: (): InternshipStudentProfile[] => {
    const raw = localStorage.getItem('nexora_internship_students');
    return raw ? JSON.parse(raw) : initialInternshipStudents;
  },
  saveInternshipStudent: (student: InternshipStudentProfile) => {
    const all = portalStorage.getInternshipStudents();
    const existingIdx = all.findIndex(s => s.id === student.id);
    let updated;
    if (existingIdx >= 0) {
      updated = [...all];
      updated[existingIdx] = student;
    } else {
      updated = [student, ...all];
    }
    localStorage.setItem('nexora_internship_students', JSON.stringify(updated));
    return updated;
  },
  assignStudentMentor: (studentId: string, mentorName: string, mentorId: string) => {
    const all = portalStorage.getInternshipStudents();
    const updated = all.map(s => s.id === studentId ? { ...s, mentorName, mentorId } : s);
    localStorage.setItem('nexora_internship_students', JSON.stringify(updated));
    return updated;
  },
  getInternshipMentors: (): InternshipMentorProfile[] => {
    const raw = localStorage.getItem('nexora_internship_mentors');
    return raw ? JSON.parse(raw) : initialInternshipMentors;
  },
  getInternshipTasks: (): InternshipTask[] => {
    const raw = localStorage.getItem('nexora_internship_tasks');
    return raw ? JSON.parse(raw) : initialInternshipTasks;
  },
  saveInternshipTask: (t: Omit<InternshipTask, 'id'>) => {
    const all = portalStorage.getInternshipTasks();
    const newTask: InternshipTask = {
      ...t,
      id: `task-${Date.now()}`
    };
    const updated = [newTask, ...all];
    localStorage.setItem('nexora_internship_tasks', JSON.stringify(updated));
    return updated;
  },
  submitInternshipTask: (id: string, submissionText: string, submissionUrl?: string) => {
    const all = portalStorage.getInternshipTasks();
    const updated = all.map(t => t.id === id ? {
      ...t,
      status: 'submitted' as const,
      submissionText,
      submissionUrl: submissionUrl || t.submissionUrl,
      submittedAt: new Date().toISOString()
    } : t);
    localStorage.setItem('nexora_internship_tasks', JSON.stringify(updated));
    return updated;
  },
  gradeInternshipTask: (id: string, score: number, feedback: string) => {
    const all = portalStorage.getInternshipTasks();
    const updated = all.map(t => t.id === id ? {
      ...t,
      status: 'completed' as const,
      score,
      feedback
    } : t);
    localStorage.setItem('nexora_internship_tasks', JSON.stringify(updated));
    return updated;
  },
  getInternshipReports: (): InternshipDailyReport[] => {
    const raw = localStorage.getItem('nexora_internship_reports');
    return raw ? JSON.parse(raw) : initialInternshipReports;
  },
  saveInternshipReport: (rep: Omit<InternshipDailyReport, 'id' | 'submittedAt'>) => {
    const all = portalStorage.getInternshipReports();
    const newRep: InternshipDailyReport = {
      ...rep,
      id: `rep-${Date.now()}`,
      submittedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };
    const updated = [newRep, ...all];
    localStorage.setItem('nexora_internship_reports', JSON.stringify(updated));
    return updated;
  },
  reviewInternshipReport: (id: string, status: 'APPROVED' | 'REJECTED', reviewFeedback: string) => {
    const all = portalStorage.getInternshipReports();
    const updated = all.map(r => r.id === id ? { ...r, status, reviewFeedback } : r);
    localStorage.setItem('nexora_internship_reports', JSON.stringify(updated));
    return updated;
  },
  getInternshipAttendance: (): InternshipAttendanceRecord[] => {
    const raw = localStorage.getItem('nexora_internship_attendance');
    return raw ? JSON.parse(raw) : initialInternshipAttendance;
  },
  recordInternshipAttendance: (rec: Omit<InternshipAttendanceRecord, 'id' | 'markedAt'>) => {
    const all = portalStorage.getInternshipAttendance();
    const newRec: InternshipAttendanceRecord = {
      ...rec,
      id: `iatt-${Date.now()}`,
      markedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };
    const updated = [newRec, ...all];
    localStorage.setItem('nexora_internship_attendance', JSON.stringify(updated));
    return updated;
  },
  getInternshipDocuments: (): InternshipDocument[] => {
    const raw = localStorage.getItem('nexora_internship_documents');
    return raw ? JSON.parse(raw) : initialInternshipDocuments;
  },
  saveInternshipDocument: (doc: Omit<InternshipDocument, 'id' | 'uploadedAt'>) => {
    const all = portalStorage.getInternshipDocuments();
    const newDoc: InternshipDocument = {
      ...doc,
      id: `doc-${Date.now()}`,
      uploadedAt: new Date().toISOString().split('T')[0]
    };
    const updated = [newDoc, ...all];
    localStorage.setItem('nexora_internship_documents', JSON.stringify(updated));
    return updated;
  },
  deleteInternshipDocument: (id: string) => {
    const all = portalStorage.getInternshipDocuments();
    const updated = all.filter(d => d.id !== id);
    localStorage.setItem('nexora_internship_documents', JSON.stringify(updated));
    return updated;
  },
  getInternshipAnnouncements: (): InternshipAnnouncement[] => {
    const raw = localStorage.getItem('nexora_internship_announcements');
    return raw ? JSON.parse(raw) : initialInternshipAnnouncements;
  },
  saveInternshipAnnouncement: (ann: Omit<InternshipAnnouncement, 'id' | 'date'>) => {
    const all = portalStorage.getInternshipAnnouncements();
    const newAnn: InternshipAnnouncement = {
      ...ann,
      id: `iann-${Date.now()}`,
      date: new Date().toISOString().split('T')[0]
    };
    const updated = [newAnn, ...all];
    localStorage.setItem('nexora_internship_announcements', JSON.stringify(updated));
    return updated;
  },

  gradeAssignment: (id: string, score: number, feedback: string) => {
    const all = portalStorage.getAssignments();
    const updated = all.map(a => a.id === id ? { ...a, score, feedback, status: 'APPROVED' as const } : a);
    localStorage.setItem('nexora_internship_assignments', JSON.stringify(updated));
    return updated;
  }
};
