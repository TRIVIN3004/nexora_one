import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { PortalWrapper } from './PortalWrapper';
import {
  ClipboardList,
  Calendar as CalendarIcon,
  TrendingUp,
  FileText,
  Plus,
  Trash2,
  Download,
  CheckCircle2,
  AlertCircle,
  BarChart3,
  Clock,
  ShieldCheck,
  Users,
  Eye,
  Check,
  X,
  RefreshCw,
  Megaphone,
  Search,
  ChevronLeft,
  ChevronRight,
  Layers,
  Briefcase,
  UserPlus,
  FileCheck,
  Send,
  LogOut,
  Mail,
  Shield
} from 'lucide-react';
import { dprAttendanceService, getLocalDateString } from '../services/dprAttendanceService';
import type { AttendanceRecord, DprAuthUser } from '../services/dprAttendanceService';
import { dprPortalService } from '../services/dprPortalService';
import { dispatchResendEmail, resolvePersonalEmail } from '../services/emailService';
import type {
  DprReportRecord,
  DprProjectRecord,
  DprAnnouncementRecord,
  DprLeaveApplication
} from '../services/dprPortalService';

interface DailyProgressPortalProps {
  onBack: () => void;
  onOpenAttendance?: () => void;
}

type TabType = 'dashboard' | 'submit' | 'attendance' | 'reports' | 'calendar' | 'analytics' | 'team' | 'mail';

export const DailyProgressPortal: React.FC<DailyProgressPortalProps> = ({ onBack, onOpenAttendance }) => {
  const [activeTab, setActiveTab] = useState<TabType>('dashboard');
  const [currentUser, setCurrentUser] = useState<DprAuthUser | null>(() => dprAttendanceService.getSavedSession());

  // Live Cloud State
  const [users, setUsers] = useState<DprAuthUser[]>([]);
  const [projects, setProjects] = useState<DprProjectRecord[]>([]);
  const [reports, setReports] = useState<DprReportRecord[]>([]);
  const [announcements, setAnnouncements] = useState<DprAnnouncementRecord[]>([]);
  const [attendanceRecords, setAttendanceRecords] = useState<AttendanceRecord[]>([]);
  const [leaves, setLeaves] = useState<DprLeaveApplication[]>([]);
  const [todayAttendance, setTodayAttendance] = useState<AttendanceRecord | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [isCloudSynced, setIsCloudSynced] = useState<boolean>(true);
  const [toast, setToast] = useState<string>('');

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  // Load all data from Supabase
  const loadPortalData = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    const user = dprAttendanceService.getSavedSession();
    setCurrentUser(user);

    const [cloudData, attToday] = await Promise.all([
      dprPortalService.fetchAllData(),
      user ? dprAttendanceService.getTodayAttendanceRecord(user.id) : Promise.resolve(null)
    ]);

    setUsers(cloudData.users);
    setProjects(cloudData.projects);
    setReports(cloudData.reports);
    setAnnouncements(cloudData.announcements);
    setAttendanceRecords(cloudData.attendance);
    setLeaves(cloudData.leaves);
    setIsCloudSynced(cloudData.fromCloud);
    setTodayAttendance(attToday);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadPortalData();
    const handleUpdate = () => loadPortalData(true);
    window.addEventListener('nexora_attendance_updated', handleUpdate);
    window.addEventListener('nexora_auth_changed', handleUpdate);
    return () => {
      window.removeEventListener('nexora_attendance_updated', handleUpdate);
      window.removeEventListener('nexora_auth_changed', handleUpdate);
    };
  }, [loadPortalData]);

  const isAdmin = (currentUser?.role || '').toLowerCase() === 'admin';
  const todayStr = getLocalDateString();

  // Scoped reports (Admin sees all; team members see their own)
  const scopedReports = useMemo(() => {
    if (!currentUser) return [];
    if (isAdmin) return reports;
    return reports.filter(r => r.employeeEmail === currentUser.email || r.employeeId === currentUser.id);
  }, [reports, currentUser, isAdmin]);

  // Check if user already submitted today's DPR
  const todayUserReport = useMemo(() => {
    if (!currentUser) return null;
    return reports.find(r => (r.employeeEmail === currentUser.email || r.employeeId === currentUser.id) && r.date === todayStr) || null;
  }, [reports, currentUser, todayStr]);

  // ==================== DPR FORM STATE (Submit / Edit Today) ====================
  const [projectName, setProjectName] = useState('');
  const [moduleName, setModuleName] = useState('');
  const [taskAssigned, setTaskAssigned] = useState('');
  const [taskCompletedToday, setTaskCompletedToday] = useState('');
  const [workStatus, setWorkStatus] = useState('In Progress');
  const [hoursWorked, setHoursWorked] = useState(8);
  const [percentageCompleted, setPercentageCompleted] = useState(50);
  const [challengesFaced, setChallengesFaced] = useState('');
  const [tomorrowPlan, setTomorrowPlan] = useState('');
  const [isSubmittingDpr, setIsSubmittingDpr] = useState(false);

  const availableProjects = useMemo(() => {
    const active = projects.filter(p => p.status !== 'Completed');
    if (!currentUser || isAdmin || (currentUser.assignedProjects && currentUser.assignedProjects.includes('All'))) {
      return active.length > 0 ? active : projects;
    }
    const mine = active.filter(p => currentUser.assignedProjects?.includes(p.name));
    return mine.length > 0 ? mine : active;
  }, [projects, currentUser, isAdmin]);

  // Prefill DPR form if today's report exists
  useEffect(() => {
    if (todayUserReport) {
      setProjectName(todayUserReport.projectName || '');
      setModuleName(todayUserReport.moduleName || '');
      setTaskAssigned(todayUserReport.taskAssigned || '');
      setTaskCompletedToday(todayUserReport.taskCompletedToday || '');
      setWorkStatus(todayUserReport.workStatus || 'In Progress');
      setHoursWorked(todayUserReport.hoursWorked || 8);
      setPercentageCompleted(todayUserReport.percentageCompleted ?? 50);
      setChallengesFaced(todayUserReport.challengesFaced || '');
      setTomorrowPlan(todayUserReport.tomorrowPlan || '');
    } else if (availableProjects.length > 0 && !projectName) {
      setProjectName(availableProjects[0].name);
    }
  }, [todayUserReport, availableProjects, projectName]);

  const handleDprSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    if (!projectName || !taskCompletedToday.trim()) {
      alert('Please select a project and describe the tasks completed today.');
      return;
    }

    setIsSubmittingDpr(true);
    const payload = {
      employeeName: currentUser.name,
      employeeId: currentUser.id,
      employeeEmail: currentUser.email,
      projectName,
      moduleName: moduleName.trim() || 'General',
      taskAssigned: taskAssigned.trim() || 'Sprint Deliverables',
      taskCompletedToday: taskCompletedToday.trim(),
      workStatus,
      hoursWorked: Number(hoursWorked) || 8,
      percentageCompleted: Number(percentageCompleted) || 0,
      challengesFaced: challengesFaced.trim() || 'None',
      tomorrowPlan: tomorrowPlan.trim() || 'Continue scheduled roadmap'
    };

    if (todayUserReport) {
      if (todayUserReport.status !== 'Pending') {
        alert('This report has already been reviewed and locked.');
        setIsSubmittingDpr(false);
        return;
      }
      const res = await dprPortalService.updateDailyReport(todayUserReport.id, payload);
      if (res.success) {
        showToast('✅ Daily Progress Report updated in Supabase!');
        await loadPortalData(true);
        setActiveTab('dashboard');
      } else {
        alert(res.error || 'Failed to update DPR');
      }
    } else {
      const res = await dprPortalService.submitDailyReport(payload);
      if (res.success) {
        showToast('🎉 DPR submitted and synced to Supabase!');
        await loadPortalData(true);
        setActiveTab('dashboard');
      } else {
        alert(res.error || 'Failed to submit DPR');
      }
    }
    setIsSubmittingDpr(false);
  };

  // ==================== ADMIN QUICK REVIEW & ANNOUNCEMENT ====================
  const [inspectReport, setInspectReport] = useState<DprReportRecord | null>(null);
  const [reviewFeedback, setReviewFeedback] = useState('');
  const [annTitle, setAnnTitle] = useState('');
  const [annContent, setAnnContent] = useState('');

  const handleReviewReport = async (rep: DprReportRecord, status: 'Approved' | 'Rejected', customFeedback?: string) => {
    const fb = customFeedback !== undefined ? customFeedback : (status === 'Approved' ? 'Approved via Nexora One.' : 'Needs revision.');
    const res = await dprPortalService.reviewReportStatus(rep, status, fb, currentUser?.name || 'Admin');
    if (res.success) {
      showToast(`Report ${rep.id} marked as ${status}!`);
      setInspectReport(null);
      setReviewFeedback('');
      await loadPortalData(true);
    } else {
      alert(res.error || 'Review failed');
    }
  };

  const handleDeleteReport = async (reportId: string) => {
    if (!window.confirm('Delete this report permanently from Supabase?')) return;
    const res = await dprPortalService.deleteReport(reportId);
    if (res.success) {
      showToast('Report deleted.');
      setInspectReport(null);
      await loadPortalData(true);
    } else {
      alert(res.error || 'Delete failed');
    }
  };

  const handlePostAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!annTitle.trim() || !annContent.trim()) return;
    const res = await dprPortalService.postAnnouncement(annTitle.trim(), annContent.trim(), currentUser?.name || 'Admin');
    if (res.success) {
      showToast('📢 Announcement published to Supabase!');
      setAnnTitle('');
      setAnnContent('');
      await loadPortalData(true);
    } else {
      alert(res.error || 'Failed to post announcement');
    }
  };

  // ==================== REPORTS REGISTRY FILTERS & EXPORT ====================
  const [searchQuery, setSearchQuery] = useState('');
  const [filterEmployee, setFilterEmployee] = useState('');
  const [filterProject, setFilterProject] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterDate, setFilterDate] = useState('');

  const filteredRegistryReports = useMemo(() => {
    return scopedReports.filter(rep => {
      const q = searchQuery.toLowerCase();
      const matchSearch = !q || (
        rep.employeeName?.toLowerCase().includes(q) ||
        rep.projectName?.toLowerCase().includes(q) ||
        rep.taskCompletedToday?.toLowerCase().includes(q) ||
        rep.id?.toLowerCase().includes(q)
      );
      const matchEmp = !filterEmployee || rep.employeeEmail === filterEmployee;
      const matchProj = !filterProject || rep.projectName === filterProject;
      const matchStatus = !filterStatus || rep.status === filterStatus;
      const matchDate = !filterDate || rep.date === filterDate;
      return matchSearch && matchEmp && matchProj && matchStatus && matchDate;
    });
  }, [scopedReports, searchQuery, filterEmployee, filterProject, filterStatus, filterDate]);

  const handleExportCsv = () => {
    const headers = ['Report ID', 'Date', 'Employee', 'Employee ID', 'Project', 'Module', 'Hours', 'Completion %', 'Work Status', 'Status', 'Tasks Completed', 'Challenges', 'Feedback'];
    const rows = filteredRegistryReports.map(r => [
      r.id, r.date, r.employeeName, r.employeeId, r.projectName, r.moduleName || '',
      r.hoursWorked, r.percentageCompleted, r.workStatus, r.status,
      `"${(r.taskCompletedToday || '').replace(/"/g, '""')}"`,
      `"${(r.challengesFaced || 'None').replace(/"/g, '""')}"`,
      `"${(r.feedback || '').replace(/"/g, '""')}"`
    ]);
    const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Nexora_DPR_Registry_${todayStr}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('📊 CSV Registry exported!');
  };

  const handleExportSingleRecord = (rep: DprReportRecord) => {
    const content = `=====================================================
NEXORA TECHNOLOGIES - DAILY PROGRESS REPORT (DPR)
Developed by Trivin
=====================================================
Report ID: ${rep.id} | Date: ${rep.date}
Employee: ${rep.employeeName} (${rep.employeeId})
Project: ${rep.projectName} | Module: ${rep.moduleName || 'General'}
Task Assigned: ${rep.taskAssigned || 'Sprint Roadmap'}
Hours Worked: ${rep.hoursWorked} hrs | Completion: ${rep.percentageCompleted}%
Work Status: ${rep.workStatus} | Review Status: ${rep.status}

TASKS COMPLETED TODAY:
  ${rep.taskCompletedToday}

CHALLENGES / BLOCKERS:
  ${rep.challengesFaced || 'None'}

TOMORROW'S PLAN:
  ${rep.tomorrowPlan || 'Continue scheduled roadmap'}

ADMIN FEEDBACK:
  ${rep.feedback || 'Pending review'} ${rep.approvedBy ? `(By ${rep.approvedBy})` : ''}
=====================================================`;
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `DPR_${rep.date}_${rep.employeeName.replace(/\s+/g, '_')}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // ==================== CALENDAR STATE ====================
  const [calendarDate, setCalendarDate] = useState(new Date());
  const [selectedCalDate, setSelectedCalDate] = useState(todayStr);

  const calendarCells = useMemo(() => {
    const year = calendarDate.getFullYear();
    const month = calendarDate.getMonth();
    const firstDayIdx = new Date(year, month, 1).getDay();
    const totalDays = new Date(year, month + 1, 0).getDate();
    const prevMonthDays = new Date(year, month, 0).getDate();
    const fmt = (y: number, m: number, d: number) => `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

    const cells: { day: number; inMonth: boolean; dateStr: string }[] = [];
    for (let i = firstDayIdx - 1; i >= 0; i--) {
      const d = new Date(year, month - 1, prevMonthDays - i);
      cells.push({ day: prevMonthDays - i, inMonth: false, dateStr: fmt(d.getFullYear(), d.getMonth(), d.getDate()) });
    }
    for (let i = 1; i <= totalDays; i++) {
      cells.push({ day: i, inMonth: true, dateStr: fmt(year, month, i) });
    }
    const rem = 42 - cells.length;
    for (let i = 1; i <= rem; i++) {
      const d = new Date(year, month + 1, i);
      cells.push({ day: i, inMonth: false, dateStr: fmt(d.getFullYear(), d.getMonth(), d.getDate()) });
    }
    return cells;
  }, [calendarDate]);

  const selectedDayReports = useMemo(() => {
    return scopedReports.filter(r => r.date === selectedCalDate);
  }, [scopedReports, selectedCalDate]);

  // ==================== ATTENDANCE & LEAVE STATE ====================
  const [leaveType, setLeaveType] = useState('Casual Leave');
  const [leaveStart, setLeaveStart] = useState(todayStr);
  const [leaveEnd, setLeaveEnd] = useState(todayStr);
  const [leaveReason, setLeaveReason] = useState('');
  const [isApplyingLeave, setIsApplyingLeave] = useState(false);
  const [isPunching, setIsPunching] = useState(false);

  const handleQuickCheckIn = async () => {
    if (!currentUser) return;
    setIsPunching(true);
    const res = await dprAttendanceService.markCheckIn(currentUser, 'Nexora One DPR Portal');
    if (res.success) {
      showToast(`✅ Checked in at ${res.record?.checkInTime}!`);
      await loadPortalData(true);
    } else {
      alert(res.error || 'Check-in failed');
    }
    setIsPunching(false);
  };

  const handleQuickCheckOut = async () => {
    if (!currentUser) return;
    setIsPunching(true);
    const res = await dprAttendanceService.markCheckOut(currentUser);
    if (res.success) {
      showToast(`👋 Checked out at ${res.record?.checkOutTime}!`);
      await loadPortalData(true);
    } else {
      alert(res.error || 'Check-out failed');
    }
    setIsPunching(false);
  };

  const handleApplyLeave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !leaveReason.trim()) return;
    setIsApplyingLeave(true);
    const res = await dprPortalService.applyForLeave({
      employeeId: currentUser.id,
      employeeName: currentUser.name,
      department: currentUser.department || 'Engineering',
      role: currentUser.role || 'member',
      leaveType,
      startDate: leaveStart,
      endDate: leaveEnd,
      reason: leaveReason.trim()
    });
    if (res.success) {
      showToast('📅 Leave application submitted to Admin!');
      setLeaveReason('');
      await loadPortalData(true);
    } else {
      alert(res.error || 'Leave submission failed');
    }
    setIsApplyingLeave(false);
  };

  const handleReviewLeave = async (app: DprLeaveApplication, status: 'Approved' | 'Rejected') => {
    const res = await dprPortalService.reviewLeaveApplication(app, status, `${status} by ${currentUser?.name || 'Admin'}`, currentUser?.name || 'Admin');
    if (res.success) {
      showToast(`Leave ${app.id} ${status}!`);
      await loadPortalData(true);
    } else {
      alert(res.error || 'Leave review failed');
    }
  };

  // ==================== TEAM & PROJECTS STATE (ADMIN) ====================
  const [newProjName, setNewProjName] = useState('');
  const [newProjDesc, setNewProjDesc] = useState('');
  const [newMemId, setNewMemId] = useState('');
  const [newMemName, setNewMemName] = useState('');
  const [newMemEmail, setNewMemEmail] = useState('');
  const [newMemDept, setNewMemDept] = useState('Engineering');

  const handleAddProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProjName.trim()) return;
    const res = await dprPortalService.addProject(newProjName.trim(), newProjDesc.trim(), currentUser?.name);
    if (res.success) {
      showToast(`Project "${newProjName}" added!`);
      setNewProjName('');
      setNewProjDesc('');
      await loadPortalData(true);
    } else {
      alert(res.error || 'Failed to add project');
    }
  };

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMemId.trim() || !newMemName.trim() || !newMemEmail.trim()) return;
    const res = await dprPortalService.addTeamMember({
      id: newMemId.trim(),
      name: newMemName.trim(),
      email: newMemEmail.trim(),
      department: newMemDept,
      assignedProjects: projects.length > 0 ? [projects[0].name] : ['Nexora One']
    });
    if (res.success) {
      showToast(`Added ${newMemName} to team!`);
      setNewMemId('');
      setNewMemName('');
      setNewMemEmail('');
      await loadPortalData(true);
    } else {
      alert(res.error || 'Failed to add member');
    }
  };

  // ==================== ADMIN ATTENDANCE EDITOR & MAIL CENTER STATE ====================
  const [adminAttEmpId, setAdminAttEmpId] = useState('');
  const [adminAttDate, setAdminAttDate] = useState(todayStr);
  const [adminAttStatus, setAdminAttStatus] = useState<'Present' | 'Absent' | 'Leave'>('Present');
  const [adminAttRemarks, setAdminAttRemarks] = useState('');
  const [isSavingAdminAtt, setIsSavingAdminAtt] = useState(false);

  const [mailTargetType, setMailTargetType] = useState<'individual' | 'all' | 'custom'>('individual');
  const [mailTargetEmpId, setMailTargetEmpId] = useState('');
  const [mailCustomEmail, setMailCustomEmail] = useState('');
  const [mailSubject, setMailSubject] = useState('Nexora DPR - Official Communication');
  const [mailBody, setMailBody] = useState('Hello,\n\nPlease review the latest updates in the Nexora DPR Portal.');
  const [isSendingMail, setIsSendingMail] = useState(false);

  const handleAdminMarkAttendance = async (e: React.FormEvent) => {
    e.preventDefault();
    const emp = users.find(u => u.id === adminAttEmpId) || users.find(u => u.role !== 'admin');
    if (!emp) return;
    setIsSavingAdminAtt(true);
    const res = await dprPortalService.adminMarkAttendance(
      emp,
      adminAttDate,
      adminAttStatus,
      '09:00',
      adminAttStatus === 'Present' ? '17:30' : '',
      adminAttRemarks,
      currentUser?.name || 'Admin'
    );
    if (res.success) {
      showToast(`✅ Attendance marked as ${adminAttStatus} for ${emp.name}!`);
      setAdminAttRemarks('');
      await loadPortalData(true);
    } else {
      alert(res.error || 'Failed to update attendance');
    }
    setIsSavingAdminAtt(false);
  };

  const handleSendAdminMail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mailSubject.trim() || !mailBody.trim()) return;
    setIsSendingMail(true);

    let recipients: string[] = [];
    if (mailTargetType === 'custom') {
      if (mailCustomEmail.includes('@')) recipients = [mailCustomEmail.trim()];
    } else if (mailTargetType === 'all') {
      recipients = Array.from(new Set(
        users.filter(u => (u.role || '').toLowerCase() !== 'admin')
          .map(u => resolvePersonalEmail(u))
          .filter(Boolean)
      ));
    } else {
      const emp = users.find(u => u.id === mailTargetEmpId) || users.find(u => (u.role || '').toLowerCase() !== 'admin');
      if (emp) {
        const em = resolvePersonalEmail(emp);
        if (em) recipients = [em];
      }
    }

    if (recipients.length === 0) {
      alert('No valid recipient email resolved.');
      setIsSendingMail(false);
      return;
    }

    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden;">
        <div style="background: #06152F; color: #ffffff; padding: 20px 24px;">
          <h2 style="margin: 0; font-size: 18px;">${mailSubject}</h2>
        </div>
        <div style="padding: 24px; background: #ffffff; color: #1e293b; white-space: pre-wrap; line-height: 1.6;">
          ${mailBody}
          <p style="font-size: 12px; color: #64748b; margin-top: 24px; border-top: 1px solid #e2e8f0; padding-top: 12px;">
            Sent by ${currentUser?.name || 'Admin'} via Nexora One • Developed by Trivin
          </p>
        </div>
      </div>
    `;

    const res = await dispatchResendEmail({
      to: recipients.length === 1 ? recipients[0] : recipients,
      subject: mailSubject,
      html,
      text: mailBody
    });

    if (res.success) {
      showToast(`📧 Email dispatched to ${recipients.length} recipient(s)!`);
    } else {
      alert(`Email failed: ${res.error || 'Unknown error'}`);
    }
    setIsSendingMail(false);
  };

  // ==================== COMPUTED ANALYTICS ====================
  const analyticsData = useMemo(() => {
    const totalHours = scopedReports.reduce((a, r) => a + (Number(r.hoursWorked) || 0), 0);
    const avgComp = scopedReports.length
      ? Math.round(scopedReports.reduce((a, r) => a + (Number(r.percentageCompleted) || 0), 0) / scopedReports.length)
      : 0;

    const empHours: Record<string, number> = {};
    scopedReports.forEach(r => {
      empHours[r.employeeName] = (empHours[r.employeeName] || 0) + (Number(r.hoursWorked) || 0);
    });
    let topPerformer = '—';
    let maxH = 0;
    Object.entries(empHours).forEach(([n, h]) => {
      if (h > maxH) {
        maxH = h;
        topPerformer = n;
      }
    });

    const last7Days: { label: string; dateStr: string; hours: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dStr = getLocalDateString(d);
      const hrs = scopedReports.filter(r => r.date === dStr).reduce((a, r) => a + (Number(r.hoursWorked) || 0), 0);
      last7Days.push({
        label: d.toLocaleDateString([], { weekday: 'short' }),
        dateStr: dStr,
        hours: hrs
      });
    }

    return { totalHours, avgComp, empHours, topPerformer, maxH, last7Days };
  }, [scopedReports]);

  const statusBadgeCls = (st: string) => {
    if (st === 'Approved') return 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20';
    if (st === 'Rejected') return 'bg-rose-500/10 text-rose-500 border-rose-500/20';
    return 'bg-amber-500/10 text-amber-500 border-amber-500/20';
  };

  const pendingReports = useMemo(() => reports.filter(r => r.status === 'Pending'), [reports]);
  const todayAttendanceList = useMemo(() => attendanceRecords.filter(a => a.date === todayStr), [attendanceRecords, todayStr]);
  const scopedLeaves = useMemo(() => {
    if (isAdmin) return leaves;
    return leaves.filter(l => l.employeeId === currentUser?.id);
  }, [leaves, isAdmin, currentUser]);

  const tabs: { id: TabType; label: string; icon: React.ReactNode; adminOnly?: boolean }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: <TrendingUp className="w-4 h-4" /> },
    { id: 'submit', label: todayUserReport ? 'Modify Today DPR' : 'Submit DPR', icon: <Plus className="w-4 h-4" /> },
    { id: 'attendance', label: 'Attendance & Leave', icon: <Clock className="w-4 h-4" /> },
    { id: 'reports', label: isAdmin && pendingReports.length > 0 ? `Reports (${pendingReports.length})` : 'Reports Registry', icon: <FileText className="w-4 h-4" /> },
    { id: 'calendar', label: 'Calendar', icon: <CalendarIcon className="w-4 h-4" /> },
    { id: 'analytics', label: 'Analytics', icon: <BarChart3 className="w-4 h-4" /> },
    ...(isAdmin ? [
      { id: 'team' as TabType, label: 'Team & Projects', icon: <Users className="w-4 h-4" /> },
      { id: 'mail' as TabType, label: 'Mail Center', icon: <Mail className="w-4 h-4" /> }
    ] : [])
  ];

  return (
    <PortalWrapper
      title="Daily Progress Report (DPR)"
      subtitle={currentUser ? `${currentUser.name} (${currentUser.role.toUpperCase()}) • ${currentUser.department}` : 'Task logging, attendance, and analytics'}
      icon={<ClipboardList className="w-5 h-5" />}
      cloudUrl="https://dpr-nexora.vercel.app/"
      onBack={onBack}
      badge={isCloudSynced ? 'Supabase Live' : 'Offline Cache'}
      badgeColor={isCloudSynced ? 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20' : 'text-amber-500 bg-amber-500/10 border-amber-500/20'}
    >
      <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6">

        {/* Toast Notification */}
        {toast && (
          <div className="fixed bottom-6 right-6 z-50 px-4 py-3 rounded-2xl bg-brand-navy text-white text-xs font-bold shadow-2xl border border-brand-cyan/30 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
            <span>{toast}</span>
          </div>
        )}

        {/* Active Session & Role Indicator Bar */}
        <div className="px-4 py-2.5 rounded-2xl bg-white dark:bg-[#06152F]/70 border border-black/5 dark:border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 flex-wrap">
            <Shield className={`w-4 h-4 ${isAdmin ? 'text-amber-500' : 'text-brand-blue'}`} />
            <span className="font-bold text-brand-navy dark:text-white">
              {currentUser?.name || 'Not Signed In'}
            </span>
            <span className="text-slate-400 font-mono text-[11px]">({currentUser?.email || '—'})</span>
            <span className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase border ${
              isAdmin
                ? 'bg-amber-500/10 text-amber-500 border-amber-500/30'
                : 'bg-brand-blue/10 text-brand-blue border-brand-blue/20'
            }`}>
              {isAdmin ? 'ADMIN ACCESS' : (currentUser?.role || 'MEMBER').toUpperCase()}
            </span>
          </div>

          {onOpenAttendance && (
            <button
              onClick={() => {
                dprAttendanceService.clearSession();
                onOpenAttendance();
              }}
              className="px-3 py-1 rounded-xl bg-slate-100 dark:bg-white/10 hover:bg-brand-blue hover:text-white text-[11px] font-bold text-slate-600 dark:text-slate-300 transition-all cursor-pointer"
            >
              Switch Account
            </button>
          )}
        </div>

        {/* Navigation Tabs Pill Bar + Refresh */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1 flex-1">
            {tabs.map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-2xl text-xs font-bold transition-all shrink-0 cursor-pointer active:scale-95 ${
                  activeTab === tab.id
                    ? 'bg-brand-blue text-white shadow-md shadow-brand-blue/30'
                    : 'bg-white dark:bg-white/5 text-slate-600 dark:text-slate-300 border border-black/5 dark:border-white/10 hover:bg-slate-100 dark:hover:bg-white/10'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            ))}
          </div>

          <button
            onClick={() => loadPortalData()}
            className="p-2 rounded-xl bg-white dark:bg-white/5 border border-black/5 dark:border-white/10 text-slate-500 hover:text-brand-blue cursor-pointer shrink-0"
            title="Sync with Supabase"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>

        {/* ==================== TAB 1: DASHBOARD ==================== */}
        {activeTab === 'dashboard' && (
          <div className="space-y-6">

            {/* Live Attendance & Check-In/Out Banner */}
            <div className="p-5 rounded-3xl bg-gradient-to-r from-brand-blue/15 via-teal-500/10 to-cyan-500/15 border border-brand-blue/30 dark:border-brand-cyan/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 text-emerald-500 flex items-center justify-center border border-emerald-500/30">
                  <Clock className="w-6 h-6" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-black text-brand-navy dark:text-white uppercase tracking-wider">
                      Live Attendance & Verification
                    </h3>
                    <span className="text-[9px] uppercase px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-600 dark:text-emerald-300 font-extrabold border border-emerald-500/30">
                      Supabase Synced
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-300 mt-0.5">
                    {todayAttendance && todayAttendance.checkInTime
                      ? `Checked In: ${todayAttendance.checkInTime}${todayAttendance.checkOutTime ? ` • Checked Out: ${todayAttendance.checkOutTime}` : ''} • Status: ${todayAttendance.status}`
                      : 'You have not checked in today. Punch in to record verified attendance.'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {!todayAttendance?.checkInTime ? (
                  <button
                    onClick={handleQuickCheckIn}
                    disabled={isPunching}
                    className="px-4 py-2.5 rounded-2xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-black uppercase tracking-wider shadow-md cursor-pointer active:scale-95 transition-all flex items-center gap-1.5"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    <span>{isPunching ? 'Punching...' : 'Check In'}</span>
                  </button>
                ) : !todayAttendance?.checkOutTime ? (
                  <button
                    onClick={handleQuickCheckOut}
                    disabled={isPunching}
                    className="px-4 py-2.5 rounded-2xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-black uppercase tracking-wider shadow-md cursor-pointer active:scale-95 transition-all flex items-center gap-1.5"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>{isPunching ? 'Punching...' : 'Check Out'}</span>
                  </button>
                ) : null}

                {onOpenAttendance && (
                  <button
                    onClick={onOpenAttendance}
                    className="px-3.5 py-2.5 rounded-2xl bg-white dark:bg-white/10 border border-black/10 dark:border-white/10 text-xs font-bold text-brand-navy dark:text-white cursor-pointer"
                  >
                    Credentials
                  </button>
                )}
              </div>
            </div>

            {/* Real Metric KPI Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
              <div className="p-4 rounded-2xl bg-white dark:bg-[#06152F]/70 border border-black/5 dark:border-white/10 shadow-xs">
                <span className="text-[10px] font-bold text-slate-400 uppercase">{isAdmin ? 'Total Team DPRs' : 'My Total DPRs'}</span>
                <div className="text-2xl font-black text-brand-navy dark:text-white mt-1">{scopedReports.length}</div>
                <span className="text-[10px] text-emerald-500 font-bold">Live from Supabase</span>
              </div>

              <div className="p-4 rounded-2xl bg-white dark:bg-[#06152F]/70 border border-black/5 dark:border-white/10 shadow-xs">
                <span className="text-[10px] font-bold text-slate-400 uppercase">Hours Logged</span>
                <div className="text-2xl font-black text-brand-blue dark:text-brand-cyan mt-1">
                  {analyticsData.totalHours.toFixed(1)}h
                </div>
                <span className="text-[10px] text-slate-400">Avg {analyticsData.avgComp}% completion</span>
              </div>

              <div className="p-4 rounded-2xl bg-white dark:bg-[#06152F]/70 border border-black/5 dark:border-white/10 shadow-xs">
                <span className="text-[10px] font-bold text-slate-400 uppercase">Today's DPR</span>
                <div className="text-lg font-black mt-1">
                  {todayUserReport ? (
                    <span className={`inline-flex items-center gap-1 ${todayUserReport.status === 'Approved' ? 'text-emerald-500' : todayUserReport.status === 'Rejected' ? 'text-rose-500' : 'text-amber-500'}`}>
                      <CheckCircle2 className="w-5 h-5" /> {todayUserReport.status}
                    </span>
                  ) : (
                    <span className="text-amber-500 inline-flex items-center gap-1">
                      <AlertCircle className="w-5 h-5" /> Pending
                    </span>
                  )}
                </div>
                <span className="text-[10px] text-slate-400">{todayUserReport ? todayUserReport.projectName : 'Submit before EOD'}</span>
              </div>

              <div className="p-4 rounded-2xl bg-white dark:bg-[#06152F]/70 border border-black/5 dark:border-white/10 shadow-xs">
                <span className="text-[10px] font-bold text-slate-400 uppercase">{isAdmin ? 'Pending Reviews' : 'Active Projects'}</span>
                <div className="text-2xl font-black text-emerald-500 mt-1">
                  {isAdmin ? pendingReports.length : availableProjects.length}
                </div>
                <span className="text-[10px] text-slate-400">{isAdmin ? 'Awaiting approval' : 'Assigned tracks'}</span>
              </div>
            </div>

            {/* Admin Quick Review Queue */}
            {isAdmin && pendingReports.length > 0 && (
              <div className="p-5 rounded-3xl bg-white dark:bg-[#06152F]/70 border border-amber-500/30 shadow-sm space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-base font-black text-brand-navy dark:text-white flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 text-amber-500" />
                      <span>Pending DPR Approval Queue ({pendingReports.length})</span>
                    </h3>
                    <p className="text-xs text-slate-500">Approve or reject employee submissions directly in Supabase</p>
                  </div>
                </div>

                <div className="space-y-2.5">
                  {pendingReports.slice(0, 6).map(rep => (
                    <div key={rep.id} className="p-3.5 rounded-2xl bg-slate-50 dark:bg-white/5 border border-black/5 dark:border-white/5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-black text-brand-navy dark:text-white">{rep.employeeName}</span>
                          <span className="text-[10px] font-mono text-slate-400">{rep.date}</span>
                          <span className="px-2 py-0.5 rounded-md bg-brand-blue/10 text-brand-blue text-[10px] font-bold">{rep.projectName}</span>
                          <span className="text-[10px] text-slate-400">({rep.hoursWorked}h • {rep.percentageCompleted}%)</span>
                        </div>
                        <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2">{rep.taskCompletedToday}</p>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          onClick={() => { setInspectReport(rep); setReviewFeedback(rep.feedback || ''); }}
                          className="p-2 rounded-xl bg-white dark:bg-white/10 border border-black/10 dark:border-white/10 text-slate-500 hover:text-brand-blue cursor-pointer"
                          title="Inspect Report"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleReviewReport(rep, 'Approved')}
                          className="px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold cursor-pointer flex items-center gap-1"
                        >
                          <Check className="w-3.5 h-3.5" /> Approve
                        </button>
                        <button
                          onClick={() => handleReviewReport(rep, 'Rejected')}
                          className="px-3 py-1.5 rounded-xl bg-rose-500 hover:bg-rose-600 text-white text-xs font-bold cursor-pointer flex items-center gap-1"
                        >
                          <X className="w-3.5 h-3.5" /> Reject
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Split Grid: Recent Submissions & Company Announcements */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
              {/* Recent Submissions (2 cols) */}
              <div className="lg:col-span-2 p-5 rounded-3xl bg-white dark:bg-[#06152F]/70 border border-black/5 dark:border-white/10 shadow-sm space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-base font-black text-brand-navy dark:text-white">Recent Daily Submissions</h3>
                    <p className="text-xs text-slate-500">Live records synchronized from Supabase</p>
                  </div>
                  <button
                    onClick={() => setActiveTab('submit')}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-brand-blue text-white text-xs font-bold hover:bg-brand-blue/90 cursor-pointer active:scale-95 transition-all"
                  >
                    <Plus className="w-4 h-4" />
                    <span>{todayUserReport ? 'Modify Today' : 'New DPR'}</span>
                  </button>
                </div>

                {scopedReports.length === 0 ? (
                  <div className="p-8 text-center text-xs text-slate-400">
                    No DPR submissions found yet. Click "New DPR" to log your first report.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {scopedReports.slice(0, 6).map(rep => (
                      <div key={rep.id} className="p-4 rounded-2xl bg-slate-50 dark:bg-white/5 border border-black/5 dark:border-white/5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-xs font-black text-brand-navy dark:text-white">{rep.date}</span>
                            {isAdmin && <span className="text-xs font-bold text-slate-500">• {rep.employeeName}</span>}
                            <span className="px-2 py-0.5 rounded-md bg-brand-blue/10 text-brand-blue dark:text-brand-cyan text-[10px] font-bold">
                              {rep.projectName}
                            </span>
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${statusBadgeCls(rep.status)}`}>
                              {rep.status}
                            </span>
                          </div>
                          <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-1">{rep.taskCompletedToday}</p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            onClick={() => { setInspectReport(rep); setReviewFeedback(rep.feedback || ''); }}
                            className="px-3 py-1.5 rounded-xl bg-white dark:bg-white/10 border border-black/10 dark:border-white/10 text-xs font-bold text-slate-600 dark:text-slate-300 hover:border-brand-blue cursor-pointer flex items-center gap-1"
                          >
                            <Eye className="w-3.5 h-3.5" /> Inspect
                          </button>
                          <button
                            onClick={() => handleExportSingleRecord(rep)}
                            className="p-1.5 rounded-xl bg-white dark:bg-white/10 border border-black/10 dark:border-white/10 text-slate-500 hover:text-brand-blue cursor-pointer"
                            title="Download Record"
                          >
                            <Download className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Company Announcements (1 col) */}
              <div className="p-5 rounded-3xl bg-white dark:bg-[#06152F]/70 border border-black/5 dark:border-white/10 shadow-sm space-y-4">
                <div className="flex items-center gap-2">
                  <Megaphone className="w-4 h-4 text-brand-blue" />
                  <h3 className="text-base font-black text-brand-navy dark:text-white">Announcements</h3>
                </div>

                {isAdmin && (
                  <form onSubmit={handlePostAnnouncement} className="space-y-2 pb-3 border-b border-black/5 dark:border-white/10">
                    <input
                      type="text"
                      required
                      placeholder="Announcement title..."
                      value={annTitle}
                      onChange={e => setAnnTitle(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-white/5 border border-black/10 dark:border-white/10 text-xs"
                    />
                    <textarea
                      required
                      rows={2}
                      placeholder="Broadcast message to team..."
                      value={annContent}
                      onChange={e => setAnnContent(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-white/5 border border-black/10 dark:border-white/10 text-xs"
                    />
                    <button
                      type="submit"
                      className="w-full py-2 rounded-xl bg-brand-blue text-white text-xs font-bold cursor-pointer flex items-center justify-center gap-1.5"
                    >
                      <Send className="w-3.5 h-3.5" /> Post Bulletin
                    </button>
                  </form>
                )}

                <div className="space-y-2.5 max-h-80 overflow-y-auto no-scrollbar">
                  {announcements.length === 0 ? (
                    <p className="text-xs text-slate-400">No announcements posted.</p>
                  ) : (
                    announcements.map((a, i) => (
                      <div key={a.id || i} className="p-3 rounded-2xl bg-slate-50 dark:bg-white/5 border border-black/5 dark:border-white/5 space-y-1">
                        <div className="flex justify-between items-start gap-2">
                          <h5 className="text-xs font-black text-brand-navy dark:text-white">{a.title}</h5>
                          <span className="text-[9px] font-mono text-slate-400 shrink-0">{a.date}</span>
                        </div>
                        <p className="text-[11px] text-slate-600 dark:text-slate-300">{a.content}</p>
                        <span className="text-[10px] text-brand-blue font-semibold block">— {a.sender}</span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ==================== TAB 2: SUBMIT / MODIFY DPR FORM ==================== */}
        {activeTab === 'submit' && (
          <div className="max-w-3xl mx-auto space-y-5">
            <div className="p-5 rounded-3xl bg-white dark:bg-[#06152F]/70 border border-black/5 dark:border-white/10 shadow-sm flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
              <div>
                <h3 className="text-base font-black text-brand-navy dark:text-white">
                  {todayUserReport ? "Modify Today's Progress Report" : 'Daily Progress Report Submission'}
                </h3>
                <p className="text-xs text-slate-500">Date: {todayStr} • Syncs directly with Supabase `reports` table</p>
              </div>
              {todayUserReport && (
                <span className={`px-3 py-1 rounded-full text-xs font-bold border ${statusBadgeCls(todayUserReport.status)}`}>
                  Status: {todayUserReport.status}
                </span>
              )}
            </div>

            {todayUserReport && todayUserReport.status !== 'Pending' ? (
              <div className="p-10 rounded-3xl bg-white dark:bg-[#06152F]/70 border border-black/5 dark:border-white/10 text-center space-y-3">
                <div className="inline-flex p-3 rounded-full bg-emerald-500/10 text-emerald-500">
                  <FileCheck className="w-8 h-8" />
                </div>
                <h4 className="text-lg font-black text-brand-navy dark:text-white">
                  Today's DPR has been {todayUserReport.status}!
                </h4>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  Reviewed by {todayUserReport.approvedBy || 'Admin'}. Modifications are locked for today. You can inspect it in the Reports Registry.
                </p>
              </div>
            ) : (
              <form onSubmit={handleDprSubmit} className="p-5 sm:p-6 rounded-3xl bg-white dark:bg-[#06152F]/70 border border-black/5 dark:border-white/10 shadow-sm space-y-4">
                {/* Auto-filled Read-only Identity */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3.5 rounded-2xl bg-slate-50 dark:bg-white/5 border border-black/5 dark:border-white/5 text-xs">
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase block">Employee Name</span>
                    <span className="font-bold text-brand-navy dark:text-white">{currentUser?.name || '—'}</span>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase block">Employee ID</span>
                    <span className="font-mono font-bold text-brand-blue">{currentUser?.id || '—'}</span>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase block">Department</span>
                    <span className="font-bold text-brand-navy dark:text-white">{currentUser?.department || 'Engineering'}</span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-[11px] font-bold text-slate-500 uppercase block mb-1">Active Project *</label>
                    <select
                      required
                      value={projectName}
                      onChange={e => setProjectName(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-black/10 dark:border-white/10 text-xs font-bold text-brand-navy dark:text-white"
                    >
                      <option value="">Select Project...</option>
                      {availableProjects.map(p => (
                        <option key={p.id} value={p.name}>{p.name}</option>
                      ))}
                      {projectName && !availableProjects.some(p => p.name === projectName) && (
                        <option value={projectName}>{projectName}</option>
                      )}
                    </select>
                  </div>

                  <div>
                    <label className="text-[11px] font-bold text-slate-500 uppercase block mb-1">Module Name</label>
                    <input
                      type="text"
                      placeholder="e.g. Authentication / API Gateway"
                      value={moduleName}
                      onChange={e => setModuleName(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-black/10 dark:border-white/10 text-xs text-brand-navy dark:text-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-500 uppercase block mb-1">Task Assigned</label>
                  <input
                    type="text"
                    placeholder="Primary sprint task or ticket assigned..."
                    value={taskAssigned}
                    onChange={e => setTaskAssigned(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-black/10 dark:border-white/10 text-xs text-brand-navy dark:text-white"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-500 uppercase block mb-1">Tasks Completed Today *</label>
                  <textarea
                    required
                    rows={4}
                    placeholder="Detail the exact work completed, bugs resolved, or features deployed today..."
                    value={taskCompletedToday}
                    onChange={e => setTaskCompletedToday(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-black/10 dark:border-white/10 text-xs text-brand-navy dark:text-white"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="text-[11px] font-bold text-slate-500 uppercase block mb-1">Work Status</label>
                    <select
                      value={workStatus}
                      onChange={e => setWorkStatus(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-black/10 dark:border-white/10 text-xs font-bold text-brand-navy dark:text-white"
                    >
                      <option value="In Progress">In Progress</option>
                      <option value="Completed">Completed</option>
                      <option value="Blocked">Blocked</option>
                      <option value="Not Started">Not Started</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-[11px] font-bold text-slate-500 uppercase block mb-1">Hours Worked</label>
                    <input
                      type="number"
                      step="0.5"
                      min="0.5"
                      max="16"
                      value={hoursWorked}
                      onChange={e => setHoursWorked(parseFloat(e.target.value) || 0)}
                      required
                      className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-black/10 dark:border-white/10 text-xs font-bold text-brand-navy dark:text-white"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-[11px] font-bold text-slate-500 uppercase mb-1">
                      <span>Completion %</span>
                      <span className="text-brand-blue">{percentageCompleted}%</span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="100"
                      step="5"
                      value={percentageCompleted}
                      onChange={e => setPercentageCompleted(parseInt(e.target.value, 10))}
                      className="w-full accent-brand-blue mt-2"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-500 uppercase block mb-1">Challenges / Blockers Faced</label>
                  <input
                    type="text"
                    placeholder="Leave 'None' if working smoothly"
                    value={challengesFaced}
                    onChange={e => setChallengesFaced(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-black/10 dark:border-white/10 text-xs text-brand-navy dark:text-white"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-500 uppercase block mb-1">Tomorrow's Planned Roadmap</label>
                  <textarea
                    rows={2}
                    placeholder="Key deliverables planned for tomorrow..."
                    value={tomorrowPlan}
                    onChange={e => setTomorrowPlan(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-black/10 dark:border-white/10 text-xs text-brand-navy dark:text-white"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSubmittingDpr}
                  className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-brand-blue to-brand-cyan text-white font-black text-xs uppercase tracking-wider shadow-lg cursor-pointer disabled:opacity-50"
                >
                  {isSubmittingDpr
                    ? 'Syncing to Supabase...'
                    : todayUserReport
                      ? 'Update Today’s DPR Report'
                      : 'Submit & Synchronize DPR Report'}
                </button>
              </form>
            )}
          </div>
        )}

        {/* ==================== TAB 3: ATTENDANCE & LEAVE ==================== */}
        {activeTab === 'attendance' && (
          <div className="space-y-6">
            {/* Admin Workforce Attendance Editor */}
            {isAdmin && (
              <form onSubmit={handleAdminMarkAttendance} className="p-5 rounded-3xl bg-white dark:bg-[#06152F]/70 border border-amber-500/20 shadow-sm space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-black text-brand-navy dark:text-white flex items-center gap-2">
                      <Shield className="w-4 h-4 text-amber-500" />
                      <span>Admin Workforce Attendance Control</span>
                    </h3>
                    <p className="text-[11px] text-slate-500">Mark or override attendance for any team member directly in Supabase</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5">
                  <select
                    value={adminAttEmpId}
                    onChange={e => setAdminAttEmpId(e.target.value)}
                    className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-white/5 border border-black/10 dark:border-white/10 text-xs"
                  >
                    <option value="">Select Employee...</option>
                    {users.filter(u => (u.role || '').toLowerCase() !== 'admin').map(u => (
                      <option key={u.id} value={u.id}>{u.name} ({u.id})</option>
                    ))}
                  </select>

                  <input
                    type="date"
                    value={adminAttDate}
                    onChange={e => setAdminAttDate(e.target.value)}
                    className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-white/5 border border-black/10 dark:border-white/10 text-xs"
                  />

                  <select
                    value={adminAttStatus}
                    onChange={e => setAdminAttStatus(e.target.value as 'Present' | 'Absent' | 'Leave')}
                    className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-white/5 border border-black/10 dark:border-white/10 text-xs font-bold"
                  >
                    <option value="Present">Present</option>
                    <option value="Absent">Absent</option>
                    <option value="Leave">Leave</option>
                  </select>

                  <input
                    type="text"
                    placeholder="Remarks (optional)"
                    value={adminAttRemarks}
                    onChange={e => setAdminAttRemarks(e.target.value)}
                    className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-white/5 border border-black/10 dark:border-white/10 text-xs"
                  />

                  <button
                    type="submit"
                    disabled={isSavingAdminAtt}
                    className="py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold cursor-pointer"
                  >
                    {isSavingAdminAtt ? 'Saving...' : 'Update Attendance'}
                  </button>
                </div>
              </form>
            )}

            {/* Today's Workforce Attendance (Admin) or Personal History */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
              {/* Attendance Records List */}
              <div className="p-5 rounded-3xl bg-white dark:bg-[#06152F]/70 border border-black/5 dark:border-white/10 shadow-sm space-y-4">
                <div>
                  <h3 className="text-base font-black text-brand-navy dark:text-white">
                    {isAdmin ? `Today's Workforce Attendance (${todayAttendanceList.length})` : 'My Recent Attendance Logs'}
                  </h3>
                  <p className="text-xs text-slate-500">Real-time check-in/out records from Supabase `attendance`</p>
                </div>

                <div className="space-y-2.5 max-h-96 overflow-y-auto no-scrollbar">
                  {(isAdmin ? (todayAttendanceList.length > 0 ? todayAttendanceList : attendanceRecords.slice(0, 20)) : attendanceRecords.filter(a => a.employeeId === currentUser?.id).slice(0, 20)).map(rec => (
                    <div key={rec.id} className="p-3 rounded-2xl bg-slate-50 dark:bg-white/5 border border-black/5 dark:border-white/5 flex items-center justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-black text-brand-navy dark:text-white">{rec.employeeName}</span>
                          <span className="text-[10px] font-mono text-slate-400">{rec.date}</span>
                        </div>
                        <span className="text-[10px] text-slate-500">
                          In: {rec.checkInTime || '—'} • Out: {rec.checkOutTime || '—'} • {rec.markedBy}
                        </span>
                      </div>
                      <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                        rec.status === 'Present' ? 'bg-emerald-500/10 text-emerald-500' :
                        rec.status === 'Leave' ? 'bg-blue-500/10 text-blue-500' :
                        'bg-rose-500/10 text-rose-500'
                      }`}>
                        {rec.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Leave Application Form & List */}
              <div className="p-5 rounded-3xl bg-white dark:bg-[#06152F]/70 border border-black/5 dark:border-white/10 shadow-sm space-y-4">
                <div>
                  <h3 className="text-base font-black text-brand-navy dark:text-white">Leave Management</h3>
                  <p className="text-xs text-slate-500">Apply for leave or review team leave requests</p>
                </div>

                <form onSubmit={handleApplyLeave} className="space-y-3 pb-4 border-b border-black/5 dark:border-white/10">
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Type</label>
                      <select
                        value={leaveType}
                        onChange={e => setLeaveType(e.target.value)}
                        className="w-full px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-white/5 border border-black/10 dark:border-white/10 text-xs"
                      >
                        <option value="Casual Leave">Casual</option>
                        <option value="Sick Leave">Sick</option>
                        <option value="Emergency Leave">Emergency</option>
                        <option value="Half Day">Half Day</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">From</label>
                      <input
                        type="date"
                        value={leaveStart}
                        onChange={e => setLeaveStart(e.target.value)}
                        className="w-full px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-white/5 border border-black/10 dark:border-white/10 text-xs"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">To</label>
                      <input
                        type="date"
                        value={leaveEnd}
                        onChange={e => setLeaveEnd(e.target.value)}
                        className="w-full px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-white/5 border border-black/10 dark:border-white/10 text-xs"
                      />
                    </div>
                  </div>
                  <input
                    type="text"
                    required
                    placeholder="Reason for leave..."
                    value={leaveReason}
                    onChange={e => setLeaveReason(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-white/5 border border-black/10 dark:border-white/10 text-xs"
                  />
                  <button
                    type="submit"
                    disabled={isApplyingLeave}
                    className="w-full py-2.5 rounded-xl bg-brand-blue text-white text-xs font-bold cursor-pointer"
                  >
                    {isApplyingLeave ? 'Submitting...' : 'Submit Leave Application'}
                  </button>
                </form>

                <div className="space-y-2 max-h-60 overflow-y-auto no-scrollbar">
                  {scopedLeaves.length === 0 ? (
                    <p className="text-xs text-slate-400">No leave applications found.</p>
                  ) : (
                    scopedLeaves.map(lv => (
                      <div key={lv.id} className="p-3 rounded-2xl bg-slate-50 dark:bg-white/5 border border-black/5 dark:border-white/5 space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-brand-navy dark:text-white">
                            {lv.employeeName} • {lv.leaveType} ({lv.totalDays}d)
                          </span>
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${statusBadgeCls(lv.status)}`}>
                            {lv.status}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500">{lv.startDate} to {lv.endDate} — {lv.reason}</p>
                        {isAdmin && lv.status === 'Pending' && (
                          <div className="flex gap-2 pt-1">
                            <button
                              onClick={() => handleReviewLeave(lv, 'Approved')}
                              className="px-2.5 py-1 rounded-lg bg-emerald-500 text-white text-[10px] font-bold cursor-pointer"
                            >
                              Approve
                            </button>
                            <button
                              onClick={() => handleReviewLeave(lv, 'Rejected')}
                              className="px-2.5 py-1 rounded-lg bg-rose-500 text-white text-[10px] font-bold cursor-pointer"
                            >
                              Reject
                            </button>
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ==================== TAB 4: REPORTS REGISTRY ==================== */}
        {activeTab === 'reports' && (
          <div className="space-y-4">
            <div className="p-5 rounded-3xl bg-white dark:bg-[#06152F]/70 border border-black/5 dark:border-white/10 shadow-sm space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="text-base font-black text-brand-navy dark:text-white">Daily Reports Registry</h3>
                  <p className="text-xs text-slate-500">Filter, inspect, approve, and export Supabase DPR logs</p>
                </div>
                <button
                  onClick={handleExportCsv}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold cursor-pointer self-start sm:self-auto"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export CSV ({filteredRegistryReports.length})</span>
                </button>
              </div>

              {/* Filters Row */}
              <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Search tasks, ID..."
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    className="w-full pl-8 pr-3 py-2 rounded-xl bg-slate-50 dark:bg-white/5 border border-black/10 dark:border-white/10 text-xs"
                  />
                </div>

                {isAdmin && (
                  <select
                    value={filterEmployee}
                    onChange={e => setFilterEmployee(e.target.value)}
                    className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-white/5 border border-black/10 dark:border-white/10 text-xs"
                  >
                    <option value="">All Employees</option>
                    {users.filter(u => u.role !== 'admin').map(u => (
                      <option key={u.id} value={u.email}>{u.name}</option>
                    ))}
                  </select>
                )}

                <select
                  value={filterProject}
                  onChange={e => setFilterProject(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-white/5 border border-black/10 dark:border-white/10 text-xs"
                >
                  <option value="">All Projects</option>
                  {projects.map(p => (
                    <option key={p.id} value={p.name}>{p.name}</option>
                  ))}
                </select>

                <select
                  value={filterStatus}
                  onChange={e => setFilterStatus(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-white/5 border border-black/10 dark:border-white/10 text-xs"
                >
                  <option value="">All Statuses</option>
                  <option value="Pending">Pending</option>
                  <option value="Approved">Approved</option>
                  <option value="Rejected">Rejected</option>
                </select>

                <input
                  type="date"
                  value={filterDate}
                  onChange={e => setFilterDate(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-white/5 border border-black/10 dark:border-white/10 text-xs"
                />
              </div>

              {/* Registry List */}
              <div className="space-y-2.5">
                {filteredRegistryReports.map(rep => (
                  <div key={rep.id} className="p-4 rounded-2xl bg-slate-50 dark:bg-white/5 border border-black/5 dark:border-white/5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[10px] font-mono text-slate-400">{rep.id}</span>
                        <span className="text-xs font-black text-brand-navy dark:text-white">{rep.date}</span>
                        <span className="text-xs font-bold text-brand-blue">{rep.employeeName}</span>
                        <span className="px-2 py-0.5 rounded-md bg-brand-blue/10 text-brand-blue text-[10px] font-bold">{rep.projectName}</span>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${statusBadgeCls(rep.status)}`}>{rep.status}</span>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2">{rep.taskCompletedToday}</p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        onClick={() => { setInspectReport(rep); setReviewFeedback(rep.feedback || ''); }}
                        className="px-3 py-1.5 rounded-xl bg-brand-blue text-white text-xs font-bold cursor-pointer flex items-center gap-1"
                      >
                        <Eye className="w-3.5 h-3.5" /> Inspect
                      </button>
                      {isAdmin && (
                        <button
                          onClick={() => handleDeleteReport(rep.id)}
                          className="p-1.5 rounded-xl bg-rose-500/10 text-rose-500 hover:bg-rose-500/20 cursor-pointer"
                          title="Delete Report"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ==================== TAB 5: MONTHLY CALENDAR ==================== */}
        {activeTab === 'calendar' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 p-5 rounded-3xl bg-white dark:bg-[#06152F]/70 border border-black/5 dark:border-white/10 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-black text-brand-navy dark:text-white">
                  {calendarDate.toLocaleDateString([], { month: 'long', year: 'numeric' })}
                </h3>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => setCalendarDate(new Date(calendarDate.getFullYear(), calendarDate.getMonth() - 1, 1))}
                    className="p-2 rounded-xl bg-slate-100 dark:bg-white/5 hover:bg-slate-200 cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => { setCalendarDate(new Date()); setSelectedCalDate(todayStr); }}
                    className="px-3 py-1.5 rounded-xl bg-brand-blue/10 text-brand-blue text-xs font-bold cursor-pointer"
                  >
                    Today
                  </button>
                  <button
                    onClick={() => setCalendarDate(new Date(calendarDate.getFullYear(), calendarDate.getMonth() + 1, 1))}
                    className="p-2 rounded-xl bg-slate-100 dark:bg-white/5 hover:bg-slate-200 cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-bold text-slate-400 uppercase">
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => <div key={d}>{d}</div>)}
              </div>

              <div className="grid grid-cols-7 gap-1.5">
                {calendarCells.map((cell, idx) => {
                  const dayReps = scopedReports.filter(r => r.date === cell.dateStr);
                  const isSelected = selectedCalDate === cell.dateStr;
                  const isToday = cell.dateStr === todayStr;
                  return (
                    <button
                      key={idx}
                      onClick={() => setSelectedCalDate(cell.dateStr)}
                      className={`p-2 rounded-2xl min-h-[58px] flex flex-col items-center justify-between border transition-all cursor-pointer ${
                        isSelected
                          ? 'border-brand-blue bg-brand-blue/10'
                          : isToday
                            ? 'border-emerald-500/50 bg-emerald-500/5'
                            : 'border-black/5 dark:border-white/5 bg-slate-50/70 dark:bg-white/[0.03]'
                      } ${!cell.inMonth ? 'opacity-35' : ''}`}
                    >
                      <span className="text-xs font-bold text-brand-navy dark:text-white">{cell.day}</span>
                      <div className="flex gap-1 flex-wrap justify-center">
                        {dayReps.slice(0, 4).map(r => (
                          <span
                            key={r.id}
                            className={`w-1.5 h-1.5 rounded-full ${
                              r.status === 'Approved' ? 'bg-emerald-500' : r.status === 'Rejected' ? 'bg-rose-500' : 'bg-amber-500'
                            }`}
                          />
                        ))}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Selected Day Details */}
            <div className="p-5 rounded-3xl bg-white dark:bg-[#06152F]/70 border border-black/5 dark:border-white/10 shadow-sm space-y-3">
              <h4 className="text-sm font-black text-brand-navy dark:text-white">Reports on {selectedCalDate}</h4>
              {selectedDayReports.length === 0 ? (
                <p className="text-xs text-slate-400">No DPR submissions recorded for this date.</p>
              ) : (
                <div className="space-y-2.5">
                  {selectedDayReports.map(rep => (
                    <div key={rep.id} className="p-3 rounded-2xl bg-slate-50 dark:bg-white/5 border border-black/5 dark:border-white/5 space-y-1.5">
                      <div className="flex justify-between items-center">
                        <span className="text-xs font-bold text-brand-navy dark:text-white">{rep.employeeName}</span>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${statusBadgeCls(rep.status)}`}>{rep.status}</span>
                      </div>
                      <span className="text-[10px] font-bold text-brand-blue block">{rep.projectName} • {rep.hoursWorked}h</span>
                      <p className="text-[11px] text-slate-500 line-clamp-2">{rep.taskCompletedToday}</p>
                      <button
                        onClick={() => { setInspectReport(rep); setReviewFeedback(rep.feedback || ''); }}
                        className="text-[11px] font-bold text-brand-blue hover:underline cursor-pointer"
                      >
                        Inspect Full Details →
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ==================== TAB 6: ANALYTICS ==================== */}
        {activeTab === 'analytics' && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
              <div className="p-4 rounded-2xl bg-white dark:bg-[#06152F]/70 border border-black/5 dark:border-white/10">
                <span className="text-[10px] font-bold text-slate-400 uppercase">Total DPRs</span>
                <div className="text-2xl font-black text-brand-navy dark:text-white mt-1">{scopedReports.length}</div>
              </div>
              <div className="p-4 rounded-2xl bg-white dark:bg-[#06152F]/70 border border-black/5 dark:border-white/10">
                <span className="text-[10px] font-bold text-slate-400 uppercase">Cumulative Hours</span>
                <div className="text-2xl font-black text-brand-blue mt-1">{analyticsData.totalHours.toFixed(1)}h</div>
              </div>
              <div className="p-4 rounded-2xl bg-white dark:bg-[#06152F]/70 border border-black/5 dark:border-white/10">
                <span className="text-[10px] font-bold text-slate-400 uppercase">Avg Completion</span>
                <div className="text-2xl font-black text-emerald-500 mt-1">{analyticsData.avgComp}%</div>
              </div>
              <div className="p-4 rounded-2xl bg-white dark:bg-[#06152F]/70 border border-black/5 dark:border-white/10">
                <span className="text-[10px] font-bold text-slate-400 uppercase">Top Contributor</span>
                <div className="text-lg font-black text-amber-500 mt-1 truncate">{analyticsData.topPerformer}</div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* 7-Day Daily Hours Trend */}
              <div className="p-5 rounded-3xl bg-white dark:bg-[#06152F]/70 border border-black/5 dark:border-white/10 space-y-4">
                <h4 className="text-sm font-black text-brand-navy dark:text-white">7-Day Logged Hours Velocity</h4>
                <div className="space-y-2.5">
                  {analyticsData.last7Days.map(day => {
                    const pct = Math.min(100, Math.round((day.hours / Math.max(8, analyticsData.maxH || 16)) * 100));
                    return (
                      <div key={day.dateStr} className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="font-bold text-slate-500">{day.label} ({day.dateStr})</span>
                          <span className="font-mono font-bold text-brand-blue">{day.hours.toFixed(1)} hrs</span>
                        </div>
                        <div className="h-2 rounded-full bg-slate-100 dark:bg-white/5 overflow-hidden">
                          <div className="h-full bg-gradient-to-r from-brand-blue to-brand-cyan rounded-full" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Project Progress Breakdown */}
              <div className="p-5 rounded-3xl bg-white dark:bg-[#06152F]/70 border border-black/5 dark:border-white/10 space-y-4">
                <h4 className="text-sm font-black text-brand-navy dark:text-white">Project Completion Breakdown</h4>
                <div className="space-y-3">
                  {projects.map(p => {
                    const pReps = scopedReports.filter(r => r.projectName === p.name);
                    const avg = pReps.length ? Math.round(pReps.reduce((a, r) => a + (Number(r.percentageCompleted) || 0), 0) / pReps.length) : 0;
                    return (
                      <div key={p.id} className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="font-bold text-brand-navy dark:text-white">{p.name}</span>
                          <span className="font-mono font-bold text-emerald-500">{avg}% ({pReps.length} DPRs)</span>
                        </div>
                        <div className="h-2 rounded-full bg-slate-100 dark:bg-white/5 overflow-hidden">
                          <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${avg}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ==================== TAB 7: TEAM & PROJECTS (ADMIN) ==================== */}
        {activeTab === 'team' && isAdmin && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
            {/* Team Members */}
            <div className="p-5 rounded-3xl bg-white dark:bg-[#06152F]/70 border border-black/5 dark:border-white/10 space-y-4">
              <h3 className="text-base font-black text-brand-navy dark:text-white flex items-center gap-2">
                <UserPlus className="w-4 h-4 text-brand-blue" /> Team Members ({users.filter(u => u.role !== 'admin').length})
              </h3>

              <form onSubmit={handleAddMember} className="grid grid-cols-2 gap-2 pb-3 border-b border-black/5 dark:border-white/10">
                <input type="text" required placeholder="ID (e.g. EMP-060)" value={newMemId} onChange={e => setNewMemId(e.target.value)} className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-white/5 border border-black/10 dark:border-white/10 text-xs" />
                <input type="text" required placeholder="Full Name" value={newMemName} onChange={e => setNewMemName(e.target.value)} className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-white/5 border border-black/10 dark:border-white/10 text-xs" />
                <input type="email" required placeholder="Work Email" value={newMemEmail} onChange={e => setNewMemEmail(e.target.value)} className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-white/5 border border-black/10 dark:border-white/10 text-xs" />
                <input type="text" placeholder="Department" value={newMemDept} onChange={e => setNewMemDept(e.target.value)} className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-white/5 border border-black/10 dark:border-white/10 text-xs" />
                <button type="submit" className="col-span-2 py-2 rounded-xl bg-brand-blue text-white text-xs font-bold cursor-pointer">Add Team Member</button>
              </form>

              <div className="space-y-2 max-h-80 overflow-y-auto no-scrollbar">
                {users.filter(u => u.role !== 'admin').map(u => (
                  <div key={u.id} className="p-3 rounded-2xl bg-slate-50 dark:bg-white/5 border border-black/5 dark:border-white/5 flex items-center justify-between">
                    <div>
                      <span className="text-xs font-black text-brand-navy dark:text-white">{u.name}</span>
                      <span className="text-[10px] text-slate-400 block">{u.id} • {u.email} • {u.department}</span>
                    </div>
                    <button
                      onClick={async () => {
                        if (window.confirm(`Remove ${u.name}?`)) {
                          await dprPortalService.deleteTeamMember(u.id);
                          loadPortalData(true);
                        }
                      }}
                      className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Projects */}
            <div className="p-5 rounded-3xl bg-white dark:bg-[#06152F]/70 border border-black/5 dark:border-white/10 space-y-4">
              <h3 className="text-base font-black text-brand-navy dark:text-white flex items-center gap-2">
                <Briefcase className="w-4 h-4 text-brand-blue" /> Active Projects ({projects.length})
              </h3>

              <form onSubmit={handleAddProject} className="space-y-2 pb-3 border-b border-black/5 dark:border-white/10">
                <input type="text" required placeholder="Project Name" value={newProjName} onChange={e => setNewProjName(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-white/5 border border-black/10 dark:border-white/10 text-xs" />
                <input type="text" placeholder="Project Description" value={newProjDesc} onChange={e => setNewProjDesc(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-white/5 border border-black/10 dark:border-white/10 text-xs" />
                <button type="submit" className="w-full py-2 rounded-xl bg-brand-blue text-white text-xs font-bold cursor-pointer">Create Project</button>
              </form>

              <div className="space-y-2 max-h-80 overflow-y-auto no-scrollbar">
                {projects.map(p => (
                  <div key={p.id} className="p-3 rounded-2xl bg-slate-50 dark:bg-white/5 border border-black/5 dark:border-white/5 flex items-center justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <Layers className="w-3.5 h-3.5 text-brand-blue" />
                        <span className="text-xs font-black text-brand-navy dark:text-white">{p.name}</span>
                        <span className="text-[9px] px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-500 font-bold">{p.status}</span>
                      </div>
                      <span className="text-[10px] text-slate-400 block mt-0.5">{p.description || 'Enterprise Project'}</span>
                    </div>
                    <button
                      onClick={async () => {
                        if (window.confirm(`Delete project ${p.name}?`)) {
                          await dprPortalService.deleteProject(p.id);
                          loadPortalData(true);
                        }
                      }}
                      className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ==================== TAB 8: ADMIN MAIL CENTER ==================== */}
        {activeTab === 'mail' && isAdmin && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
            <form onSubmit={handleSendAdminMail} className="p-5 rounded-3xl bg-white dark:bg-[#06152F]/70 border border-black/5 dark:border-white/10 shadow-sm space-y-4">
              <div>
                <h3 className="text-base font-black text-brand-navy dark:text-white flex items-center gap-2">
                  <Mail className="w-4 h-4 text-brand-blue" />
                  <span>Admin Email Dispatch Center</span>
                </h3>
                <p className="text-xs text-slate-500">Send live emails via Nexora CORS Proxy & Resend (works on Android APK, Desktop & Web)</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Recipient Scope</label>
                  <select
                    value={mailTargetType}
                    onChange={e => setMailTargetType(e.target.value as 'individual' | 'all' | 'custom')}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-white/5 border border-black/10 dark:border-white/10 text-xs font-bold"
                  >
                    <option value="individual">Individual Team Member</option>
                    <option value="all">All Team Members</option>
                    <option value="custom">Custom Email Address</option>
                  </select>
                </div>

                {mailTargetType === 'individual' && (
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Select Member</label>
                    <select
                      value={mailTargetEmpId}
                      onChange={e => setMailTargetEmpId(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-white/5 border border-black/10 dark:border-white/10 text-xs"
                    >
                      <option value="">Choose Employee...</option>
                      {users.filter(u => (u.role || '').toLowerCase() !== 'admin').map(u => (
                        <option key={u.id} value={u.id}>{u.name} ({resolvePersonalEmail(u)})</option>
                      ))}
                    </select>
                  </div>
                )}

                {mailTargetType === 'custom' && (
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Recipient Email</label>
                    <input
                      type="email"
                      required
                      placeholder="recipient@gmail.com"
                      value={mailCustomEmail}
                      onChange={e => setMailCustomEmail(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-white/5 border border-black/10 dark:border-white/10 text-xs"
                    />
                  </div>
                )}
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Subject</label>
                <input
                  type="text"
                  required
                  value={mailSubject}
                  onChange={e => setMailSubject(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-white/5 border border-black/10 dark:border-white/10 text-xs font-bold"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Message</label>
                <textarea
                  required
                  rows={5}
                  value={mailBody}
                  onChange={e => setMailBody(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-white/5 border border-black/10 dark:border-white/10 text-xs"
                />
              </div>

              <button
                type="submit"
                disabled={isSendingMail}
                className="w-full py-3 rounded-2xl bg-brand-blue text-white text-xs font-black uppercase tracking-wider shadow-md cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <Send className="w-4 h-4" />
                <span>{isSendingMail ? 'Dispatching Email...' : 'Send Live Email'}</span>
              </button>
            </form>

            {/* Personal Email Directory */}
            <div className="p-5 rounded-3xl bg-white dark:bg-[#06152F]/70 border border-black/5 dark:border-white/10 shadow-sm space-y-3">
              <div>
                <h4 className="text-sm font-black text-brand-navy dark:text-white">Resolved Personal Email Directory</h4>
                <p className="text-xs text-slate-500">Verified Gmail targets used for automated attendance & DPR alerts</p>
              </div>
              <div className="space-y-2 max-h-96 overflow-y-auto no-scrollbar">
                {users.filter(u => (u.role || '').toLowerCase() !== 'admin').map(u => (
                  <div key={u.id} className="p-2.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-black/5 dark:border-white/5 flex items-center justify-between text-xs">
                    <div>
                      <span className="font-bold text-brand-navy dark:text-white">{u.name}</span>
                      <span className="text-[10px] text-slate-400 block">{u.id} • {u.email}</span>
                    </div>
                    <span className="text-[11px] font-mono text-brand-blue">{resolvePersonalEmail(u)}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ==================== REPORT INSPECT & REVIEW MODAL ==================== */}
        {inspectReport && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
            <div className="w-full max-w-lg p-6 rounded-3xl bg-white dark:bg-[#06152F] border border-black/10 dark:border-white/10 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-mono text-slate-400">{inspectReport.id} • {inspectReport.date}</span>
                  <h4 className="text-base font-black text-brand-navy dark:text-white">{inspectReport.employeeName} — {inspectReport.projectName}</h4>
                </div>
                <button onClick={() => setInspectReport(null)} className="p-1.5 rounded-xl bg-slate-100 dark:bg-white/10 text-slate-500 cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-3 gap-2 text-xs p-3 rounded-2xl bg-slate-50 dark:bg-white/5">
                <div><span className="text-[10px] text-slate-400 block">Hours</span><span className="font-bold">{inspectReport.hoursWorked}h</span></div>
                <div><span className="text-[10px] text-slate-400 block">Completion</span><span className="font-bold text-brand-blue">{inspectReport.percentageCompleted}%</span></div>
                <div><span className="text-[10px] text-slate-400 block">Status</span><span className="font-bold">{inspectReport.status}</span></div>
              </div>

              <div className="space-y-2 text-xs">
                <div><span className="font-bold text-slate-400 uppercase text-[10px] block">Module / Task Assigned</span><p className="text-brand-navy dark:text-white">{inspectReport.moduleName || 'General'} — {inspectReport.taskAssigned || 'Sprint Roadmap'}</p></div>
                <div><span className="font-bold text-slate-400 uppercase text-[10px] block">Tasks Completed Today</span><p className="text-slate-700 dark:text-slate-200 whitespace-pre-wrap">{inspectReport.taskCompletedToday}</p></div>
                <div><span className="font-bold text-slate-400 uppercase text-[10px] block">Challenges Faced</span><p className="text-slate-600 dark:text-slate-300">{inspectReport.challengesFaced || 'None'}</p></div>
                <div><span className="font-bold text-slate-400 uppercase text-[10px] block">Tomorrow's Plan</span><p className="text-slate-600 dark:text-slate-300">{inspectReport.tomorrowPlan || 'Continue roadmap'}</p></div>
              </div>

              {isAdmin && (
                <div className="pt-3 border-t border-black/10 dark:border-white/10 space-y-2.5">
                  <label className="text-[10px] font-bold text-slate-400 uppercase block">Admin Review Feedback</label>
                  <input
                    type="text"
                    placeholder="Optional feedback for employee..."
                    value={reviewFeedback}
                    onChange={e => setReviewFeedback(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-white/5 border border-black/10 dark:border-white/10 text-xs"
                  />
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleReviewReport(inspectReport, 'Approved', reviewFeedback || 'Approved.')}
                      className="flex-1 py-2.5 rounded-xl bg-emerald-500 text-white text-xs font-bold cursor-pointer"
                    >
                      Approve Report
                    </button>
                    <button
                      onClick={() => handleReviewReport(inspectReport, 'Rejected', reviewFeedback || 'Please revise and resubmit.')}
                      className="flex-1 py-2.5 rounded-xl bg-rose-500 text-white text-xs font-bold cursor-pointer"
                    >
                      Reject Report
                    </button>
                  </div>
                </div>
              )}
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
