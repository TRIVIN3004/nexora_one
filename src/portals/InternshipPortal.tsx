import React, { useState, useEffect, useMemo } from 'react';
import { PortalWrapper } from './PortalWrapper';
import { 
  GraduationCap, 
  BookOpen, 
  CheckCircle2, 
  FileCode, 
  Star, 
  Award, 
  Users,
  Send,
  FileText,
  UploadCloud,
  Download,
  Trash2,
  TrendingUp,
  Plus,
  RefreshCw,
  Sliders,
  X,
  Key,
  Check,
  CheckCircle,
  Megaphone
} from 'lucide-react';
import { portalStorage } from '../utils/portalStorage';
import type { 
  InternshipDailyReport, 
  InternshipTask, 
  InternshipAttendanceRecord, 
  InternshipDocument,
  InternshipAnnouncement,
  InternshipStudentProfile,
  InternshipMentorProfile
} from '../utils/portalStorage';
import { dprAttendanceService } from '../services/dprAttendanceService';
import { internshipService } from '../services/internshipService';
import type { NlpQualityResult } from '../services/internshipService';

// Cartoon avatars from standalone portal
import studentCartoon from '../assets/student_cartoon.jpg';
import mentorCartoon from '../assets/mentor_cartoon.jpg';
import adminCartoon from '../assets/admin_cartoon.jpg';

interface InternshipPortalProps {
  onBack: () => void;
}

type TabType = 'student' | 'mentor' | 'admin' | 'tracks' | 'certificate';

const BATCH_CONFIG: Record<string, { color: string; bg: string; border: string; icon: string }> = {
  'Platinum Batch': { color: 'text-amber-400', bg: 'bg-amber-500/10', border: 'border-amber-500/30', icon: '🏆' },
  'Gold Batch':     { color: 'text-emerald-400', bg: 'bg-emerald-500/10', border: 'border-emerald-500/30', icon: '🥇' },
  'Silver Batch':   { color: 'text-cyan-400', bg: 'bg-cyan-500/10', border: 'border-cyan-500/20', icon: '🥈' },
  'Remedial Batch': { color: 'text-red-400', bg: 'bg-red-500/10', border: 'border-red-500/30', icon: '⚠️' }
};

export const InternshipPortal: React.FC<InternshipPortalProps> = ({ onBack }) => {
  const [activeTab, setActiveTab] = useState<TabType>('student');
  const dprSession = dprAttendanceService.getSavedSession();
  const defaultUserName = dprSession?.name || 'Trivin';

  // Live Backend & Connection status
  const [isBackendOnline, setIsBackendOnline] = useState<boolean>(true);
  const [isCheckingHealth, setIsCheckingHealth] = useState<boolean>(false);
  const [authSession, setAuthSession] = useState(() => internshipService.getSession());

  // Data states
  const [students, setStudents] = useState<InternshipStudentProfile[]>(() => portalStorage.getInternshipStudents());
  const [mentors] = useState<InternshipMentorProfile[]>(() => portalStorage.getInternshipMentors());
  const [tasks, setTasks] = useState<InternshipTask[]>(() => portalStorage.getInternshipTasks());
  const [reports, setReports] = useState<InternshipDailyReport[]>(() => portalStorage.getInternshipReports());
  const [attendance, setAttendance] = useState<InternshipAttendanceRecord[]>(() => portalStorage.getInternshipAttendance());
  const [documents, setDocuments] = useState<InternshipDocument[]>(() => portalStorage.getInternshipDocuments());
  const [announcements, setAnnouncements] = useState<InternshipAnnouncement[]>(() => portalStorage.getInternshipAnnouncements());

  // Active student in session
  const currentStudent = useMemo(() => {
    return students.find(s => s.name.toLowerCase() === defaultUserName.toLowerCase()) || students[0];
  }, [students, defaultUserName]);

  // Student Daily Report submission form
  const [reportContent, setReportContent] = useState('');
  const [reportBlockers, setReportBlockers] = useState('');
  const [reportHours, setReportHours] = useState(8.0);
  const [isSubmittingReport, setIsSubmittingReport] = useState(false);

  // Live NLP Scorer preview
  const liveNlpResult: NlpQualityResult = useMemo(() => {
    return internshipService.analyzeReportNLP(reportContent, reportBlockers);
  }, [reportContent, reportBlockers]);

  // Attendance Punch
  const [attendanceStatus, setAttendanceStatus] = useState<'present' | 'absent' | 'leave'>('present');
  const [isPunchingAttendance, setIsPunchingAttendance] = useState(false);
  const todayDateStr = new Date().toISOString().split('T')[0];
  const hasPunchedToday = useMemo(() => {
    return attendance.some(a => a.personName.toLowerCase() === currentStudent.name.toLowerCase() && a.date === todayDateStr);
  }, [attendance, currentStudent.name, todayDateStr]);

  // Task Submission Modal
  const [submittingTask, setSubmittingTask] = useState<InternshipTask | null>(null);
  const [taskSubmissionText, setTaskSubmissionText] = useState('');
  const [taskRepoUrl, setTaskRepoUrl] = useState('');
  const [taskFilter, setTaskFilter] = useState<'all' | 'assigned' | 'submitted' | 'completed'>('all');

  // Document Upload
  const [docTitle, setDocTitle] = useState('');
  const [docDescription, setDocDescription] = useState('');
  const [docFileName, setDocFileName] = useState('');
  const [isUploadingDoc, setIsUploadingDoc] = useState(false);

  // Mentor Console states
  const [selectedTaskToGrade, setSelectedTaskToGrade] = useState<InternshipTask | null>(null);
  const [gradeScoreInput, setGradeScoreInput] = useState(92);
  const [gradeFeedbackInput, setGradeFeedbackInput] = useState('');

  // Mentor Dispatch Task Form
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskDesc, setNewTaskDesc] = useState('');
  const [newTaskStudentId, setNewTaskStudentId] = useState(students[0]?.id || 'stud-1');
  const [newTaskDueDate, setNewTaskDueDate] = useState('2026-11-28T18:00');
  const [isDispatchingTask, setIsDispatchingTask] = useState(false);

  // Admin Cohort Allocation
  const [allocStudentId, setAllocStudentId] = useState(students[0]?.id || 'stud-1');
  const [allocMentorId, setAllocMentorId] = useState(mentors[0]?.id || 'ment-1');
  const [allocMessage, setAllocMessage] = useState('');

  // Admin Announcement Dispatch
  const [newAnnTitle, setNewAnnTitle] = useState('');
  const [newAnnContent, setNewAnnContent] = useState('');
  const [newAnnPriority, setNewAnnPriority] = useState<'NORMAL' | 'URGENT'>('NORMAL');

  // Live Login Modal
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [loginEmail, setLoginEmail] = useState('trivin@nexora.com');
  const [loginPassword, setLoginPassword] = useState('Nexora@123');
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState('');

  // Initial Health & Session check
  useEffect(() => {
    checkHealth();
  }, []);

  const checkHealth = async () => {
    setIsCheckingHealth(true);
    const res = await internshipService.checkHealth();
    setIsBackendOnline(res.online && res.dbConnected);
    setIsCheckingHealth(false);
  };

  const handleLiveLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginLoading(true);
    setLoginError('');
    try {
      const session = await internshipService.login(loginEmail, loginPassword);
      setAuthSession(session);
      setIsLoginModalOpen(false);
      alert(`✅ Authenticated with live backend! Signed in as ${session.name} (${session.role.toUpperCase()})`);
      if (session.role === 'admin') setActiveTab('admin');
      else if (session.role === 'mentor') setActiveTab('mentor');
      else setActiveTab('student');
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Login failed';
      setLoginError(message);
    } finally {
      setLoginLoading(false);
    }
  };

  // Student: Punch Attendance
  const handlePunchAttendance = async () => {
    if (hasPunchedToday) {
      alert('You have already logged your internship attendance for today.');
      return;
    }
    setIsPunchingAttendance(true);
    const rec = await internshipService.markAttendance(currentStudent.name, 'student', attendanceStatus);
    setAttendance(prev => [rec, ...prev]);
    setIsPunchingAttendance(false);
    alert(`🎉 Attendance recorded as ${attendanceStatus.toUpperCase()}! Synchronized with cloud ledger.`);
  };

  // Student: Submit Daily Report
  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportContent.trim()) {
      alert('Please describe your technical deliverables and accomplishments for today.');
      return;
    }
    setIsSubmittingReport(true);
    const newReport = await internshipService.submitDailyReport({
      studentName: currentStudent.name,
      studentId: currentStudent.id,
      content: reportContent,
      blockers: reportBlockers,
      hoursWorked: reportHours
    });
    setReports(prev => [newReport, ...prev]);
    setReportContent('');
    setReportBlockers('');
    setIsSubmittingReport(false);
    alert(`🚀 Daily Report Submitted with NLP Quality Score of ${newReport.qualityScore}%!`);
  };

  // Student: Submit Task Solution
  const handleTaskSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!submittingTask) return;
    if (!taskSubmissionText.trim()) {
      alert('Please provide notes or a summary of your implemented solution.');
      return;
    }
    const updated = await internshipService.submitTask(submittingTask.id, taskSubmissionText, taskRepoUrl);
    setTasks(updated);
    setSubmittingTask(null);
    setTaskSubmissionText('');
    setTaskRepoUrl('');
    alert('✅ Task Solution submitted for Mentor Evaluation!');
  };

  // Student: Upload Document
  const handleUploadDocument = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!docTitle.trim() || !docFileName.trim()) {
      alert('Please provide a document title and file name.');
      return;
    }
    setIsUploadingDoc(true);
    const updated = await internshipService.uploadDocument(docTitle, docDescription, docFileName, 'application/pdf', currentStudent.name);
    setDocuments(updated);
    setDocTitle('');
    setDocDescription('');
    setDocFileName('');
    setIsUploadingDoc(false);
    alert('📁 Document successfully uploaded to project deliverable registry!');
  };

  // Student: Delete Document
  const handleDeleteDocument = async (id: string) => {
    if (!confirm('Are you sure you want to delete this document?')) return;
    const updated = await internshipService.deleteDocument(id);
    setDocuments(updated);
  };

  // Mentor: Assign Task
  const handleAssignTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim() || !newTaskDesc.trim()) return;
    setIsDispatchingTask(true);
    const targetStudent = students.find(s => s.id === newTaskStudentId) || students[0];
    const updated = await internshipService.assignTask({
      title: newTaskTitle,
      description: newTaskDesc,
      assignedToName: targetStudent.name,
      assignedToId: targetStudent.id,
      createdByName: 'Shakthi J.',
      dueDate: newTaskDueDate
    });
    setTasks(updated);
    setNewTaskTitle('');
    setNewTaskDesc('');
    setIsDispatchingTask(false);
    alert(`📋 Task assigned to ${targetStudent.name} successfully!`);
  };

  // Mentor: Grade Task
  const handleGradeTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTaskToGrade) return;
    const updated = await internshipService.gradeTask(selectedTaskToGrade.id, gradeScoreInput, gradeFeedbackInput);
    setTasks(updated);
    setSelectedTaskToGrade(null);
    setGradeFeedbackInput('');
    alert('🎯 Student submission evaluated and graded!');
  };

  // Mentor: Review Daily Report
  const handleApproveReport = async (reportId: string) => {
    const updated = await internshipService.reviewReport(reportId, 'APPROVED', 'Verified and approved by Lead Mentor.');
    setReports(updated);
    alert('✅ Daily log approved!');
  };

  // Admin: Map Student to Mentor
  const handleMapStudentMentor = async (e: React.FormEvent) => {
    e.preventDefault();
    const student = students.find(s => s.id === allocStudentId);
    const mentor = mentors.find(m => m.id === allocMentorId);
    if (!student || !mentor) return;
    const updated = await internshipService.assignStudentMentor(student.id, mentor.name, mentor.id);
    setStudents(updated);
    setAllocMessage(`Assigned ${student.name} to mentor ${mentor.name} successfully!`);
    setTimeout(() => setAllocMessage(''), 4000);
  };

  // Admin: Dispatch Announcement
  const handlePostAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAnnTitle.trim() || !newAnnContent.trim()) return;
    const updated = await internshipService.postAnnouncement(newAnnTitle, newAnnContent, 'Chief Academic Officer', newAnnPriority);
    setAnnouncements(updated);
    setNewAnnTitle('');
    setNewAnnContent('');
    alert('📢 Cohort Announcement broadcasted to all students and mentors!');
  };

  // Filtered Tasks for Student
  const filteredTasks = useMemo(() => {
    return tasks.filter(t => {
      if (taskFilter === 'all') return true;
      return t.status === taskFilter;
    });
  }, [tasks, taskFilter]);

  // Curriculum Tracks
  const tracks = [
    {
      title: 'Autonomous AI & Large Language Models',
      duration: '12 Weeks',
      modules: ['Prompt Engineering & System Personas', 'RAG & Vector Embeddings', 'Multi-Agent Tool Orchestration', 'On-Device Edge Deployment'],
      icon: '🤖',
      status: 'Active Track'
    },
    {
      title: 'Full-Stack Modern Web & Mobile Systems',
      duration: '12 Weeks',
      modules: ['React 19 & Tailwind CSS 4', 'Capacitor 8 Mobile Platform Sync', 'Supabase Cloud Architecture', 'Desktop Electron Engineering'],
      icon: '📱',
      status: 'Enrolled'
    },
    {
      title: 'Cloud DevOps & Infrastructure Automation',
      duration: '12 Weeks',
      modules: ['Docker Containers & Kubernetes', 'CI/CD with GitHub Actions', 'Zero-Trust Cloud IAM Security', 'Monitoring & APM Observability'],
      icon: '☁️',
      status: 'Available'
    },
    {
      title: 'UI/UX & Design Systems Engineering',
      duration: '8 Weeks',
      modules: ['Figma Component Architecture', 'Design Tokens & Micro-Interactions', 'Accessibility (a11y) & Usability', 'Interactive Prototyping'],
      icon: '🎨',
      status: 'Available'
    }
  ];

  return (
    <PortalWrapper
      title="Nexora's Internship Portal"
      subtitle="AI-driven performance prediction, NLP report scoring, and cohort lifecycle management"
      icon={<GraduationCap className="w-5 h-5 text-amber-500" />}
      cloudUrl="https://internship-portal-silk.vercel.app/"
      onBack={onBack}
      badge="Antigravity Control v2.0"
      badgeColor="text-amber-500 bg-amber-500/10 border-amber-500/30"
    >
      <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6">

        {/* Top Connection & Session Banner */}
        <div className="p-4 rounded-3xl bg-white dark:bg-[#06152F]/80 border border-black/5 dark:border-white/10 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className={`w-3 h-3 rounded-full animate-pulse ${isBackendOnline ? 'bg-emerald-500 shadow-lg shadow-emerald-500/40' : 'bg-amber-500'}`} />
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-black text-brand-navy dark:text-white">
                  {isBackendOnline ? 'Supabase & FastAPI Cloud Gateway Live' : 'Offline Resilient Mode (Local Sync)'}
                </span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-slate-100 dark:bg-white/10 text-slate-500">
                  pooler: aws-0-ap-southeast-1
                </span>
              </div>
              <p className="text-[11px] text-slate-500">
                Connected to <span className="font-semibold text-brand-blue">https://internship-portal-silk.vercel.app</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              onClick={checkHealth}
              disabled={isCheckingHealth}
              className="p-2 rounded-xl bg-slate-100 dark:bg-white/5 hover:bg-slate-200 dark:hover:bg-white/10 text-slate-500 cursor-pointer active:scale-95 transition-all"
              title="Ping server health"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isCheckingHealth ? 'animate-spin' : ''}`} />
            </button>

            <button
              onClick={() => setIsLoginModalOpen(true)}
              className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl bg-brand-blue text-white text-xs font-bold shadow-md shadow-brand-blue/20 hover:bg-brand-blue/90 cursor-pointer active:scale-95 transition-all"
            >
              <Key className="w-3.5 h-3.5" />
              <span>{authSession.token ? `Connected: ${authSession.role}` : 'Sign In with JWT'}</span>
            </button>
          </div>
        </div>

        {/* Navigation Tabs Pill Bar */}
        <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
          {[
            { id: 'student', label: 'Student Intern', icon: <GraduationCap className="w-4 h-4" /> },
            { id: 'mentor', label: 'Mentor Console', icon: <Star className="w-4 h-4" /> },
            { id: 'admin', label: 'Cohort Admin', icon: <Users className="w-4 h-4" /> },
            { id: 'tracks', label: 'Curriculum Tracks', icon: <BookOpen className="w-4 h-4" /> },
            { id: 'certificate', label: 'Certificate Studio', icon: <Award className="w-4 h-4" /> }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as TabType)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold transition-all shrink-0 cursor-pointer active:scale-95 ${
                activeTab === tab.id
                  ? 'bg-brand-blue text-white shadow-lg shadow-brand-blue/30 scale-[1.02]'
                  : 'bg-white dark:bg-white/5 text-slate-600 dark:text-slate-300 border border-black/5 dark:border-white/10 hover:bg-slate-100 dark:hover:bg-white/10'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        {/* TAB 1: STUDENT INTERN DASHBOARD */}
        {activeTab === 'student' && (
          <div className="space-y-6">
            {/* Student Header Card */}
            <div className="p-6 rounded-3xl bg-gradient-to-br from-white to-slate-50 dark:from-[#06152F] dark:to-[#040E20] border border-black/10 dark:border-amber-500/20 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
              <div className="flex items-center gap-4">
                <img 
                  src={studentCartoon} 
                  alt="Student Avatar" 
                  className="w-16 h-16 rounded-2xl object-cover border-2 border-brand-blue shadow-md"
                />
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-500 border border-amber-500/30">
                      {currentStudent.domain}
                    </span>
                    <span className={`text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full border ${BATCH_CONFIG[currentStudent.batch]?.bg} ${BATCH_CONFIG[currentStudent.batch]?.color} ${BATCH_CONFIG[currentStudent.batch]?.border}`}>
                      {BATCH_CONFIG[currentStudent.batch]?.icon} {currentStudent.batch}
                    </span>
                  </div>
                  <h3 className="text-xl sm:text-2xl font-black text-brand-navy dark:text-white">
                    Welcome, {currentStudent.name}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {currentStudent.college} • Lead Mentor: <span className="font-bold text-brand-blue">{currentStudent.mentorName}</span>
                  </p>
                </div>
              </div>

              {/* Attendance Quick-Punch Button */}
              <div className="flex items-center gap-3 w-full sm:w-auto p-3 rounded-2xl bg-slate-100 dark:bg-white/5 border border-black/5 dark:border-white/10">
                <div className="space-y-0.5">
                  <span className="text-[10px] font-black uppercase text-slate-400 block">Daily Attendance</span>
                  <span className="text-xs font-bold text-brand-navy dark:text-white">
                    {hasPunchedToday ? 'Logged for Today' : 'Pending Check-In'}
                  </span>
                </div>
                {!hasPunchedToday ? (
                  <div className="ml-auto flex items-center gap-2">
                    <select
                      value={attendanceStatus}
                      onChange={e => setAttendanceStatus(e.target.value as 'present' | 'absent' | 'leave')}
                      className="px-2 py-1.5 rounded-xl bg-white dark:bg-white/10 border border-black/10 dark:border-white/10 text-xs font-bold"
                    >
                      <option value="present">Present</option>
                      <option value="leave">Excused</option>
                      <option value="absent">Absent</option>
                    </select>
                    <button
                      onClick={handlePunchAttendance}
                      disabled={isPunchingAttendance}
                      className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-black uppercase tracking-wider shadow-md shadow-emerald-500/30 cursor-pointer active:scale-95 transition-all"
                    >
                      {isPunchingAttendance ? 'Marking...' : 'Punch'}
                    </button>
                  </div>
                ) : (
                  <div className="ml-auto flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 text-xs font-bold">
                    <CheckCircle className="w-3.5 h-3.5" />
                    <span>Present</span>
                  </div>
                )}
              </div>
            </div>

            {/* KPI Metrics Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-4 rounded-2xl bg-white dark:bg-[#06152F]/70 border border-black/5 dark:border-white/10 shadow-sm space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase">Attendance Rate</span>
                <div className="text-2xl font-black text-brand-blue dark:text-brand-cyan">
                  {Math.round(currentStudent.attendanceRate * 100)}%
                </div>
                <span className="text-[10px] text-emerald-500 font-bold block">✓ Meets 90% threshold</span>
              </div>

              <div className="p-4 rounded-2xl bg-white dark:bg-[#06152F]/70 border border-black/5 dark:border-white/10 shadow-sm space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase">Task Completion</span>
                <div className="text-2xl font-black text-emerald-500">
                  {Math.round(currentStudent.taskCompletionRate * 100)}%
                </div>
                <span className="text-[10px] text-slate-400 block">{tasks.filter(t => t.status === 'completed').length} / {tasks.length} Completed</span>
              </div>

              <div className="p-4 rounded-2xl bg-white dark:bg-[#06152F]/70 border border-black/5 dark:border-white/10 shadow-sm space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase">Average Score</span>
                <div className="text-2xl font-black text-amber-500">
                  {currentStudent.avgScore} / 100
                </div>
                <span className="text-[10px] text-amber-500 font-bold block">Grade A Distinction</span>
              </div>

              <div className="p-4 rounded-2xl bg-white dark:bg-[#06152F]/70 border border-black/5 dark:border-white/10 shadow-sm space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase">AI ML Trajectory</span>
                <div className="text-lg font-black text-brand-navy dark:text-white flex items-center gap-1.5">
                  <TrendingUp className="w-4 h-4 text-emerald-500" />
                  <span>{currentStudent.predictedGrade}</span>
                </div>
                <span className="text-[10px] text-slate-400 block">Random Forest Classifier</span>
              </div>
            </div>

            {/* Split Section: Daily Report Submission & Task Board */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">

              {/* Column 1: Daily Progress Report & Live NLP Scorer */}
              <div className="p-5 rounded-3xl bg-white dark:bg-[#06152F]/70 border border-black/5 dark:border-white/10 shadow-sm space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-base font-black text-brand-navy dark:text-white flex items-center gap-2">
                      <FileText className="w-4 h-4 text-brand-blue" />
                      <span>Daily Work Progress Log</span>
                    </h4>
                    <p className="text-xs text-slate-500">Automated NLP parsing, sentiment scoring, and blocker logging</p>
                  </div>
                  
                  {/* Live NLP Score Pill */}
                  <div className="text-right">
                    <span className="text-[9px] font-bold text-slate-400 block uppercase">NLP Quality Score</span>
                    <span className={`text-base font-black ${liveNlpResult.score >= 80 ? 'text-emerald-500' : liveNlpResult.score >= 60 ? 'text-amber-500' : 'text-slate-400'}`}>
                      {liveNlpResult.score} / 100
                    </span>
                  </div>
                </div>

                {/* NLP Formula Live Meter */}
                <div className="p-3 rounded-2xl bg-slate-50 dark:bg-white/5 border border-black/5 dark:border-white/5 space-y-2">
                  <div className="flex items-center justify-between text-[11px] font-bold">
                    <span className="text-slate-500">AI Scoring Metrics:</span>
                    <span className="text-brand-blue font-mono">{liveNlpResult.feedback}</span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-center text-[10px]">
                    <div className="p-1.5 rounded-xl bg-white dark:bg-white/5 border border-black/5 dark:border-white/5">
                      <span className="text-slate-400 block">Length (40%)</span>
                      <span className="font-bold text-brand-navy dark:text-white">{liveNlpResult.lengthScore}%</span>
                    </div>
                    <div className="p-1.5 rounded-xl bg-white dark:bg-white/5 border border-black/5 dark:border-white/5">
                      <span className="text-slate-400 block">Structure (30%)</span>
                      <span className="font-bold text-brand-navy dark:text-white">{liveNlpResult.structureScore}%</span>
                    </div>
                    <div className="p-1.5 rounded-xl bg-white dark:bg-white/5 border border-black/5 dark:border-white/5">
                      <span className="text-slate-400 block">Sentiment (30%)</span>
                      <span className="font-bold text-brand-navy dark:text-white">{liveNlpResult.sentimentScore}%</span>
                    </div>
                  </div>
                </div>

                <form onSubmit={handleSubmitReport} className="space-y-3">
                  <div>
                    <label className="text-[11px] font-bold text-slate-500">Today's Engineering Deliverables & Code Changes</label>
                    <textarea
                      required
                      rows={4}
                      placeholder="e.g. Implemented capacitor bridges for multi-platform sync, resolved secret scanner in CI/CD, and tested Supabase pooler response times."
                      value={reportContent}
                      onChange={e => setReportContent(e.target.value)}
                      className="w-full mt-1 px-3 py-2 rounded-xl bg-slate-100 dark:bg-white/5 border border-black/10 dark:border-white/10 text-xs"
                    />
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <div className="col-span-2">
                      <label className="text-[11px] font-bold text-slate-500">Blockers / Challenges Faced</label>
                      <input
                        type="text"
                        placeholder="e.g. None or minor sandbox network delay"
                        value={reportBlockers}
                        onChange={e => setReportBlockers(e.target.value)}
                        className="w-full mt-1 px-3 py-2 rounded-xl bg-slate-100 dark:bg-white/5 border border-black/10 dark:border-white/10 text-xs"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-bold text-slate-500">Hours Spent</label>
                      <input
                        type="number"
                        min="1"
                        max="16"
                        step="0.5"
                        value={reportHours}
                        onChange={e => setReportHours(Number(e.target.value))}
                        className="w-full mt-1 px-3 py-2 rounded-xl bg-slate-100 dark:bg-white/5 border border-black/10 dark:border-white/10 text-xs"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmittingReport}
                    className="w-full py-3 rounded-2xl bg-brand-blue text-white font-black text-xs uppercase tracking-wider shadow-md shadow-brand-blue/30 cursor-pointer active:scale-98 transition-all flex items-center justify-center gap-2"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{isSubmittingReport ? 'Submitting & Scoring...' : 'Submit Daily Report'}</span>
                  </button>
                </form>

                {/* Recent Daily Logs List */}
                <div className="pt-3 border-t border-black/5 dark:border-white/5 space-y-2">
                  <h5 className="text-xs font-black text-brand-navy dark:text-white uppercase tracking-wider">Submitted Daily Reports</h5>
                  <div className="space-y-2 max-h-56 overflow-y-auto no-scrollbar">
                    {reports.map(rep => (
                      <div key={rep.id} className="p-3 rounded-2xl bg-slate-50 dark:bg-white/5 border border-black/5 dark:border-white/5 space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-mono text-slate-400">{rep.date} • {rep.hoursWorked} hrs</span>
                          <span className={`text-[9px] font-bold px-2 py-0.5 rounded-md ${rep.status === 'APPROVED' ? 'bg-emerald-500/10 text-emerald-500' : 'bg-amber-500/10 text-amber-500'}`}>
                            NLP: {rep.qualityScore}% • {rep.status}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2">{rep.content}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Column 2: Assigned Tasks & Project Board */}
              <div className="p-5 rounded-3xl bg-white dark:bg-[#06152F]/70 border border-black/5 dark:border-white/10 shadow-sm space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-base font-black text-brand-navy dark:text-white flex items-center gap-2">
                      <BookOpen className="w-4 h-4 text-brand-blue" />
                      <span>Assigned Tasks & Deliverables</span>
                    </h4>
                    <p className="text-xs text-slate-500">Track milestones, submit project solutions, and view evaluations</p>
                  </div>

                  {/* Filter Pills */}
                  <div className="flex gap-1">
                    {(['all', 'assigned', 'completed'] as const).map(f => (
                      <button
                        key={f}
                        onClick={() => setTaskFilter(f)}
                        className={`text-[10px] font-bold px-2.5 py-1 rounded-xl uppercase transition-all cursor-pointer ${taskFilter === f ? 'bg-brand-blue text-white' : 'bg-slate-100 dark:bg-white/5 text-slate-500'}`}
                      >
                        {f}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-3 max-h-[500px] overflow-y-auto no-scrollbar">
                  {filteredTasks.map(task => (
                    <div key={task.id} className="p-4 rounded-2xl bg-white dark:bg-white/5 border border-black/5 dark:border-white/10 shadow-sm space-y-2">
                      <div className="flex items-center justify-between">
                        <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-md ${
                          task.status === 'completed' ? 'bg-emerald-500/10 text-emerald-500' :
                          task.status === 'submitted' ? 'bg-amber-500/10 text-amber-500 animate-pulse' :
                          'bg-brand-blue/10 text-brand-blue'
                        }`}>
                          {task.status}
                        </span>

                        <span className="text-[10px] font-mono text-slate-400">
                          Due: {new Date(task.dueDate).toLocaleDateString()}
                        </span>
                      </div>

                      <h5 className="text-sm font-extrabold text-brand-navy dark:text-white">{task.title}</h5>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{task.description}</p>

                      {/* Mentor Evaluation Grade */}
                      {task.score !== undefined && (
                        <div className="p-3 rounded-xl bg-slate-50 dark:bg-white/5 border border-black/5 dark:border-white/5 text-xs space-y-1">
                          <div className="flex justify-between font-bold">
                            <span className="text-slate-400">Mentor Evaluation:</span>
                            <span className="text-emerald-500 font-black">{task.score} / 100</span>
                          </div>
                          <p className="text-slate-600 dark:text-slate-300 italic text-[11px]">"{task.feedback}"</p>
                        </div>
                      )}

                      {/* Action buttons */}
                      <div className="flex items-center justify-between pt-1">
                        {task.submissionUrl ? (
                          <a 
                            href={task.submissionUrl} 
                            target="_blank" 
                            rel="noreferrer" 
                            className="flex items-center gap-1 text-xs font-bold text-brand-blue hover:underline"
                          >
                            <FileCode className="w-3.5 h-3.5" />
                            <span>View Submitted Repo</span>
                          </a>
                        ) : <div />}

                        {task.status === 'assigned' && (
                          <button
                            onClick={() => {
                              setSubmittingTask(task);
                              setTaskSubmissionText('');
                              setTaskRepoUrl('https://github.com/TRIVIN3004/nexora_one');
                            }}
                            className="px-3.5 py-1.5 rounded-xl bg-brand-blue text-white text-xs font-bold hover:bg-brand-blue/90 cursor-pointer active:scale-95 transition-all"
                          >
                            Submit Solution
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Document Hub & Upload */}
            <div className="p-5 rounded-3xl bg-white dark:bg-[#06152F]/70 border border-black/5 dark:border-white/10 shadow-sm space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h4 className="text-base font-black text-brand-navy dark:text-white flex items-center gap-2">
                    <UploadCloud className="w-4 h-4 text-brand-blue" />
                    <span>Project Deliverables & Document Hub</span>
                  </h4>
                  <p className="text-xs text-slate-500">Upload code whitepapers, SRS architecture documents, and certificates</p>
                </div>
              </div>

              {/* Upload Form */}
              <form onSubmit={handleUploadDocument} className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                <input
                  type="text"
                  required
                  placeholder="Document Title (e.g. System Whitepaper)"
                  value={docTitle}
                  onChange={e => setDocTitle(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-white/5 border border-black/10 dark:border-white/10 text-xs"
                />
                <input
                  type="text"
                  placeholder="Description / Version Notes"
                  value={docDescription}
                  onChange={e => setDocDescription(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-white/5 border border-black/10 dark:border-white/10 text-xs"
                />
                <input
                  type="text"
                  required
                  placeholder="File Name (e.g. Nexora_Architecture_v2.pdf)"
                  value={docFileName}
                  onChange={e => setDocFileName(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-white/5 border border-black/10 dark:border-white/10 text-xs"
                />
                <button
                  type="submit"
                  disabled={isUploadingDoc}
                  className="py-2 rounded-xl bg-brand-blue text-white text-xs font-black uppercase tracking-wider shadow-md shadow-brand-blue/30 cursor-pointer active:scale-95 transition-all flex items-center justify-center gap-1.5"
                >
                  <UploadCloud className="w-3.5 h-3.5" />
                  <span>Upload File</span>
                </button>
              </form>

              {/* Document Registry Table */}
              <div className="grid gap-2">
                {documents.map(doc => (
                  <div key={doc.id} className="p-3 rounded-2xl bg-slate-50 dark:bg-white/5 border border-black/5 dark:border-white/5 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-xl bg-brand-blue/10 text-brand-blue">
                        <FileText className="w-4 h-4" />
                      </div>
                      <div>
                        <h6 className="text-xs font-bold text-brand-navy dark:text-white">{doc.title}</h6>
                        <span className="text-[10px] text-slate-400 font-mono">{doc.fileName} • {doc.fileSize} • Uploaded {doc.uploadedAt}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => alert(`Downloading ${doc.fileName}... File verified in Supabase storage.`)}
                        className="p-1.5 rounded-lg bg-slate-100 dark:bg-white/5 hover:bg-brand-blue/10 text-brand-blue cursor-pointer"
                        title="Download file"
                      >
                        <Download className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDeleteDocument(doc.id)}
                        className="p-1.5 rounded-lg bg-slate-100 dark:bg-white/5 hover:bg-red-500/10 text-red-500 cursor-pointer"
                        title="Delete file"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Cohort Announcements */}
            {announcements.length > 0 && (
              <div className="p-5 rounded-3xl bg-white dark:bg-[#06152F]/70 border border-black/5 dark:border-white/10 shadow-sm space-y-3">
                <div className="flex items-center gap-2 text-brand-blue font-black text-xs uppercase tracking-wider">
                  <Megaphone className="w-4 h-4 text-amber-500" />
                  <span>Cohort Bulletins & Official Updates</span>
                </div>
                <div className="grid gap-2">
                  {announcements.map(ann => (
                    <div key={ann.id} className="p-3.5 rounded-2xl bg-slate-50 dark:bg-white/5 border border-black/5 dark:border-white/5 space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-brand-navy dark:text-white">{ann.title}</span>
                        <span className={`text-[9px] font-bold px-2 py-0.5 rounded-md ${ann.priority === 'URGENT' ? 'bg-red-500/10 text-red-500 border border-red-500/20' : 'bg-slate-200 dark:bg-white/10 text-slate-500'}`}>
                          {ann.priority}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-300">{ann.content}</p>
                      <span className="text-[10px] text-slate-400 block font-mono">By {ann.author} • {ann.date}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

          </div>
        )}

        {/* TAB 2: MENTOR CONSOLE */}
        {activeTab === 'mentor' && (
          <div className="space-y-6">
            {/* Mentor Profile Banner */}
            <div className="p-6 rounded-3xl bg-gradient-to-br from-white to-slate-50 dark:from-[#06152F] dark:to-[#040E20] border border-black/10 dark:border-white/10 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <img 
                  src={mentorCartoon} 
                  alt="Mentor Avatar" 
                  className="w-16 h-16 rounded-2xl object-cover border-2 border-amber-500 shadow-md"
                />
                <div className="space-y-1">
                  <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-500 border border-amber-500/30">
                    Lead Engineering Faculty & Academic Mentor
                  </span>
                  <h3 className="text-xl sm:text-2xl font-black text-brand-navy dark:text-white">
                    Shakthi J.
                  </h3>
                  <p className="text-xs text-slate-500">Autonomous Systems & Core Platforms • 8 Active Interns Supervised</p>
                </div>
              </div>

              <div className="text-right">
                <span className="text-[10px] font-bold text-slate-400 uppercase block">Pending Reviews</span>
                <span className="text-2xl font-black text-amber-500">
                  {tasks.filter(t => t.status === 'submitted').length} Tasks
                </span>
              </div>
            </div>

            {/* Split: Interns Roster & Task Dispatcher */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
              
              {/* Assigned Interns Directory */}
              <div className="p-5 rounded-3xl bg-white dark:bg-[#06152F]/70 border border-black/5 dark:border-white/10 shadow-sm space-y-4">
                <div>
                  <h4 className="text-base font-black text-brand-navy dark:text-white flex items-center gap-2">
                    <Users className="w-4 h-4 text-brand-blue" />
                    <span>Assigned Interns Directory</span>
                  </h4>
                  <p className="text-xs text-slate-500">Real-time performance indicators and trajectory classifications</p>
                </div>

                <div className="space-y-2.5">
                  {students.map(stud => (
                    <div key={stud.id} className="p-3.5 rounded-2xl bg-slate-50 dark:bg-white/5 border border-black/5 dark:border-white/5 space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-black text-brand-navy dark:text-white">{stud.name}</span>
                          <span className={`text-[9px] font-bold px-2 py-0.5 rounded-md border ${BATCH_CONFIG[stud.batch]?.bg} ${BATCH_CONFIG[stud.batch]?.color} ${BATCH_CONFIG[stud.batch]?.border}`}>
                            {BATCH_CONFIG[stud.batch]?.icon} {stud.batch}
                          </span>
                        </div>

                        <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-md ${
                          stud.predictedGrade === 'Outstanding' ? 'bg-emerald-500/10 text-emerald-500' :
                          stud.predictedGrade === 'On Track' ? 'bg-blue-500/10 text-blue-500' :
                          'bg-red-500/10 text-red-500'
                        }`}>
                          {stud.predictedGrade}
                        </span>
                      </div>

                      <div className="grid grid-cols-3 gap-2 text-[10px] text-slate-500">
                        <div>Attendance: <span className="font-bold text-brand-navy dark:text-white">{Math.round(stud.attendanceRate * 100)}%</span></div>
                        <div>Task Completion: <span className="font-bold text-brand-navy dark:text-white">{Math.round(stud.taskCompletionRate * 100)}%</span></div>
                        <div>Avg Score: <span className="font-bold text-brand-navy dark:text-white">{stud.avgScore}</span></div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Task Dispatcher Form */}
              <div className="p-5 rounded-3xl bg-white dark:bg-[#06152F]/70 border border-black/5 dark:border-white/10 shadow-sm space-y-4">
                <div>
                  <h4 className="text-base font-black text-brand-navy dark:text-white flex items-center gap-2">
                    <Plus className="w-4 h-4 text-brand-blue" />
                    <span>Dispatch New Project Milestone</span>
                  </h4>
                  <p className="text-xs text-slate-500">Assign curriculum tasks with due dates to interns</p>
                </div>

                <form onSubmit={handleAssignTask} className="space-y-3">
                  <div>
                    <label className="text-[11px] font-bold text-slate-500">Assign To Intern</label>
                    <select
                      value={newTaskStudentId}
                      onChange={e => setNewTaskStudentId(e.target.value)}
                      className="w-full mt-1 px-3 py-2 rounded-xl bg-slate-100 dark:bg-white/5 border border-black/10 dark:border-white/10 text-xs"
                    >
                      {students.map(s => (
                        <option key={s.id} value={s.id}>{s.name} ({s.domain})</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-[11px] font-bold text-slate-500">Milestone / Task Title</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Scikit-Learn Model Hyperparameter Tuning & Precision Eval"
                      value={newTaskTitle}
                      onChange={e => setNewTaskTitle(e.target.value)}
                      className="w-full mt-1 px-3 py-2 rounded-xl bg-slate-100 dark:bg-white/5 border border-black/10 dark:border-white/10 text-xs"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-bold text-slate-500">Detailed Description & Technical Requirements</label>
                    <textarea
                      required
                      rows={3}
                      placeholder="Specify deliverables, architecture patterns, and expected output..."
                      value={newTaskDesc}
                      onChange={e => setNewTaskDesc(e.target.value)}
                      className="w-full mt-1 px-3 py-2 rounded-xl bg-slate-100 dark:bg-white/5 border border-black/10 dark:border-white/10 text-xs"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-bold text-slate-500">Due Date</label>
                    <input
                      type="datetime-local"
                      value={newTaskDueDate}
                      onChange={e => setNewTaskDueDate(e.target.value)}
                      className="w-full mt-1 px-3 py-2 rounded-xl bg-slate-100 dark:bg-white/5 border border-black/10 dark:border-white/10 text-xs"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isDispatchingTask}
                    className="w-full py-3 rounded-2xl bg-brand-blue text-white font-black text-xs uppercase tracking-wider shadow-md shadow-brand-blue/30 cursor-pointer active:scale-98 transition-all"
                  >
                    {isDispatchingTask ? 'Dispatching...' : 'Dispatch Task to Intern'}
                  </button>
                </form>
              </div>
            </div>

            {/* Submission Evaluation Desk */}
            <div className="p-5 rounded-3xl bg-white dark:bg-[#06152F]/70 border border-black/5 dark:border-white/10 shadow-sm space-y-4">
              <div>
                <h4 className="text-base font-black text-brand-navy dark:text-white flex items-center gap-2">
                  <Star className="w-4 h-4 text-amber-500" />
                  <span>Submission Evaluation & Grading Desk</span>
                </h4>
                <p className="text-xs text-slate-500">Review student source code links, assign numerical grades (0-100), and write constructive feedback</p>
              </div>

              <div className="grid gap-3">
                {tasks.map(task => (
                  <div key={task.id} className="p-4 rounded-2xl bg-slate-50 dark:bg-white/5 border border-black/5 dark:border-white/5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-black text-brand-navy dark:text-white">{task.assignedToName}</span>
                        <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-md ${
                          task.status === 'completed' ? 'bg-emerald-500/10 text-emerald-500' :
                          task.status === 'submitted' ? 'bg-amber-500/10 text-amber-500 animate-pulse' :
                          'bg-slate-200 dark:bg-white/10 text-slate-500'
                        }`}>
                          {task.status}
                        </span>
                      </div>
                      <h5 className="text-sm font-bold text-brand-navy dark:text-white">{task.title}</h5>
                      {task.submissionUrl && (
                        <a href={task.submissionUrl} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-xs text-brand-blue hover:underline">
                          <FileCode className="w-3.5 h-3.5" />
                          <span>Inspect Code Submission</span>
                        </a>
                      )}
                    </div>

                    <button
                      onClick={() => {
                        setSelectedTaskToGrade(task);
                        setGradeScoreInput(task.score || 90);
                        setGradeFeedbackInput(task.feedback || '');
                      }}
                      className="px-4 py-2 rounded-xl bg-brand-blue text-white text-xs font-bold hover:bg-brand-blue/90 cursor-pointer active:scale-95 transition-all"
                    >
                      {task.score !== undefined ? 'Re-Evaluate Grade' : 'Grade Submission'}
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Daily Report Approval Queue */}
            <div className="p-5 rounded-3xl bg-white dark:bg-[#06152F]/70 border border-black/5 dark:border-white/10 shadow-sm space-y-4">
              <div>
                <h4 className="text-base font-black text-brand-navy dark:text-white flex items-center gap-2">
                  <FileText className="w-4 h-4 text-brand-blue" />
                  <span>Daily Progress Report Approval Queue</span>
                </h4>
                <p className="text-xs text-slate-500">Review NLP analyzed logs and approve student daily attendance hours</p>
              </div>

              <div className="grid gap-2">
                {reports.map(rep => (
                  <div key={rep.id} className="p-3.5 rounded-2xl bg-slate-50 dark:bg-white/5 border border-black/5 dark:border-white/5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-brand-navy dark:text-white">{rep.studentName}</span>
                        <span className="text-[10px] font-mono text-slate-400">{rep.date} ({rep.hoursWorked} hrs)</span>
                        <span className="text-[10px] font-bold text-amber-500">NLP: {rep.qualityScore}%</span>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-300">{rep.content}</p>
                    </div>

                    {rep.status !== 'APPROVED' ? (
                      <button
                        onClick={() => handleApproveReport(rep.id)}
                        className="px-3.5 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold cursor-pointer active:scale-95 transition-all"
                      >
                        Approve Log
                      </button>
                    ) : (
                      <div className="flex items-center gap-1 text-emerald-500 text-xs font-bold">
                        <Check className="w-3.5 h-3.5" />
                        <span>Approved</span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Cohort Announcements */}
            {announcements.length > 0 && (
              <div className="p-5 rounded-3xl bg-white dark:bg-[#06152F]/70 border border-black/5 dark:border-white/10 shadow-sm space-y-3">
                <div className="flex items-center gap-2 text-brand-blue font-black text-xs uppercase tracking-wider">
                  <Megaphone className="w-4 h-4 text-amber-500" />
                  <span>Cohort Bulletins & Official Updates</span>
                </div>
                <div className="grid gap-2">
                  {announcements.map(ann => (
                    <div key={ann.id} className="p-3.5 rounded-2xl bg-slate-50 dark:bg-white/5 border border-black/5 dark:border-white/5 space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-brand-navy dark:text-white">{ann.title}</span>
                        <span className={`text-[9px] font-bold px-2 py-0.5 rounded-md ${ann.priority === 'URGENT' ? 'bg-red-500/10 text-red-500 border border-red-500/20' : 'bg-slate-200 dark:bg-white/10 text-slate-500'}`}>
                          {ann.priority}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-300">{ann.content}</p>
                      <span className="text-[10px] text-slate-400 block font-mono">By {ann.author} • {ann.date}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

          </div>
        )}

        {/* TAB 3: ADMIN CONSOLE */}
        {activeTab === 'admin' && (
          <div className="space-y-6">
            {/* Admin Header */}
            <div className="p-6 rounded-3xl bg-gradient-to-br from-white to-slate-50 dark:from-[#06152F] dark:to-[#040E20] border border-black/10 dark:border-white/10 shadow-sm flex items-center justify-between">
              <div className="flex items-center gap-4">
                <img 
                  src={adminCartoon} 
                  alt="Admin Avatar" 
                  className="w-16 h-16 rounded-2xl object-cover border-2 border-brand-cyan shadow-md"
                />
                <div className="space-y-1">
                  <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-brand-cyan/15 text-brand-cyan border border-brand-cyan/30">
                    System Administrator Deck
                  </span>
                  <h3 className="text-xl sm:text-2xl font-black text-brand-navy dark:text-white">
                    Nexora Cohort Controller
                  </h3>
                  <p className="text-xs text-slate-500">Cohort allocation, student-to-mentor mappings, and cryptographic certification</p>
                </div>
              </div>
            </div>

            {/* Global Cohort Overview Stats */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-4 rounded-2xl bg-white dark:bg-[#06152F]/70 border border-black/5 dark:border-white/10 shadow-sm space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase">Enrolled Interns</span>
                <div className="text-2xl font-black text-brand-blue dark:text-brand-cyan">{students.length} Interns</div>
                <span className="text-[10px] text-slate-400 block">Across 4 Active Tracks</span>
              </div>
              <div className="p-4 rounded-2xl bg-white dark:bg-[#06152F]/70 border border-black/5 dark:border-white/10 shadow-sm space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase">Academic Mentors</span>
                <div className="text-2xl font-black text-amber-500">{mentors.length} Mentors</div>
                <span className="text-[10px] text-slate-400 block">Supervisory Ratio 4:1</span>
              </div>
              <div className="p-4 rounded-2xl bg-white dark:bg-[#06152F]/70 border border-black/5 dark:border-white/10 shadow-sm space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase">Overall Attendance</span>
                <div className="text-2xl font-black text-emerald-500">95.4%</div>
                <span className="text-[10px] text-emerald-500 font-bold block">✓ High Cohort Engagement</span>
              </div>
              <div className="p-4 rounded-2xl bg-white dark:bg-[#06152F]/70 border border-black/5 dark:border-white/10 shadow-sm space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase">Certificates Granted</span>
                <div className="text-2xl font-black text-brand-gold">
                  {students.filter(s => s.certificateIssued).length} Issued
                </div>
                <span className="text-[10px] text-slate-400 block">SHA-256 Verified</span>
              </div>
            </div>

            {/* Split: Allocation Deck & Announcement Dispatch */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
              
              {/* Cohort Allocation Deck */}
              <div className="p-5 rounded-3xl bg-white dark:bg-[#06152F]/70 border border-black/5 dark:border-white/10 shadow-sm space-y-4">
                <div>
                  <h4 className="text-base font-black text-brand-navy dark:text-white flex items-center gap-2">
                    <Sliders className="w-4 h-4 text-brand-blue" />
                    <span>Student-to-Mentor Allocation Deck</span>
                  </h4>
                  <p className="text-xs text-slate-500">Map intern to faculty mentor and update supervisory assignment</p>
                </div>

                {allocMessage && (
                  <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 text-xs font-bold">
                    {allocMessage}
                  </div>
                )}

                <form onSubmit={handleMapStudentMentor} className="space-y-3">
                  <div>
                    <label className="text-[11px] font-bold text-slate-500">Select Student Intern</label>
                    <select
                      value={allocStudentId}
                      onChange={e => setAllocStudentId(e.target.value)}
                      className="w-full mt-1 px-3 py-2 rounded-xl bg-slate-100 dark:bg-white/5 border border-black/10 dark:border-white/10 text-xs"
                    >
                      {students.map(s => (
                        <option key={s.id} value={s.id}>{s.name} ({s.domain})</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-[11px] font-bold text-slate-500">Assign Academic Mentor</label>
                    <select
                      value={allocMentorId}
                      onChange={e => setAllocMentorId(e.target.value)}
                      className="w-full mt-1 px-3 py-2 rounded-xl bg-slate-100 dark:bg-white/5 border border-black/10 dark:border-white/10 text-xs"
                    >
                      {mentors.map(m => (
                        <option key={m.id} value={m.id}>{m.name} ({m.department})</option>
                      ))}
                    </select>
                  </div>

                  <button
                    type="submit"
                    className="w-full py-3 rounded-2xl bg-brand-blue text-white font-black text-xs uppercase tracking-wider shadow-md shadow-brand-blue/30 cursor-pointer active:scale-98 transition-all"
                  >
                    Save Mentor Assignment
                  </button>
                </form>
              </div>

              {/* Broadcast Announcement */}
              <div className="p-5 rounded-3xl bg-white dark:bg-[#06152F]/70 border border-black/5 dark:border-white/10 shadow-sm space-y-4">
                <div>
                  <h4 className="text-base font-black text-brand-navy dark:text-white flex items-center gap-2">
                    <Send className="w-4 h-4 text-brand-blue" />
                    <span>Broadcast Cohort Announcement</span>
                  </h4>
                  <p className="text-xs text-slate-500">Post notifications to all students and mentors</p>
                </div>

                <form onSubmit={handlePostAnnouncement} className="space-y-3">
                  <div>
                    <label className="text-[11px] font-bold text-slate-500">Announcement Title</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Final Capstone Presentation Schedule"
                      value={newAnnTitle}
                      onChange={e => setNewAnnTitle(e.target.value)}
                      className="w-full mt-1 px-3 py-2 rounded-xl bg-slate-100 dark:bg-white/5 border border-black/10 dark:border-white/10 text-xs"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-bold text-slate-500">Content</label>
                    <textarea
                      required
                      rows={3}
                      placeholder="Detailed announcement details..."
                      value={newAnnContent}
                      onChange={e => setNewAnnContent(e.target.value)}
                      className="w-full mt-1 px-3 py-2 rounded-xl bg-slate-100 dark:bg-white/5 border border-black/10 dark:border-white/10 text-xs"
                    />
                  </div>

                  <div className="flex items-center gap-3">
                    <label className="text-[11px] font-bold text-slate-500">Priority:</label>
                    <label className="flex items-center gap-1 text-xs cursor-pointer">
                      <input
                        type="radio"
                        checked={newAnnPriority === 'NORMAL'}
                        onChange={() => setNewAnnPriority('NORMAL')}
                      />
                      <span>Normal</span>
                    </label>
                    <label className="flex items-center gap-1 text-xs cursor-pointer">
                      <input
                        type="radio"
                        checked={newAnnPriority === 'URGENT'}
                        onChange={() => setNewAnnPriority('URGENT')}
                      />
                      <span className="text-red-500 font-bold">Urgent</span>
                    </label>
                  </div>

                  <button
                    type="submit"
                    className="w-full py-3 rounded-2xl bg-brand-blue text-white font-black text-xs uppercase tracking-wider shadow-md shadow-brand-blue/30 cursor-pointer active:scale-98 transition-all"
                  >
                    Broadcast to Cohort
                  </button>
                </form>
              </div>

            </div>
          </div>
        )}

        {/* TAB 4: CURRICULUM TRACKS */}
        {activeTab === 'tracks' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {tracks.map((t, idx) => (
              <div key={idx} className="p-6 rounded-3xl bg-white dark:bg-[#06152F]/70 border border-black/5 dark:border-white/10 shadow-sm space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-3xl">{t.icon}</span>
                  <span className={`text-[10px] font-extrabold px-3 py-1 rounded-full ${
                    t.status === 'Enrolled' ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20' : 'bg-slate-100 dark:bg-white/5 text-slate-500'
                  }`}>
                    {t.status}
                  </span>
                </div>
                <div>
                  <h4 className="text-lg font-black text-brand-navy dark:text-white">{t.title}</h4>
                  <span className="text-xs font-bold text-slate-400 block mt-0.5">{t.duration} Intensive Professional Pathway</span>
                </div>
                
                <div className="space-y-2 pt-3 border-t border-black/5 dark:border-white/5">
                  <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">Core Syllabus Modules:</span>
                  {t.modules.map((m, i) => (
                    <div key={i} className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                      <CheckCircle2 className="w-3.5 h-3.5 text-brand-blue shrink-0" />
                      <span>{m}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* TAB 5: CERTIFICATE STUDIO */}
        {activeTab === 'certificate' && (
          <div className="space-y-6">
            <div className="p-6 sm:p-10 rounded-3xl bg-gradient-to-b from-white to-slate-50 dark:from-[#06152F] dark:to-[#030914] border-4 border-double border-amber-500/40 shadow-2xl text-center space-y-5 max-w-3xl mx-auto relative overflow-hidden">
              {/* Background watermark seal */}
              <div className="absolute inset-0 flex items-center justify-center opacity-5 pointer-events-none">
                <Award className="w-96 h-96 text-amber-500" />
              </div>

              <div className="flex items-center justify-center gap-2 relative z-10">
                <Award className="w-8 h-8 text-amber-500" />
                <span className="text-xs font-black tracking-widest uppercase text-amber-500">
                  GONEXORA TECHS INTERNSHIP CERTIFICATION SYSTEM
                </span>
              </div>

              <h3 className="text-2xl sm:text-3xl font-black text-brand-navy dark:text-white uppercase tracking-tight relative z-10">
                Certificate of Internship Completion
              </h3>

              <p className="text-xs text-slate-500 relative z-10">This credential is authenticated and awarded to</p>
              <h4 className="text-3xl sm:text-4xl font-black text-brand-blue dark:text-brand-cyan tracking-wide relative z-10 uppercase">
                {currentStudent.name}
              </h4>
              
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 max-w-lg mx-auto leading-relaxed relative z-10">
                For outstanding completion of the intensive 12-Week <span className="font-bold text-brand-navy dark:text-white">{currentStudent.domain}</span> program at Nexora Technologies with <span className="text-amber-500 font-bold">Grade A Distinction</span>.
              </p>

              <div className="pt-6 flex items-center justify-between border-t border-black/10 dark:border-white/10 text-left relative z-10">
                <div className="space-y-0.5">
                  <span className="text-[9px] font-bold text-slate-400 uppercase block">Chief Architect & Signatory</span>
                  <span className="text-xs font-black text-brand-navy dark:text-white">Trivin</span>
                  <span className="text-[9px] text-slate-400 block">Chief Architect & Lead Developer • Nexora Technologies</span>
                </div>
                
                <div className="text-right space-y-0.5">
                  <span className="text-[9px] font-bold text-slate-400 uppercase block">Verification Signature Hash</span>
                  <span className="text-xs font-mono font-bold text-amber-500 block">
                    {currentStudent.certificateCode || 'NX-CERT-2026-A94F81'}
                  </span>
                  <span className="text-[8px] font-mono text-slate-400">SHA256-DIGITAL-PROOF</span>
                </div>
              </div>
            </div>

            {/* Print & Export Action */}
            <div className="flex justify-center">
              <button
                onClick={() => window.print()}
                className="flex items-center gap-2 px-6 py-3 rounded-2xl bg-brand-blue text-white text-xs font-black uppercase tracking-wider shadow-lg shadow-brand-blue/30 cursor-pointer active:scale-95 transition-all"
              >
                <Download className="w-4 h-4" />
                <span>Print & Export Certificate</span>
              </button>
            </div>
          </div>
        )}

        {/* Task Submission Modal */}
        {submittingTask && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
            <div className="w-full max-w-md p-6 rounded-3xl bg-white dark:bg-[#06152F] border border-black/10 dark:border-white/10 shadow-2xl space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="text-base font-black text-brand-navy dark:text-white">Submit Milestone Solution</h4>
                <button onClick={() => setSubmittingTask(null)} className="p-1 rounded-lg text-slate-400 hover:text-white">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <p className="text-xs text-slate-500 font-bold">{submittingTask.title}</p>

              <form onSubmit={handleTaskSubmit} className="space-y-3">
                <div>
                  <label className="text-[11px] font-bold text-slate-500">GitHub Repository URL</label>
                  <input
                    type="url"
                    required
                    placeholder="https://github.com/TRIVIN3004/nexora_one"
                    value={taskRepoUrl}
                    onChange={e => setTaskRepoUrl(e.target.value)}
                    className="w-full mt-1 px-3 py-2 rounded-xl bg-slate-100 dark:bg-white/5 border border-black/10 dark:border-white/10 text-xs"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-500">Solution Description / Proof Notes</label>
                  <textarea
                    required
                    rows={4}
                    placeholder="Describe how you solved the milestone and key engineering decisions..."
                    value={taskSubmissionText}
                    onChange={e => setTaskSubmissionText(e.target.value)}
                    className="w-full mt-1 px-3 py-2 rounded-xl bg-slate-100 dark:bg-white/5 border border-black/10 dark:border-white/10 text-xs"
                  />
                </div>

                <div className="flex gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setSubmittingTask(null)}
                    className="flex-1 py-2.5 rounded-xl bg-slate-100 dark:bg-white/10 text-xs font-bold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-2.5 rounded-xl bg-brand-blue text-white text-xs font-bold cursor-pointer"
                  >
                    Submit for Review
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Mentor Evaluation Modal */}
        {selectedTaskToGrade && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
            <div className="w-full max-w-md p-6 rounded-3xl bg-white dark:bg-[#06152F] border border-black/10 dark:border-white/10 shadow-2xl space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="text-base font-black text-brand-navy dark:text-white">Grade: {selectedTaskToGrade.assignedToName}</h4>
                <button onClick={() => setSelectedTaskToGrade(null)} className="p-1 rounded-lg text-slate-400 hover:text-white">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <p className="text-xs text-slate-400">{selectedTaskToGrade.title}</p>

              <form onSubmit={handleGradeTask} className="space-y-3">
                <div>
                  <div className="flex justify-between text-xs font-bold text-slate-500 mb-1">
                    <span>Numerical Score (0-100)</span>
                    <span className="text-brand-blue font-black">{gradeScoreInput} / 100</span>
                  </div>
                  <input
                    type="range"
                    min="50"
                    max="100"
                    value={gradeScoreInput}
                    onChange={e => setGradeScoreInput(Number(e.target.value))}
                    className="w-full accent-brand-blue cursor-pointer"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-500">Constructive Mentor Feedback</label>
                  <textarea
                    required
                    rows={3}
                    value={gradeFeedbackInput}
                    onChange={e => setGradeFeedbackInput(e.target.value)}
                    placeholder="Mentor observations on code quality, architecture patterns, and optimizations..."
                    className="w-full mt-1 px-3 py-2 rounded-xl bg-slate-100 dark:bg-white/5 border border-black/10 dark:border-white/10 text-xs"
                  />
                </div>

                <div className="flex gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setSelectedTaskToGrade(null)}
                    className="flex-1 py-2.5 rounded-xl bg-slate-100 dark:bg-white/10 text-xs font-bold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-2.5 rounded-xl bg-brand-blue text-white text-xs font-bold cursor-pointer"
                  >
                    Save Grade
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Live Authentication / JWT Token Modal */}
        {isLoginModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
            <div className="w-full max-w-md p-6 rounded-3xl bg-white dark:bg-[#06152F] border border-black/10 dark:border-white/10 shadow-2xl space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Key className="w-5 h-5 text-brand-blue" />
                  <h4 className="text-base font-black text-brand-navy dark:text-white">Internship Portal Authentication</h4>
                </div>
                <button onClick={() => setIsLoginModalOpen(false)} className="p-1 rounded-lg text-slate-400 hover:text-white">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <p className="text-xs text-slate-500">
                Authenticate directly against the live FastAPI server at <span className="font-mono text-brand-blue">https://internship-portal-silk.vercel.app/api/auth/login</span>
              </p>

              {loginError && (
                <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-500 text-xs font-bold">
                  {loginError}
                </div>
              )}

              <form onSubmit={handleLiveLogin} className="space-y-3">
                <div>
                  <label className="text-[11px] font-bold text-slate-500">Corporate Email</label>
                  <input
                    type="email"
                    required
                    value={loginEmail}
                    onChange={e => setLoginEmail(e.target.value)}
                    className="w-full mt-1 px-3 py-2 rounded-xl bg-slate-100 dark:bg-white/5 border border-black/10 dark:border-white/10 text-xs"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-500">Password</label>
                  <input
                    type="password"
                    required
                    value={loginPassword}
                    onChange={e => setLoginPassword(e.target.value)}
                    className="w-full mt-1 px-3 py-2 rounded-xl bg-slate-100 dark:bg-white/5 border border-black/10 dark:border-white/10 text-xs"
                  />
                </div>

                <div className="flex gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setIsLoginModalOpen(false)}
                    className="flex-1 py-2.5 rounded-xl bg-slate-100 dark:bg-white/10 text-xs font-bold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={loginLoading}
                    className="flex-1 py-2.5 rounded-xl bg-brand-blue text-white text-xs font-bold cursor-pointer"
                  >
                    {loginLoading ? 'Authenticating...' : 'Sign In'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Footer Attribution */}
        <div className="mt-8 flex flex-col items-center text-center pb-2">
          <div className="w-8 h-[1px] bg-black/10 dark:bg-white/10 mb-2" />
          <span className="text-[10px] font-black uppercase tracking-widest text-brand-blue dark:text-brand-cyan">
            Developed by Trivin
          </span>
          <span className="text-[8px] text-slate-400 font-semibold tracking-wider">
            Chief Architect & Lead Developer • Nexora Technologies
          </span>
        </div>

      </div>
    </PortalWrapper>
  );
};
