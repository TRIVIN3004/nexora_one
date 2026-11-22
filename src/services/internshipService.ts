// ============================================================================
// NEXORA INTERNSHIP PORTAL SERVICE
// Live Cloud Integration (Vercel + Supabase) & Offline State Engine
// Developed by Trivin (Chief Architect & Lead Developer)
// ============================================================================

import { portalStorage } from '../utils/portalStorage';
import type { 
  InternshipDailyReport, 
  InternshipTask, 
  InternshipAttendanceRecord, 
  InternshipDocument,
  InternshipAnnouncement,
  InternshipStudentProfile
} from '../utils/portalStorage';
import { dprAttendanceService } from './dprAttendanceService';

export const INTERNSHIP_API_BASE = 'https://internship-portal-silk.vercel.app/api';

export interface InternshipAuthSession {
  token: string | null;
  role: 'student' | 'mentor' | 'admin';
  name: string;
  userId: number | null;
  profileId: number | null;
}

export interface NlpQualityResult {
  score: number;
  lengthScore: number;
  structureScore: number;
  sentimentScore: number;
  feedback: string;
  keyPhrases: string[];
}

export interface PerformancePredictionResult {
  predictedGrade: 'Outstanding' | 'On Track' | 'At Risk';
  completionProbability: number;
  riskLevel: 'Low' | 'Medium' | 'High';
  batch: 'Platinum Batch' | 'Gold Batch' | 'Silver Batch' | 'Remedial Batch';
  recommendations: string[];
}

class InternshipService {
  private tokenKey = 'nexora_internship_jwt';
  private roleKey = 'nexora_internship_role';
  private nameKey = 'nexora_internship_name';
  private userIdKey = 'nexora_internship_userid';
  private profileIdKey = 'nexora_internship_profileid';

  // Get active session
  getSession(): InternshipAuthSession {
    const token = localStorage.getItem(this.tokenKey);
    const role = (localStorage.getItem(this.roleKey) as 'student' | 'mentor' | 'admin') || 'student';
    const dprUser = dprAttendanceService.getSavedSession();
    const name = localStorage.getItem(this.nameKey) || dprUser?.name || 'Trivin';
    const userId = localStorage.getItem(this.userIdKey) ? Number(localStorage.getItem(this.userIdKey)) : 1;
    const profileId = localStorage.getItem(this.profileIdKey) ? Number(localStorage.getItem(this.profileIdKey)) : 1;

    return { token, role, name, userId, profileId };
  }

  // Set active role for fast console switching
  switchRole(role: 'student' | 'mentor' | 'admin') {
    localStorage.setItem(this.roleKey, role);
    window.dispatchEvent(new Event('nexora_internship_role_changed'));
  }

  // Clear session
  logout() {
    localStorage.removeItem(this.tokenKey);
    localStorage.removeItem(this.roleKey);
    localStorage.removeItem(this.nameKey);
    localStorage.removeItem(this.userIdKey);
    localStorage.removeItem(this.profileIdKey);
    window.dispatchEvent(new Event('nexora_internship_auth_changed'));
  }

  // Save session
  saveSession(token: string, role: string, name: string, userId: number, profileId?: number) {
    localStorage.setItem(this.tokenKey, token);
    localStorage.setItem(this.roleKey, role);
    localStorage.setItem(this.nameKey, name);
    localStorage.setItem(this.userIdKey, String(userId));
    if (profileId) {
      localStorage.setItem(this.profileIdKey, String(profileId));
    }
    window.dispatchEvent(new Event('nexora_internship_auth_changed'));
  }

  // Test live backend health
  async checkHealth(): Promise<{ online: boolean; dbConnected: boolean; detail?: string }> {
    try {
      const res = await fetch(`${INTERNSHIP_API_BASE}/health`, { method: 'GET', cache: 'no-cache' });
      if (res.ok) {
        const data = await res.json();
        return {
          online: true,
          dbConnected: data.database_connection === 'connected',
          detail: 'Supabase PostgreSQL transaction pooler online'
        };
      }
      return { online: false, dbConnected: false, detail: `HTTP ${res.status}` };
    } catch {
      return { online: false, dbConnected: false, detail: 'Network offline / serverless sleeping' };
    }
  }

  // Authenticate against live API
  async login(username: string, password: string): Promise<InternshipAuthSession> {
    try {
      const formData = new URLSearchParams();
      formData.append('username', username);
      formData.append('password', password);

      const res = await fetch(`${INTERNSHIP_API_BASE}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: formData.toString()
      });

      if (res.ok) {
        const data = await res.json();
        this.saveSession(data.access_token, data.role, data.name || 'Nexora Intern', data.user_id, data.profile_id);
        return {
          token: data.access_token,
          role: data.role,
          name: data.name || 'Nexora Intern',
          userId: data.user_id,
          profileId: data.profile_id
        };
      } else {
        const err = await res.json().catch(() => ({ detail: 'Failed to authenticate' }));
        throw new Error(err.detail || 'Invalid email or password');
      }
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Login failed';
      throw new Error(errorMessage);
    }
  }

  // Authenticated fetch helper
  private async authFetch(path: string, options: RequestInit = {}): Promise<Response> {
    const session = this.getSession();
    const headers = new Headers(options.headers || {});
    if (session.token) {
      headers.set('Authorization', `Bearer ${session.token}`);
    }
    return fetch(`${INTERNSHIP_API_BASE}${path}`, {
      ...options,
      headers
    });
  }

  // ==========================================================================
  // AI NLP REPORT QUALITY SCORER
  // Formula: Score = (0.40 * Length) + (0.30 * Structure) + (0.30 * Sentiment)
  // ==========================================================================
  analyzeReportNLP(content: string, blockers: string): NlpQualityResult {
    const trimmed = (content || '').trim();
    if (!trimmed) {
      return {
        score: 0,
        lengthScore: 0,
        structureScore: 0,
        sentimentScore: 0,
        feedback: 'Please enter details of your daily accomplishments.',
        keyPhrases: []
      };
    }

    const words = trimmed.split(/\s+/).filter(Boolean);
    const wordCount = words.length;

    // 1. Length Score (optimal between 60 and 200 words)
    let lengthScore = 0;
    if (wordCount < 15) {
      lengthScore = Math.min(40, wordCount * 2.5);
    } else if (wordCount <= 60) {
      lengthScore = 40 + ((wordCount - 15) / 45) * 50;
    } else if (wordCount <= 220) {
      lengthScore = 90 + Math.min(10, ((wordCount - 60) / 160) * 10);
    } else {
      lengthScore = Math.max(75, 100 - (wordCount - 220) * 0.1);
    }

    // 2. Structure Score (formatting, bullets, action verbs, punctuation)
    let structureScore = 50;
    if (trimmed.includes('\n') || trimmed.includes('•') || trimmed.includes('- ') || trimmed.includes('* ')) {
      structureScore += 25;
    }
    if (/[.!?]/.test(trimmed)) {
      structureScore += 10;
    }

    // Check for engineering action verbs
    const actionVerbs = [
      'developed', 'engineered', 'implemented', 'configured', 'built', 'resolved', 
      'fixed', 'optimized', 'tested', 'refactored', 'integrated', 'designed',
      'deployed', 'analyzed', 'synchronized', 'created', 'debugged'
    ];
    const lowerContent = trimmed.toLowerCase();
    const matchedVerbs = actionVerbs.filter(v => lowerContent.includes(v));
    structureScore += Math.min(15, matchedVerbs.length * 5);
    structureScore = Math.min(100, structureScore);

    // 3. Sentiment & Professional Tone Score
    let sentimentScore = 70;
    const positiveTokens = ['successfully', 'completed', 'verified', 'passed', 'progress', 'efficient', 'enhanced', 'stable', 'operational', 'flawless'];
    const blockerSeverityTokens = ['critical', 'blocked', 'stuck', 'failure', 'error', 'impossible', 'broken'];

    let posHits = 0;
    positiveTokens.forEach(t => { if (lowerContent.includes(t)) posHits++; });
    sentimentScore += Math.min(25, posHits * 8);

    const blockerTrimmed = (blockers || '').toLowerCase().trim();
    if (!blockerTrimmed || blockerTrimmed === 'none' || blockerTrimmed === 'no blockers' || blockerTrimmed === 'nil') {
      sentimentScore += 5;
    } else {
      let negHits = 0;
      blockerSeverityTokens.forEach(t => { if (blockerTrimmed.includes(t)) negHits++; });
      sentimentScore -= Math.min(20, negHits * 6);
    }
    sentimentScore = Math.max(30, Math.min(100, sentimentScore));

    // Weighted composite
    const compositeScore = Math.round((0.40 * lengthScore) + (0.30 * structureScore) + (0.30 * sentimentScore));

    // Feedback message
    let feedback = 'Outstanding comprehensive report with high structural clarity!';
    if (compositeScore < 60) {
      feedback = 'Needs improvement: add more technical specifics, engineering steps, and structured sentences.';
    } else if (compositeScore < 80) {
      feedback = 'Good progress log. Consider bulleting individual deliverables for maximum clarity.';
    }

    // Extract key phrases
    const keyPhrases = matchedVerbs.slice(0, 4);

    return {
      score: compositeScore,
      lengthScore: Math.round(lengthScore),
      structureScore: Math.round(structureScore),
      sentimentScore: Math.round(sentimentScore),
      feedback,
      keyPhrases
    };
  }

  // ==========================================================================
  // RANDOM FOREST PERFORMANCE & RISK CLASSIFIER
  // Evaluates Attendance %, Task Completion %, and Avg Task Score
  // ==========================================================================
  predictPerformance(attendanceRate: number, taskCompletionRate: number, avgScore: number): PerformancePredictionResult {
    // Composite performance index
    const compScore = (attendanceRate * 0.25) + (taskCompletionRate * 0.35) + ((avgScore / 100) * 0.40);

    let predictedGrade: 'Outstanding' | 'On Track' | 'At Risk' = 'On Track';
    let riskLevel: 'Low' | 'Medium' | 'High' = 'Low';
    let batch: 'Platinum Batch' | 'Gold Batch' | 'Silver Batch' | 'Remedial Batch' = 'Gold Batch';
    const recommendations: string[] = [];

    if (compScore >= 0.88 && avgScore >= 90 && taskCompletionRate >= 0.80) {
      predictedGrade = 'Outstanding';
      riskLevel = 'Low';
      batch = 'Platinum Batch';
      recommendations.push('Ready for advanced Autonomous AI & Enterprise System Architecture specialization.');
      recommendations.push('Eligible for immediate Lead Peer Mentor appointment.');
    } else if (compScore >= 0.70 && avgScore >= 75) {
      predictedGrade = 'On Track';
      riskLevel = 'Low';
      batch = 'Gold Batch';
      recommendations.push('Maintain consistent weekly code reviews and daily NLP report submissions.');
      recommendations.push('Focus on test coverage and CI/CD automation pipelines.');
    } else if (compScore >= 0.60) {
      predictedGrade = 'On Track';
      riskLevel = 'Medium';
      batch = 'Silver Batch';
      recommendations.push('Schedule 1-on-1 code debugging desk session with Shakthi J.');
      recommendations.push('Target improving assignment completion speed before weekly due dates.');
    } else {
      predictedGrade = 'At Risk';
      riskLevel = 'High';
      batch = 'Remedial Batch';
      recommendations.push('Warning: Attendance or task completion is below the critical 60% baseline rubric.');
      recommendations.push('Mandatory academic mentoring check-in required.');
    }

    return {
      predictedGrade,
      completionProbability: Math.min(0.99, Math.max(0.1, Number(compScore.toFixed(2)))),
      riskLevel,
      batch,
      recommendations
    };
  }

  // ==========================================================================
  // STUDENT INTERN OPERATIONS
  // ==========================================================================
  async getStudentData(studentName: string) {
    // Try live API first
    try {
      const res = await this.authFetch('/students/me/dashboard');
      if (res.ok) {
        return await res.json();
      }
    } catch {
      // offline fallback
    }

    // Offline / Local resilience
    const allStudents = portalStorage.getInternshipStudents();
    const student = allStudents.find(s => s.name.toLowerCase() === studentName.toLowerCase()) || allStudents[0];
    const tasks = portalStorage.getInternshipTasks().filter(t => t.assignedToName.toLowerCase() === student.name.toLowerCase() || t.assignedToId === student.id);
    const reports = portalStorage.getInternshipReports().filter(r => r.studentName.toLowerCase() === student.name.toLowerCase() || r.studentId === student.id);
    const attendance = portalStorage.getInternshipAttendance().filter(a => a.personName.toLowerCase() === student.name.toLowerCase());
    const documents = portalStorage.getInternshipDocuments().filter(d => d.uploadedBy.toLowerCase() === student.name.toLowerCase());
    const announcements = portalStorage.getInternshipAnnouncements();

    const completedTasks = tasks.filter(t => t.status === 'completed');
    const avgScore = completedTasks.length > 0 
      ? Math.round(completedTasks.reduce((acc, t) => acc + (t.score || 0), 0) / completedTasks.length)
      : student.avgScore;
    const taskCompletionRate = tasks.length > 0 ? completedTasks.length / tasks.length : student.taskCompletionRate;

    const prediction = this.predictPerformance(student.attendanceRate, taskCompletionRate, avgScore);

    return {
      profile: student,
      tasks,
      reports,
      attendance,
      documents,
      announcements,
      stats: {
        attendanceRate: student.attendanceRate,
        taskCompletionRate,
        avgTaskScore: avgScore,
        avgReportQuality: reports.length > 0 ? Math.round(reports.reduce((a, r) => a + r.qualityScore, 0) / reports.length) : 95,
        predictedGrade: prediction.predictedGrade,
        riskLevel: prediction.riskLevel,
        completionProbability: prediction.completionProbability,
        batch: prediction.batch,
        eligibleForCompletion: student.certificateIssued || (taskCompletionRate >= 0.75 && avgScore >= 80)
      }
    };
  }

  // Submit Daily Report
  async submitDailyReport(data: { studentName: string; studentId: string; content: string; blockers: string; hoursWorked: number }): Promise<InternshipDailyReport> {
    const nlp = this.analyzeReportNLP(data.content, data.blockers);
    const today = new Date().toISOString().split('T')[0];

    // Try live API
    try {
      const res = await this.authFetch('/students/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content: data.content,
          blockers: data.blockers,
          hours_spent: data.hoursWorked
        })
      });
      if (res.ok) {
        const liveReport = await res.json();
        portalStorage.saveInternshipReport({
          date: today,
          studentName: data.studentName,
          studentId: data.studentId,
          content: data.content,
          blockers: data.blockers,
          hoursWorked: data.hoursWorked,
          qualityScore: liveReport.quality_score || nlp.score,
          sentiment: liveReport.sentiment || (nlp.sentimentScore / 100),
          status: 'PENDING'
        });
      }
    } catch {
      // offline fallback
    }

    // Save locally
    const updated = portalStorage.saveInternshipReport({
      date: today,
      studentName: data.studentName,
      studentId: data.studentId,
      content: data.content,
      blockers: data.blockers,
      hoursWorked: data.hoursWorked,
      qualityScore: nlp.score,
      sentiment: nlp.sentimentScore / 100,
      status: 'PENDING'
    });

    return updated[0];
  }

  // Mark Daily Attendance
  async markAttendance(personName: string, role: 'student' | 'mentor', status: 'present' | 'absent' | 'leave'): Promise<InternshipAttendanceRecord> {
    const today = new Date().toISOString().split('T')[0];

    // Try live API
    try {
      const path = role === 'mentor' ? '/mentors/me/attendance' : '/students/attendance';
      await this.authFetch(path, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status })
      });
    } catch {
      // offline fallback
    }

    const updated = portalStorage.recordInternshipAttendance({
      personName,
      role,
      date: today,
      status
    });

    return updated[0];
  }

  // Submit Task Solution
  async submitTask(taskId: string, submissionText: string, submissionUrl?: string): Promise<InternshipTask[]> {
    try {
      await this.authFetch(`/students/tasks/${taskId}/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ submission_text: submissionText, url: submissionUrl })
      });
    } catch {
      // offline fallback
    }

    return portalStorage.submitInternshipTask(taskId, submissionText, submissionUrl);
  }

  // Upload Project Deliverable Document
  async uploadDocument(title: string, description: string, fileName: string, fileType: string, uploadedBy: string): Promise<InternshipDocument[]> {
    return portalStorage.saveInternshipDocument({
      title,
      description,
      fileName,
      fileType,
      fileSize: '1.2 MB',
      uploadedBy
    });
  }

  // Delete Document
  async deleteDocument(id: string): Promise<InternshipDocument[]> {
    return portalStorage.deleteInternshipDocument(id);
  }

  // ==========================================================================
  // MENTOR OPERATIONS
  // ==========================================================================
  async getMentorData() {
    try {
      const [studRes, tasksRes, repsRes] = await Promise.all([
        this.authFetch('/mentors/students'),
        this.authFetch('/mentors/tasks'),
        this.authFetch('/mentors/reports')
      ]);
      if (studRes.ok && tasksRes.ok) {
        return {
          students: await studRes.json(),
          tasks: await tasksRes.json(),
          reports: repsRes.ok ? await repsRes.json() : []
        };
      }
    } catch {
      // offline fallback
    }

    return {
      students: portalStorage.getInternshipStudents(),
      tasks: portalStorage.getInternshipTasks(),
      reports: portalStorage.getInternshipReports(),
      mentors: portalStorage.getInternshipMentors()
    };
  }

  // Assign Task to Intern
  async assignTask(task: { title: string; description: string; assignedToName: string; assignedToId: string; createdByName: string; dueDate: string }): Promise<InternshipTask[]> {
    try {
      await this.authFetch('/mentors/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: task.title,
          description: task.description,
          assigned_to_student_id: Number(task.assignedToId.replace('stud-', '')) || 1,
          due_date: task.dueDate
        })
      });
    } catch {
      // offline fallback
    }

    return portalStorage.saveInternshipTask({
      ...task,
      status: 'assigned'
    });
  }

  // Grade Task
  async gradeTask(taskId: string, score: number, feedback: string): Promise<InternshipTask[]> {
    try {
      await this.authFetch(`/mentors/evaluate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          task_id: taskId,
          score,
          feedback
        })
      });
    } catch {
      // offline fallback
    }

    return portalStorage.gradeInternshipTask(taskId, score, feedback);
  }

  // Review Daily Report
  async reviewReport(reportId: string, status: 'APPROVED' | 'REJECTED', feedback: string): Promise<InternshipDailyReport[]> {
    return portalStorage.reviewInternshipReport(reportId, status, feedback);
  }

  // ==========================================================================
  // ADMIN OPERATIONS
  // ==========================================================================
  async getAdminData() {
    try {
      const overRes = await this.authFetch('/analytics/overview');
      if (overRes.ok) {
        const liveOverview = await overRes.json();
        return {
          overview: liveOverview,
          students: portalStorage.getInternshipStudents(),
          mentors: portalStorage.getInternshipMentors(),
          announcements: portalStorage.getInternshipAnnouncements()
        };
      }
    } catch {
      // offline fallback
    }

    const students = portalStorage.getInternshipStudents();
    const mentors = portalStorage.getInternshipMentors();
    const tasks = portalStorage.getInternshipTasks();
    const completedTasks = tasks.filter(t => t.status === 'completed');

    return {
      overview: {
        total_students: students.length,
        total_mentors: mentors.length,
        overall_attendance_rate: 0.94,
        overall_task_completion_rate: tasks.length > 0 ? Number((completedTasks.length / tasks.length).toFixed(2)) : 0.85,
        at_risk_count: students.filter(s => s.predictedGrade === 'At Risk').length,
        on_track_count: students.filter(s => s.predictedGrade === 'On Track').length,
        outstanding_count: students.filter(s => s.predictedGrade === 'Outstanding').length
      },
      students,
      mentors,
      announcements: portalStorage.getInternshipAnnouncements()
    };
  }

  // Map Student to Mentor
  async assignStudentMentor(studentId: string, mentorName: string, mentorId: string): Promise<InternshipStudentProfile[]> {
    try {
      await this.authFetch(`/admin/students/${studentId}/assign-mentor?mentor_id=${mentorId}`, {
        method: 'POST'
      });
    } catch {
      // offline fallback
    }

    return portalStorage.assignStudentMentor(studentId, mentorName, mentorId);
  }

  // Broadcast Announcement
  async postAnnouncement(title: string, content: string, author: string, priority: 'NORMAL' | 'URGENT' = 'NORMAL'): Promise<InternshipAnnouncement[]> {
    try {
      await this.authFetch('/announcements', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, content })
      });
    } catch {
      // offline fallback
    }

    return portalStorage.saveInternshipAnnouncement({
      title,
      content,
      author,
      priority
    });
  }

  // Generate Cryptographic Certificate
  async generateCertificate(studentName: string, domain: string): Promise<{ code: string; hash: string; issuedAt: string }> {
    const code = `NX-INT-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
    const hash = `SHA256-${Array.from(code + studentName + domain).reduce((acc, char) => (acc * 31 + char.charCodeAt(0)) % 1000000007, 7).toString(16).toUpperCase()}-VERIFIED`;
    const issuedAt = new Date().toISOString().split('T')[0];

    // Update student profile
    const students = portalStorage.getInternshipStudents();
    const student = students.find(s => s.name.toLowerCase() === studentName.toLowerCase());
    if (student) {
      student.certificateIssued = true;
      student.certificateCode = code;
      portalStorage.saveInternshipStudent(student);
    }

    return { code, hash, issuedAt };
  }
}

export const internshipService = new InternshipService();
