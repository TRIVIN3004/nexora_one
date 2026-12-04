// ============================================================================
// NEXORA ONE - DAILY PROGRESS REPORT (DPR) PORTAL SERVICE
// Developed by Trivin (Chief Architect & Lead Developer)
// Connects directly to Supabase DPR cloud database (`dprSupabase`)
// matching the exact schema of the standalone DPR Web Application.
// ============================================================================

import { dprSupabase } from './supabaseClients';
import { getLocalDateString } from './dprAttendanceService';
import type { AttendanceRecord, DprAuthUser } from './dprAttendanceService';
import { dispatchResendEmail, resolvePersonalEmail } from './emailService';

export interface DprReportRecord {
  id: string;
  date: string;
  employeeName: string;
  employeeId: string;
  employeeEmail: string;
  projectName: string;
  moduleName?: string;
  taskAssigned?: string;
  taskCompletedToday: string;
  workStatus: 'In Progress' | 'Completed' | 'Blocked' | 'Not Started' | string;
  hoursWorked: number;
  percentageCompleted: number;
  challengesFaced?: string;
  tomorrowPlan?: string;
  status: 'Pending' | 'Approved' | 'Rejected' | string;
  feedback?: string;
  approvedBy?: string;
  approvedAt?: string;
}

export interface DprProjectRecord {
  id: string;
  name: string;
  status: string;
  lead?: string;
  description?: string;
}

export interface DprAnnouncementRecord {
  id?: string | number;
  title: string;
  content: string;
  date: string;
  sender: string;
}

export interface DprLeaveApplication {
  id: string;
  employeeId: string;
  employeeName: string;
  department: string;
  role: string;
  leaveType: string;
  startDate: string;
  endDate: string;
  totalDays: number;
  reason: string;
  emergencyContact?: string;
  handoverTo?: string;
  status: 'Pending' | 'Approved' | 'Rejected' | 'Cancelled' | string;
  adminRemarks?: string;
  appliedAt: string;
  reviewedBy?: string | null;
  reviewedAt?: string | null;
}

const CACHE_KEY = 'nexora_dpr_portal_full_cache';

const calculateLeaveDays = (startDate: string, endDate: string, leaveType: string): number => {
  if (!startDate || !endDate) return 1;
  if (leaveType === 'Half Day') return 0.5;
  const start = new Date(startDate);
  const end = new Date(endDate);
  let days = 0;
  const cur = new Date(start);
  while (cur <= end) {
    if (cur.getDay() !== 0) days++;
    cur.setDate(cur.getDate() + 1);
  }
  return Math.max(1, days);
};

export const dprPortalService = {
  /**
   * Fetch all DPR ecosystem tables concurrently from Supabase with local cache fallback
   */
  async fetchAllData(): Promise<{
    users: DprAuthUser[];
    projects: DprProjectRecord[];
    reports: DprReportRecord[];
    announcements: DprAnnouncementRecord[];
    attendance: AttendanceRecord[];
    leaves: DprLeaveApplication[];
    fromCloud: boolean;
  }> {
    try {
      const [usersRes, projectsRes, reportsRes, annRes, attRes, leavesRes] = await Promise.all([
        dprSupabase.from('users').select('id, name, email, role, department, assignedProjects, phone, avatar').order('id', { ascending: true }).limit(100),
        dprSupabase.from('projects').select('id, name, status, lead, description').order('id', { ascending: true }).limit(50),
        dprSupabase.from('reports').select('id, date, employeeName, employeeId, employeeEmail, projectName, moduleName, taskAssigned, taskCompletedToday, workStatus, hoursWorked, percentageCompleted, challengesFaced, tomorrowPlan, status, feedback, approvedBy, approvedAt').order('date', { ascending: false }).order('id', { ascending: false }).limit(150),
        dprSupabase.from('announcements').select('id, title, content, date, sender').order('date', { ascending: false }).limit(30),
        dprSupabase.from('attendance').select('*').order('date', { ascending: false }).limit(200),
        dprSupabase.from('leave_applications').select('*').order('appliedAt', { ascending: false }).limit(100)
      ]);

      const hasCoreError = usersRes.error && reportsRes.error;
      if (!hasCoreError) {
        const result = {
          users: (usersRes.data || []) as DprAuthUser[],
          projects: (projectsRes.data || []) as DprProjectRecord[],
          reports: (reportsRes.data || []) as DprReportRecord[],
          announcements: (annRes.data || []) as DprAnnouncementRecord[],
          attendance: (attRes.data || []) as AttendanceRecord[],
          leaves: ((leavesRes.data || []) as DprLeaveApplication[]).filter(l => !l.id?.startsWith('LV-SAMPLE')),
          fromCloud: true
        };
        try {
          localStorage.setItem(CACHE_KEY, JSON.stringify(result));
        } catch {}
        return result;
      }
    } catch (e) {
      console.warn('DPR cloud fetch failed, falling back to cache:', e);
    }

    try {
      const cached = localStorage.getItem(CACHE_KEY);
      if (cached) {
        return { ...JSON.parse(cached), fromCloud: false };
      }
    } catch {}

    return {
      users: [],
      projects: [],
      reports: [],
      announcements: [],
      attendance: [],
      leaves: [],
      fromCloud: false
    };
  },

  /**
   * Submit a new Daily Progress Report (Pending Admin Review)
   */
  async submitDailyReport(payload: Omit<DprReportRecord, 'id' | 'date' | 'status' | 'feedback' | 'approvedBy' | 'approvedAt'>): Promise<{ success: boolean; report?: DprReportRecord; error?: string }> {
    try {
      const newReportId = `REP-${Math.floor(1000 + Math.random() * 9000)}`;
      const todayStr = getLocalDateString();
      const newReport: DprReportRecord = {
        id: newReportId,
        date: todayStr,
        status: 'Pending',
        feedback: '',
        approvedBy: '',
        approvedAt: '',
        ...payload
      };

      const { error: repErr } = await dprSupabase.from('reports').insert(newReport);
      if (repErr) throw repErr;

      // Best-effort admin notification
      dprSupabase.from('notifications').insert({
        id: `NOT-${Math.floor(10000 + Math.random() * 90000)}`,
        userId: 'EMP-001',
        type: 'submission',
        title: 'New Report Submitted',
        message: `${payload.employeeName} submitted a DPR for project [${payload.projectName}].`,
        date: new Date().toISOString(),
        read: false
      }).then(() => {}, () => {});

      return { success: true, report: newReport };
    } catch (err: any) {
      return { success: false, error: err.message || 'Failed to submit DPR' };
    }
  },

  /**
   * Update today's Pending Daily Progress Report
   */
  async updateDailyReport(reportId: string, payload: Partial<DprReportRecord>): Promise<{ success: boolean; report?: DprReportRecord; error?: string }> {
    try {
      const { data: existing, error: fetchErr } = await dprSupabase
        .from('reports')
        .select('status')
        .eq('id', reportId)
        .single();

      if (fetchErr || !existing) {
        return { success: false, error: 'Report not found.' };
      }
      if (existing.status !== 'Pending') {
        return { success: false, error: 'Reviewed reports cannot be edited.' };
      }

      const { data, error } = await dprSupabase
        .from('reports')
        .update(payload)
        .eq('id', reportId)
        .select()
        .single();

      if (error) throw error;
      return { success: true, report: data as DprReportRecord };
    } catch (err: any) {
      return { success: false, error: err.message || 'Failed to update DPR' };
    }
  },

  /**
   * Admin: Approve or Reject a DPR and notify the employee
   */
  async reviewReportStatus(
    report: DprReportRecord,
    status: 'Approved' | 'Rejected',
    feedback: string,
    adminName: string
  ): Promise<{ success: boolean; report?: DprReportRecord; error?: string }> {
    try {
      const todayStr = getLocalDateString();
      const updatedFields = {
        status,
        feedback,
        approvedBy: adminName,
        approvedAt: todayStr
      };

      const { data, error } = await dprSupabase
        .from('reports')
        .update(updatedFields)
        .eq('id', report.id)
        .select()
        .single();

      if (error || !data) throw error || new Error('Failed to update report status');

      // Insert notification for the employee
      dprSupabase.from('notifications').insert({
        id: `NOT-${Math.floor(10000 + Math.random() * 90000)}`,
        userId: report.employeeId,
        type: 'status_update',
        title: status === 'Approved' ? 'Report Approved' : 'Report Rejected',
        message: `${adminName} reviewed your report for [${report.projectName}]. Status: ${status}.${feedback ? ` Feedback: "${feedback}"` : ''}`,
        date: new Date().toISOString(),
        read: false
      }).then(() => {}, () => {});

      // Dispatch Resend email notification
      const personalEmail = resolvePersonalEmail({ id: report.employeeId, email: report.employeeEmail, name: report.employeeName });
      if (personalEmail) {
        const badgeBg = status === 'Approved' ? '#10b981' : '#ef4444';
        dispatchResendEmail({
          to: personalEmail,
          subject: `Nexora DPR Status: ${report.projectName} [${status}]`,
          html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden;">
              <div style="background: #06152F; color: #ffffff; padding: 20px 24px;">
                <h2 style="margin: 0; font-size: 18px;">Nexora DPR Review Update</h2>
              </div>
              <div style="padding: 24px; background: #ffffff; color: #1e293b;">
                <p>Hello <strong>${report.employeeName}</strong>,</p>
                <p>Your Daily Progress Report for <strong>${report.projectName}</strong> (${report.date}) has been reviewed by <strong>${adminName}</strong>.</p>
                <div style="margin: 16px 0; padding: 14px; border-radius: 8px; background: #f8fafc; border-left: 4px solid ${badgeBg};">
                  <div style="font-weight: bold; color: ${badgeBg};">Status: ${status}</div>
                  ${feedback ? `<div style="margin-top: 6px; font-size: 13px; color: #475569;">Feedback: "${feedback}"</div>` : ''}
                </div>
                <p style="font-size: 12px; color: #64748b; margin-top: 20px;">Sent via Nexora One Unified Platform • Developed by Trivin</p>
              </div>
            </div>
          `
        }).catch(() => {});
      }

      return { success: true, report: data as DprReportRecord };
    } catch (err: any) {
      return { success: false, error: err.message || 'Review failed' };
    }
  },

  /**
   * Delete a report
   */
  async deleteReport(reportId: string): Promise<{ success: boolean; error?: string }> {
    try {
      const { error } = await dprSupabase.from('reports').delete().eq('id', reportId);
      if (error) throw error;
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  },

  /**
   * Admin: Post Company Announcement
   */
  async postAnnouncement(title: string, content: string, senderName: string): Promise<{ success: boolean; error?: string }> {
    try {
      const newAnn = {
        title,
        content,
        date: getLocalDateString(),
        sender: senderName
      };
      const { error } = await dprSupabase.from('announcements').insert(newAnn);
      if (error) throw error;
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  },

  /**
   * Admin: Add / Delete Project
   */
  async addProject(name: string, description: string, lead?: string): Promise<{ success: boolean; error?: string }> {
    try {
      const { error } = await dprSupabase.from('projects').insert({
        id: `PROJ-${Math.floor(10 + Math.random() * 90)}`,
        name,
        description,
        lead: lead || 'Trivin',
        status: 'Active'
      });
      if (error) throw error;
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  },

  async deleteProject(projectId: string): Promise<{ success: boolean; error?: string }> {
    try {
      const { error } = await dprSupabase.from('projects').delete().eq('id', projectId);
      if (error) throw error;
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  },

  /**
   * Admin: Add / Delete Team Member
   */
  async addTeamMember(member: { id: string; name: string; email: string; department: string; phone?: string; assignedProjects: string[] }): Promise<{ success: boolean; error?: string }> {
    try {
      const { error } = await dprSupabase.from('users').insert({
        id: member.id,
        name: member.name,
        email: member.email,
        password: '123456',
        mustChangePassword: true,
        role: 'member',
        department: member.department || 'Engineering',
        phone: member.phone || '',
        assignedProjects: member.assignedProjects.length > 0 ? member.assignedProjects : ['Nexora One']
      });
      if (error) throw error;
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  },

  async deleteTeamMember(memberId: string): Promise<{ success: boolean; error?: string }> {
    try {
      const { error } = await dprSupabase.from('users').delete().eq('id', memberId);
      if (error) throw error;
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  },

  /**
   * Apply for Leave
   */
  async applyForLeave(payload: {
    employeeId: string;
    employeeName: string;
    department: string;
    role: string;
    leaveType: string;
    startDate: string;
    endDate: string;
    reason: string;
    emergencyContact?: string;
    handoverTo?: string;
  }): Promise<{ success: boolean; error?: string }> {
    try {
      const totalDays = calculateLeaveDays(payload.startDate, payload.endDate, payload.leaveType);
      const applicationId = `LV-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;
      const newApp: DprLeaveApplication = {
        id: applicationId,
        ...payload,
        totalDays,
        status: 'Pending',
        adminRemarks: '',
        appliedAt: new Date().toISOString(),
        reviewedBy: null,
        reviewedAt: null
      };

      const { error } = await dprSupabase.from('leave_applications').upsert(newApp);
      if (error) throw error;
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  },

  /**
   * Admin: Approve or Reject Leave Application
   */
  async reviewLeaveApplication(
    app: DprLeaveApplication,
    status: 'Approved' | 'Rejected',
    adminRemarks: string,
    adminName: string
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const { error } = await dprSupabase
        .from('leave_applications')
        .update({
          status,
          adminRemarks,
          reviewedBy: adminName,
          reviewedAt: new Date().toISOString()
        })
        .eq('id', app.id);

      if (error) throw error;

      // If approved, sync Leave records into attendance table
      if (status === 'Approved') {
        const start = new Date(app.startDate);
        const end = new Date(app.endDate);
        const cur = new Date(start);
        while (cur <= end) {
          if (cur.getDay() !== 0) {
            const dateStr = getLocalDateString(cur);
            await dprSupabase.from('attendance').upsert({
              id: `ATT-${dateStr}-${app.employeeId}`,
              employeeId: app.employeeId,
              employeeName: app.employeeName,
              department: app.department || 'Engineering',
              project: 'Approved Leave',
              role: app.role || 'member',
              date: dateStr,
              checkInTime: '',
              checkOutTime: '',
              status: 'Leave',
              remarks: `${app.leaveType}: ${app.reason}`,
              markedBy: adminName
            });
          }
          cur.setDate(cur.getDate() + 1);
        }
      }

      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  },

  /**
   * Admin: Mark or update attendance for any team member
   */
  async adminMarkAttendance(
    employee: DprAuthUser,
    date: string,
    status: 'Present' | 'Absent' | 'Leave',
    checkInTime: string,
    checkOutTime: string,
    remarks: string,
    adminName: string
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const recordId = `ATT-${date}-${employee.id}`;
      const payload = {
        id: recordId,
        employeeId: employee.id,
        employeeName: employee.name,
        department: employee.department || 'Engineering',
        project: (employee.assignedProjects && employee.assignedProjects[0]) || 'Nexora One',
        role: employee.role || 'member',
        date,
        checkInTime: status === 'Present' ? (checkInTime || '09:00') : '',
        checkOutTime: status === 'Present' ? (checkOutTime || '') : '',
        status,
        remarks: remarks || `Marked ${status} by ${adminName}`,
        markedBy: adminName,
        updatedAt: new Date().toISOString()
      };

      const { error } = await dprSupabase.from('attendance').upsert(payload);
      if (error) throw error;
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message || 'Failed to update attendance' };
    }
  }
};
