
export type UserRole = 'student' | 'admin' | null;

export interface WorkLog {
  id: string;
  studentId: string; // เพิ่มรหัสประจำตัวในบันทึก
  studentName: string;
  date: string;
  checkInTime: string;
  checkOutTime: string;
  hours: number;
  title: string;
  description: string;
  category: string;
  status: 'pending' | 'approved' | 'rejected' | 'needs_correction';
  comment?: string;
  imageUrl?: string;
  satisfaction?: number;
}

export interface UserAccount {
  id: string;
  username: string; // ใช้รหัสประจำตัวเป็น username
  password: string;
  fullName: string;
  department: string;
  universityName: string;
  room?: string; // เพิ่มฟิลด์ห้อง/กลุ่มเรียน
  advisorName?: string; 
  role: 'student' | 'admin';
  phoneNumber?: string; // เพิ่มเบอร์โทรศัพท์
  email?: string; // เพิ่มอีเมล
}

export interface InternshipInfo {
  companyName: string;
  position: string;
  studentName?: string;
  studentId?: string;
  department?: string;
  supervisorName: string;
  startDate: string;
  endDate: string;
  targetHours: number;
  webhookUrl?: string;
  sheetUrl?: string; 
  studentSheetUrl?: string;
  universityName?: string;
  logoUrl?: string;
  phoneNumber?: string; // เพิ่มเบอร์โทรศัพท์
  email?: string; // เพิ่มอีเมล
}

export interface SkillAnalysis {
  skillName: string;
  level: 'Basic' | 'Intermediate' | 'Advanced';
  description: string;
}

export interface AIReport {
  summary: string;
  skills: SkillAnalysis[];
  suggestions: string;
}

export type View = 'dashboard' | 'logs' | 'history' | 'settings' | 'admin';
