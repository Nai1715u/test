
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { WorkLog, InternshipInfo, View, UserRole, UserAccount } from './types';
import { 
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, BarChart, Bar
} from 'recharts';
import { GoogleGenAI } from "@google/genai";

// ลิงก์ Webhook สำหรับส่งข้อมูลไปยัง Google Sheets
const SYSTEM_WEBHOOK_URL = "https://script.google.com/macros/s/AKfycbylzV2ysHfX7o_UW3ll_IVi49EJzhvYspOP89lDPuSWab2vaKaDar8MiJ4IqAmoflpW5Q/exec";

const DEPARTMENTS = [
  "เทคโนโลยีสารสนเทศ (Information Technology)",
  "คอมพิวเตอร์ธุรกิจ (Business Computer)",
  "เทคนิคคอมพิวเตอร์ (Computer Technique)",
  "ไฟฟ้ากำลัง (Electrical Power)",
  "อิเล็กทรอนิกส์ (Electronics)",
  "การบัญชี (Accounting)",
  "การตลาด (Marketing)",
  "ช่างยนต์ (Automotive)",
  "เทคนิคการผลิต (Production Technique)",
  "ช่างก่อสร้าง (Construction)",
  "สถาปัตยกรรม (Architecture)",
  "ช่างเชื่อมโลหะ (Welding)",
  "อาหารและโภชนาการ (Food and Nutrition)",
  "คหกรรมศาสตร์ (Home Economics)",
  "วิจิตรศิลป์ (Fine Arts)",
  "การโรงแรม (Hotel Management)",
  "การจัดการโลจิสติกส์ (Logistics)",
  "การจัดการธุรกิจค้าปลีก (Retail Management)",
  "มัลติมีเดีย (Multimedia)"
];

const STUDENT_ROOMS = [
  "ปวช.1/1", "ปวช.1/2", "ปวช.1/3",
  "ปวช.2/1", "ปวช.2/2", "ปวช.2/3",
  "ปวช.3/1", "ปวช.3/2", "ปวช.3/3",
  "ปวส.1/1", "ปวส.1/2", "ปวส.1/3",
  "ปวส.2/1", "ปวส.2/2", "ปวส.2/3",
  "ปริญญาตรี ปี 1", "ปริญญาตรี ปี 2", "ปริญญาตรี ปี 3", "ปริญญาตรี ปี 4"
];

const ADMIN_RESPONSIBLE_YEARS = [
  "ปวช. 1 (ชั้นปีที่ 1)",
  "ปวช. 2 (ชั้นปีที่ 2)",
  "ปวช. 3 (ชั้นปีที่ 3)",
  "ปวส. 1 (ชั้นปีที่ 1)",
  "ปวส. 2 (ชั้นปีที่ 2)",
  "ปริญญาตรี (ปี 1-4)",
  "ผู้ดูแลระบบทั้งหมด (Admin Root/หัวหน้างาน)"
];

const UNIVERSITIES = [
  "วิทยาลัยเทคนิค",
  "วิทยาลัยอาชีวศึกษา",
  "วิทยาลัยการอาชีพ",
  "วิทยาลัยเทคโนโลยี",
  "มหาวิทยาลัยเทคโนโลยีราชมงคล",
  "มหาวิทยาลัยราชภัฏ",
  "มหาวิทยาลัยเทคโนโลยีพระจอมเกล้า",
  "สถาบันการอาชีวศึกษา"
];

const CATEGORIES = [
  "การพัฒนาโปรแกรม (Coding)",
  "การออกแบบ (Design/UI/UX)",
  "งานด้านเอกสาร (Document)",
  "ประชุม/วางแผน (Meeting)",
  "อื่นๆ (Other)"
];

const moodEmojis = ['😡', '🙁', '😐', '🙂', '😄'];

const App: React.FC = () => {
  const [role, setRole] = useState<UserRole>(null);
  const [isDarkMode, setIsDarkMode] = useState<boolean>(false);
  const [isRegistering, setIsRegistering] = useState<boolean>(false);
  const [loginMode, setLoginMode] = useState<'student' | 'admin'>('student');
  
  const [accounts, setAccounts] = useState<UserAccount[]>([]);
  const [logs, setLogs] = useState<WorkLog[]>([]);
  const [info, setInfo] = useState<InternshipInfo>({
    companyName: '',
    position: '',
    studentName: '',
    studentId: '',
    department: '',
    supervisorName: '',
    startDate: new Date().toISOString().split('T')[0],
    endDate: '',
    targetHours: 480,
    webhookUrl: SYSTEM_WEBHOOK_URL,
    universityName: '',
    phoneNumber: '',
    email: '',
  });

  const [usernameInput, setUsernameInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [loginError, setLoginError] = useState('');

  const [regFullName, setRegFullName] = useState('');
  const [regDepartment, setRegDepartment] = useState('');
  const [regId, setRegId] = useState('');
  const [regUniversity, setRegUniversity] = useState('');
  const [regRoom, setRegRoom] = useState(''); 
  const [regResponsibleYear, setRegResponsibleYear] = useState(''); 
  const [regAdvisorName, setRegAdvisorName] = useState(''); 
  const [regPassword, setRegPassword] = useState('');
  const [regPhone, setRegPhone] = useState(''); 
  const [regEmail, setRegEmail] = useState(''); 
  const [regRole, setRegRole] = useState<'student' | 'admin'>('student');
  const [regError, setRegError] = useState('');

  const [view, setView] = useState<View>('dashboard');
  const [logSearchTerm, setLogSearchTerm] = useState('');
  const [logCategoryFilter, setLogCategoryFilter] = useState('ทั้งหมด');
  const [isAddingLog, setIsAddingLog] = useState(false);
  const [editingLogId, setEditingLogId] = useState<string | null>(null); 
  const [selectedLogForDetail, setSelectedLogForDetail] = useState<WorkLog | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState(false);

  const [aiInsight, setAiInsight] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [reportDraft, setReportDraft] = useState<string | null>(null);
  const [isGeneratingReport, setIsGeneratingReport] = useState(false);

  const [selectedDept, setSelectedDept] = useState<string>('ทั้งหมด');
  const [selectedRoomFilter, setSelectedRoomFilter] = useState<string>('ทั้งหมด');
  const [adminSearchStudent, setAdminSearchStudent] = useState<string>('');
  const [activeStudent, setActiveStudent] = useState<UserAccount | null>(null);
  const [adminTab, setAdminTab] = useState<'approvals' | 'students' | 'admins'>('approvals');
  const [showAddCoAdminModal, setShowAddCoAdminModal] = useState(false);

  const [newLog, setNewLog] = useState<Partial<WorkLog>>({
    date: new Date().toISOString().split('T')[0],
    checkInTime: '08:00',
    checkOutTime: '17:00',
    category: 'การพัฒนาโปรแกรม (Coding)',
    imageUrl: '',
    satisfaction: 3,
    title: '',
    description: ''
  });

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const savedLogs = localStorage.getItem('intern_logs');
    const savedInfo = localStorage.getItem('intern_info');
    const savedRole = localStorage.getItem('intern_role') as UserRole;
    const savedDarkMode = localStorage.getItem('intern_darkmode');
    const savedAccounts = localStorage.getItem('intern_accounts');
    
    if (savedAccounts) setAccounts(JSON.parse(savedAccounts));
    if (savedLogs) setLogs(JSON.parse(savedLogs));
    if (savedInfo) setInfo(JSON.parse(savedInfo));
    if (savedDarkMode) setIsDarkMode(JSON.parse(savedDarkMode));
    
    if (savedRole) {
      setRole(savedRole);
      setView(savedRole === 'admin' ? 'admin' : 'dashboard');
    }
  }, []);

  useEffect(() => {
    localStorage.setItem('intern_logs', JSON.stringify(logs));
    localStorage.setItem('intern_info', JSON.stringify(info));
    localStorage.setItem('intern_darkmode', JSON.stringify(isDarkMode));
    localStorage.setItem('intern_accounts', JSON.stringify(accounts));
    if (role) localStorage.setItem('intern_role', role);

    if (isDarkMode) document.documentElement.classList.add('dark');
    else document.documentElement.classList.remove('dark');
  }, [logs, info, role, isDarkMode, accounts]);

  const handleLogin = (selectedRole: 'student' | 'admin') => {
    setLoginError('');
    if (!usernameInput.trim() || !passwordInput.trim()) return setLoginError('กรุณากรอกข้อมูลให้ครบ');
    
    const account = accounts.find(a => a.username === usernameInput && a.password === passwordInput && a.role === selectedRole);
    if (account) {
      setRole(account.role);
      const studentInfo = {
        ...info,
        studentName: account.fullName,
        studentId: account.username,
        department: account.department,
        universityName: account.universityName,
        supervisorName: account.advisorName || '',
        phoneNumber: account.phoneNumber || '',
        email: account.email || '',
      };
      setInfo(studentInfo);
      setView(account.role === 'admin' ? 'admin' : 'dashboard');
    } else if (usernameInput === 'admin' && passwordInput === 'admin' && selectedRole === 'admin') {
      setRole('admin'); setView('admin');
    } else {
      setLoginError('ไอดีหรือรหัสผ่านไม่ถูกต้อง');
    }
  };

  const handleRegister = (customRole?: 'student' | 'admin') => {
    setRegError('');
    const targetRole = customRole || regRole;
    if (!regFullName || !regId || !regPassword || !regUniversity || !regDepartment) return setRegError('กรุณากรอกข้อมูลพื้นฐานให้ครบ');
    if (targetRole === 'student' && !regRoom) return setRegError('กรุณาเลือกห้องเรียน');
    if (targetRole === 'admin' && !regResponsibleYear) return setRegError('กรุณาเลือกสายชั้นที่รับผิดชอบ');
    if (accounts.some(a => a.username === regId)) return setRegError('รหัสนี้ถูกใช้งานแล้ว');

    const newAcc: UserAccount = {
      id: Date.now().toString(),
      username: regId, password: regPassword,
      fullName: regFullName, department: regDepartment,
      universityName: regUniversity, 
      room: targetRole === 'student' ? regRoom : regResponsibleYear,
      advisorName: regAdvisorName, role: targetRole,
      phoneNumber: regPhone, email: regEmail
    };
    setAccounts([...accounts, newAcc]);
    setSaveFeedback(true);
    setTimeout(() => { 
      setIsRegistering(false); 
      setShowAddCoAdminModal(false);
      setSaveFeedback(false); 
      resetRegForm();
    }, 1500);
  };

  const resetRegForm = () => {
    setRegFullName(''); setRegId(''); setRegPassword(''); setRegUniversity(''); setRegDepartment('');
    setRegRoom(''); setRegResponsibleYear(''); setRegAdvisorName(''); setRegPhone(''); setRegEmail('');
  };

  const handleLogout = () => {
    setRole(null);
    setActiveStudent(null);
    localStorage.removeItem('intern_role');
  };

  const handleAddLog = async () => {
    if (!newLog.title?.trim()) return;
    setIsSubmitting(true);
    
    const start = newLog.checkInTime?.split(':').map(Number) || [8, 0];
    const end = newLog.checkOutTime?.split(':').map(Number) || [17, 0];
    let durationHours = (end[0] + end[1]/60) - (start[0] + start[1]/60);
    if (durationHours > 5) durationHours -= 1; // Auto lunch break

    const log: WorkLog = {
      id: editingLogId || `${info.studentId}-${Date.now()}`,
      studentId: info.studentId || '',
      studentName: info.studentName || '',
      date: newLog.date || '',
      checkInTime: newLog.checkInTime || '',
      checkOutTime: newLog.checkOutTime || '',
      hours: Math.max(0, Number(durationHours.toFixed(1))),
      title: newLog.title || '',
      description: newLog.description || '',
      category: newLog.category || 'อื่นๆ',
      status: editingLogId ? 'pending' : 'pending', // Resubmitting sets it back to pending
      imageUrl: newLog.imageUrl,
      satisfaction: newLog.satisfaction
    };

    const updated = editingLogId 
      ? logs.map(l => l.id === editingLogId ? log : l) 
      : [log, ...logs];
    
    setLogs(updated);
    setIsAddingLog(false);
    setEditingLogId(null);
    setIsSubmitting(false);
  };

  const handleEditLog = (log: WorkLog) => {
    setEditingLogId(log.id);
    setNewLog({
      date: log.date,
      checkInTime: log.checkInTime,
      checkOutTime: log.checkOutTime,
      title: log.title,
      description: log.description,
      category: log.category,
      imageUrl: log.imageUrl,
      satisfaction: log.satisfaction
    });
    setSelectedLogForDetail(null);
    setIsAddingLog(true);
  };

  const handleDeleteLog = (id: string) => {
    if (window.confirm('คุณต้องการลบบันทึกนี้ใช่หรือไม่?')) {
      setLogs(logs.filter(l => l.id !== id));
      setSelectedLogForDetail(null);
    }
  };

  const handleSaveInfo = () => {
    const updatedAccounts = accounts.map(a => 
      a.username === info.studentId ? { 
        ...a, 
        fullName: info.studentName || a.fullName, 
        department: info.department || a.department, 
        universityName: info.universityName || a.universityName,
        phoneNumber: info.phoneNumber || a.phoneNumber,
        email: info.email || a.email,
        advisorName: info.supervisorName || a.advisorName
      } : a
    );
    setAccounts(updatedAccounts);
    setSaveFeedback(true);
    setTimeout(() => setSaveFeedback(false), 2000);
  };

  const getAIAnalysis = async (log: WorkLog) => {
    setIsAnalyzing(true);
    setAiInsight(null);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: `วิเคราะห์ทักษะและสรุปผลการเรียนรู้จากบันทึกปฏิบัติงานนี้:
        หัวข้อ: ${log.title}
        รายละเอียด: ${log.description}
        หมวดหมู่: ${log.category}`,
        config: { systemInstruction: "วิเคราะห์แบบมืออาชีพ สรุปเป็นข้อๆ กระชับ เน้นทักษะที่ได้รับ" }
      });
      setAiInsight(response.text || "ไม่สามารถวิเคราะห์ได้");
    } catch (error) { setAiInsight("Error analyzing data."); }
    finally { setIsAnalyzing(false); }
  };

  const generateFullReport = async () => {
    setIsGeneratingReport(true);
    setReportDraft(null);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const approvedLogs = logs.filter(l => l.studentId === info.studentId && l.status === 'approved');
      const logSummary = approvedLogs.map(l => `- ${l.date}: ${l.title}`).join('\n');
      
      const response = await ai.models.generateContent({
        model: 'gemini-3-pro-preview',
        contents: `เขียนร่างรายงานสรุปผลการฝึกงานฉบับสมบูรณ์สำหรับ:
        ชื่อ: ${info.studentName}
        สถาบัน: ${info.universityName}
        แผนก: ${info.department}
        ตำแหน่งที่ฝึก: ${info.position}
        รายการงานที่ทำ:
        ${logSummary}`,
        config: { systemInstruction: "เขียนด้วยภาษาราชการที่เป็นทางการ สมบูรณ์แบบ แบ่งเป็นหัวข้อหลัก วัตถุประสงค์ งานที่ทำ ทักษะที่ได้ ปัญหาและข้อเสนอแนะ" }
      });
      setReportDraft(response.text || "สร้างร่างรายงานไม่สำเร็จ");
    } catch (error) { setReportDraft("เกิดข้อผิดพลาดในการเชื่อมต่อ AI"); }
    finally { setIsGeneratingReport(false); }
  };

  const currentUserLogs = useMemo(() => {
    let filtered = logs.filter(l => l.studentId === info.studentId);
    if (logCategoryFilter !== 'ทั้งหมด') filtered = filtered.filter(l => l.category === logCategoryFilter);
    if (logSearchTerm.trim()) {
      const term = logSearchTerm.toLowerCase();
      filtered = filtered.filter(l => l.title.toLowerCase().includes(term) || l.description.toLowerCase().includes(term));
    }
    return filtered.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [logs, info.studentId, logSearchTerm, logCategoryFilter]);

  const filteredStudents = useMemo(() => {
    let list = accounts.filter(a => a.role === 'student');
    if (selectedDept !== 'ทั้งหมด') list = list.filter(a => a.department === selectedDept);
    if (selectedRoomFilter !== 'ทั้งหมด') list = list.filter(a => a.room === selectedRoomFilter);
    if (adminSearchStudent.trim()) {
      const term = adminSearchStudent.toLowerCase();
      list = list.filter(a => a.fullName.toLowerCase().includes(term) || a.username.includes(term));
    }
    return list;
  }, [accounts, selectedDept, selectedRoomFilter, adminSearchStudent]);

  const logsStats = useMemo(() => {
    const current = logs.filter(l => l.studentId === info.studentId);
    return {
      total: current.length,
      approved: current.filter(l => l.status === 'approved').reduce((sum, l) => sum + l.hours, 0),
      pending: current.filter(l => l.status === 'pending').reduce((sum, l) => sum + l.hours, 0),
      categoryStats: CATEGORIES.map(cat => ({
        name: cat,
        hours: current.filter(l => l.category === cat).reduce((sum, l) => sum + l.hours, 0)
      }))
    };
  }, [logs, info.studentId]);

  const progressPercent = Math.min(Math.round((logsStats.approved / (info.targetHours || 480)) * 100), 100);
  const bentoClass = "bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/50 shadow-sm rounded-[2rem] md:rounded-[3rem]";

  if (!role) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-4">
        <div className="w-full max-w-md space-y-8 animate-in fade-in duration-700">
          <div className="text-center">
             <div className="w-20 h-20 bg-indigo-600 rounded-3xl flex items-center justify-center text-white shadow-2xl mx-auto mb-6 transform rotate-3"><i className="fas fa-terminal text-3xl"></i></div>
             <h1 className="text-4xl font-black text-slate-900 dark:text-white tracking-tighter">InternTrack AI</h1>
             <p className="text-[10px] text-indigo-500 font-bold uppercase tracking-widest mt-2">University Pro Connect</p>
          </div>

          {!isRegistering ? (
            <div className="bg-white dark:bg-slate-900 p-8 rounded-[3rem] shadow-2xl border dark:border-slate-800 space-y-6">
               <div className="flex bg-slate-100 dark:bg-slate-800 p-1 rounded-2xl">
                  <button onClick={() => setLoginMode('student')} className={`flex-1 py-3 rounded-xl text-[11px] font-black uppercase transition-all ${loginMode === 'student' ? 'bg-white dark:bg-slate-700 shadow-sm text-indigo-600' : 'text-slate-400'}`}>นักศึกษา</button>
                  <button onClick={() => setLoginMode('admin')} className={`flex-1 py-3 rounded-xl text-[11px] font-black uppercase transition-all ${loginMode === 'admin' ? 'bg-white dark:bg-slate-700 shadow-sm text-indigo-600' : 'text-slate-400'}`}>แอดมิน</button>
               </div>
               <div className="space-y-4">
                  <input type="text" placeholder="รหัสประจำตัว" value={usernameInput} onChange={e => setUsernameInput(e.target.value)} className="w-full px-6 py-4 bg-slate-50 dark:bg-slate-950 rounded-2xl font-bold border-2 border-transparent focus:border-indigo-100 outline-none dark:text-white" />
                  <input type="password" placeholder="รหัสผ่าน" value={passwordInput} onChange={e => setPasswordInput(e.target.value)} className="w-full px-6 py-4 bg-slate-50 dark:bg-slate-950 rounded-2xl font-bold border-2 border-transparent focus:border-indigo-100 outline-none dark:text-white" onKeyDown={e => e.key === 'Enter' && handleLogin(loginMode)} />
                  {loginError && <p className="text-rose-500 text-[10px] font-bold text-center uppercase">{loginError}</p>}
               </div>
               <button onClick={() => handleLogin(loginMode)} className="w-full bg-slate-900 dark:bg-indigo-600 text-white py-5 rounded-2xl font-black uppercase tracking-widest shadow-xl active:scale-95 transition-all">เข้าสู่ระบบ</button>
               <button onClick={() => setIsRegistering(true)} className="w-full text-indigo-600 font-bold text-[11px] uppercase tracking-widest hover:underline">ลงทะเบียนบัญชีใหม่</button>
            </div>
          ) : (
            <div className="bg-white dark:bg-slate-900 p-8 rounded-[3rem] shadow-2xl border dark:border-slate-800 space-y-4 max-h-[80vh] overflow-y-auto no-scrollbar animate-in slide-in-from-bottom-10">
               <h2 className="text-xl font-black text-center text-slate-900 dark:text-white uppercase tracking-widest mb-4">สมัครสมาชิกใหม่</h2>
               <div className="grid grid-cols-2 gap-2 bg-slate-50 dark:bg-slate-800 p-1 rounded-xl">
                  <button onClick={() => setRegRole('student')} className={`py-2 rounded-lg text-[9px] font-black uppercase ${regRole === 'student' ? 'bg-white dark:bg-slate-700 text-indigo-600' : 'text-slate-400'}`}>นักศึกษา</button>
                  <button onClick={() => setRegRole('admin')} className={`py-2 rounded-lg text-[9px] font-black uppercase ${regRole === 'admin' ? 'bg-white dark:bg-slate-700 text-indigo-600' : 'text-slate-400'}`}>แอดมิน</button>
               </div>
               <div className="space-y-3">
                  <input type="text" placeholder="ชื่อ-นามสกุล" value={regFullName} onChange={e => setRegFullName(e.target.value)} className="w-full px-5 py-3 bg-slate-50 dark:bg-slate-950 rounded-xl font-bold outline-none text-sm dark:text-white" />
                  <select value={regDepartment} onChange={e => setRegDepartment(e.target.value)} className="w-full px-5 py-3 bg-slate-50 dark:bg-slate-950 rounded-xl font-bold outline-none text-sm dark:text-white">
                    <option value="">เลือกแผนกวิชา</option>
                    {DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}
                  </select>
                  
                  {regRole === 'student' ? (
                    <select value={regRoom} onChange={e => setRegRoom(e.target.value)} className="w-full px-5 py-3 bg-slate-50 dark:bg-slate-950 rounded-xl font-bold outline-none text-sm dark:text-white">
                      <option value="">เลือกห้องเรียน/กลุ่ม</option>
                      {STUDENT_ROOMS.map(r => <option key={r} value={r}>{r}</option>)}
                    </select>
                  ) : (
                    <select value={regResponsibleYear} onChange={e => setRegResponsibleYear(e.target.value)} className="w-full px-5 py-3 bg-slate-50 dark:bg-slate-950 rounded-xl font-bold outline-none text-sm dark:text-white">
                      <option value="">เลือกสายชั้นที่รับผิดชอบ</option>
                      {ADMIN_RESPONSIBLE_YEARS.map(y => <option key={y} value={y}>{y}</option>)}
                    </select>
                  )}

                  <select value={regUniversity} onChange={e => setRegUniversity(e.target.value)} className="w-full px-5 py-3 bg-slate-50 dark:bg-slate-950 rounded-xl font-bold outline-none text-sm dark:text-white">
                    <option value="">เลือกสถาบัน</option>
                    {UNIVERSITIES.map(u => <option key={u} value={u}>{u}</option>)}
                  </select>
                  <input type="text" placeholder="รหัสประจำตัว (Username)" value={regId} onChange={e => setRegId(e.target.value)} className="w-full px-5 py-3 bg-slate-50 dark:bg-slate-950 rounded-xl font-bold outline-none text-sm dark:text-white" />
                  <input type="password" placeholder="รหัสผ่าน" value={regPassword} onChange={e => setRegPassword(e.target.value)} className="w-full px-5 py-3 bg-slate-50 dark:bg-slate-950 rounded-xl font-bold outline-none text-sm dark:text-white" />
                  <input type="tel" placeholder="เบอร์โทรศัพท์" value={regPhone} onChange={e => setRegPhone(e.target.value)} className="w-full px-5 py-3 bg-slate-50 dark:bg-slate-950 rounded-xl font-bold outline-none text-sm dark:text-white" />
                  <input type="email" placeholder="อีเมล" value={regEmail} onChange={e => setRegEmail(e.target.value)} className="w-full px-5 py-3 bg-slate-50 dark:bg-slate-950 rounded-xl font-bold outline-none text-sm dark:text-white" />
               </div>
               {regError && <p className="text-rose-500 text-[10px] font-bold text-center uppercase">{regError}</p>}
               <button onClick={() => handleRegister()} className="w-full bg-indigo-600 text-white py-4 rounded-xl font-black uppercase tracking-widest shadow-lg mt-4">สร้างบัญชี</button>
               <button onClick={() => setIsRegistering(false)} className="w-full text-slate-400 font-bold text-[10px] uppercase tracking-widest text-center mt-2">ยกเลิก</button>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-slate-50 dark:bg-slate-950 overflow-hidden flex-col md:flex-row">
      {/* Sidebar Desktop */}
      <aside className="w-80 bg-white dark:bg-slate-900 border-r dark:border-slate-800 hidden md:flex flex-col shadow-sm z-50">
        <div className="p-10 flex items-center gap-4 mb-8">
           <div className="w-12 h-12 bg-indigo-600 rounded-2xl flex items-center justify-center text-white shadow-2xl"><i className="fas fa-terminal text-xl"></i></div>
           <div><h1 className="text-2xl font-black text-slate-900 dark:text-slate-100 tracking-tight">InternTrack</h1><p className="text-[10px] text-indigo-500 font-bold uppercase tracking-widest">Analytics & Reports</p></div>
        </div>
        <nav className="flex-1 px-4 space-y-1.5">
           {(role === 'student' ? ['dashboard', 'logs', 'settings'] : ['admin', 'settings']).map(item => (
             <button key={item} onClick={() => setView(item as View)} className={`w-full flex items-center gap-4 px-6 py-4 rounded-2xl transition-all ${view === item ? 'bg-slate-900 text-white dark:bg-indigo-600 shadow-xl' : 'text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'}`}>
                <i className={`fas fa-${item === 'dashboard' ? 'shapes' : item === 'logs' ? 'history' : item === 'admin' ? 'user-tie' : 'sliders'} w-5`}></i>
                <span className="text-xs font-black uppercase tracking-widest">{item === 'dashboard' ? 'ภาพรวม' : item === 'logs' ? 'บันทึกงาน' : item === 'admin' ? 'จัดการ' : 'ตั้งค่า'}</span>
             </button>
           ))}
        </nav>
        <div className="p-8 border-t dark:border-slate-800"><button onClick={handleLogout} className="w-full py-3 rounded-xl border border-rose-500 text-rose-500 hover:bg-rose-500 hover:text-white transition-all text-[11px] font-black uppercase tracking-widest">Logout</button></div>
      </aside>

      <main className="flex-1 overflow-y-auto relative bg-slate-50 dark:bg-slate-950 pb-24 md:pb-0 custom-scrollbar">
        <header className="sticky top-0 z-40 px-6 md:px-12 py-6 bg-white/80 dark:bg-slate-950/80 backdrop-blur-md border-b dark:border-slate-800 flex justify-between items-center transition-colors">
          <h2 className="text-lg font-black text-slate-900 dark:text-slate-100 uppercase tracking-widest">
            {view === 'dashboard' ? 'Dashboard' : view === 'logs' ? 'My Logs' : view === 'settings' ? 'Profile Settings' : 'Admin Panel'}
          </h2>
          <div className="flex gap-2">
            <button onClick={() => setIsDarkMode(!isDarkMode)} className="w-10 h-10 rounded-xl bg-slate-50 dark:bg-slate-900 border dark:border-slate-800 flex items-center justify-center text-slate-400"><i className={`fas ${isDarkMode ? 'fa-sun' : 'fa-moon'}`}></i></button>
            {role === 'student' && <button onClick={() => { setEditingLogId(null); setIsAddingLog(true); }} className="bg-indigo-600 text-white px-6 py-2.5 rounded-xl font-black text-xs shadow-lg active:scale-95 transition-all">+ บันทึกใหม่</button>}
            {role === 'admin' && <button onClick={() => setShowAddCoAdminModal(true)} className="bg-indigo-600 text-white px-6 py-2.5 rounded-xl font-black text-xs shadow-lg active:scale-95 transition-all">+ เพิ่มอาจารย์ร่วม</button>}
          </div>
        </header>

        <div className="p-4 md:p-12 max-w-7xl mx-auto space-y-8">
          {view === 'dashboard' && role === 'student' && (
            <div className="space-y-8 animate-in fade-in duration-700">
               <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                  <div className="lg:col-span-2 bg-slate-900 rounded-[3rem] p-10 text-white relative overflow-hidden group shadow-2xl">
                     <div className="relative z-10 h-full flex flex-col justify-between">
                        <div>
                           <p className="text-[10px] font-black uppercase tracking-widest text-indigo-400 mb-6">Internship Progress</p>
                           <h3 className="text-sm font-bold opacity-60 uppercase mb-4">จำนวนชั่วโมงที่ผ่านการอนุมัติ</h3>
                           <div className="flex items-baseline gap-4 mb-8">
                              <h4 className="text-7xl md:text-9xl font-black leading-none tracking-tighter">{logsStats.approved}</h4>
                              <span className="text-3xl opacity-40">/ {info.targetHours}</span>
                           </div>
                        </div>
                        <div>
                           <div className="flex justify-between mb-3 text-xs font-black tracking-widest"><span>Goal Status</span><span>{progressPercent}%</span></div>
                           <div className="h-4 bg-white/10 rounded-full overflow-hidden p-1 border border-white/5"><div className="h-full bg-indigo-500 rounded-full shadow-[0_0_20px_rgba(79,70,229,0.8)] transition-all duration-1000" style={{width: `${progressPercent}%`}}></div></div>
                        </div>
                     </div>
                     <div className="absolute -bottom-20 -right-20 w-80 h-80 bg-indigo-600/20 rounded-full blur-[100px]"></div>
                  </div>
                  <div className="flex flex-col gap-6">
                     <div className={`${bentoClass} p-8 text-center flex-1 flex flex-col justify-center`}>
                        <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2">Pending Verification</p>
                        <p className="text-5xl font-black text-slate-900 dark:text-white tracking-tighter">{logsStats.pending}</p>
                        <p className="text-[10px] text-slate-400 font-bold">Hours</p>
                     </div>
                     <div className={`${bentoClass} p-8 text-center flex-1 flex flex-col justify-center bg-indigo-50 dark:bg-indigo-900/20 border-indigo-100`}>
                        <p className="text-[10px] font-black uppercase tracking-widest text-indigo-600 mb-2">Total Activities</p>
                        <p className="text-5xl font-black text-indigo-900 dark:text-indigo-100 tracking-tighter">{logsStats.total}</p>
                        <p className="text-[10px] text-indigo-400 font-bold">Logs</p>
                     </div>
                  </div>
               </div>

               <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className={`${bentoClass} p-10 h-[400px]`}>
                     <h4 className="text-xs font-black uppercase tracking-widest mb-6 border-b dark:border-slate-800 pb-4">Activity Category Stats</h4>
                     <ResponsiveContainer width="100%" height="80%">
                        <BarChart data={logsStats.categoryStats}>
                           <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" opacity={0.3} />
                           <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fontSize: 9, fontWeight: 700}} />
                           <YAxis axisLine={false} tickLine={false} tick={{fontSize: 9, fontWeight: 700}} />
                           <Tooltip cursor={{fill: 'transparent'}} />
                           <Bar dataKey="hours" radius={[8, 8, 0, 0]}>
                              {logsStats.categoryStats.map((entry, index) => <Cell key={`cell-${index}`} fill={['#6366f1', '#10b981', '#f59e0b', '#ec4899'][index % 4]} />)}
                           </Bar>
                        </BarChart>
                     </ResponsiveContainer>
                  </div>
                  <div className={`${bentoClass} p-10 bg-indigo-50 dark:bg-indigo-900/10 flex flex-col justify-between`}>
                     <div>
                        <h4 className="text-xs font-black uppercase tracking-widest mb-2">AI Internship Report Draft</h4>
                        <p className="text-sm text-slate-500">Draft your completion report automatically using AI analysis of your approved activities.</p>
                     </div>
                     <div className="py-6 flex flex-col items-center">
                        {reportDraft ? (
                           <div className="w-full h-44 bg-white dark:bg-slate-950 p-6 rounded-3xl text-[11px] overflow-y-auto custom-scrollbar italic border dark:border-slate-800 shadow-inner prose prose-slate dark:prose-invert">{reportDraft}</div>
                        ) : <i className="fas fa-file-invoice text-6xl text-slate-200 dark:text-slate-800 opacity-50 mb-4"></i>}
                     </div>
                     <button onClick={generateFullReport} disabled={isGeneratingReport} className="w-full bg-slate-900 dark:bg-indigo-600 text-white py-4 rounded-2xl font-black text-[10px] uppercase tracking-widest shadow-xl active:scale-95 transition-all">
                        {isGeneratingReport ? 'Generating Report...' : 'Draft Full Completion Report (AI)'}
                     </button>
                  </div>
               </div>
            </div>
          )}

          {view === 'logs' && role === 'student' && (
            <div className="space-y-8 animate-in fade-in duration-500">
               <div className="flex flex-col md:flex-row justify-between items-center gap-4 bg-white dark:bg-slate-900 p-4 rounded-3xl border dark:border-slate-800">
                  <div className="relative w-full md:w-96">
                     <i className="fas fa-search absolute left-5 top-1/2 -translate-y-1/2 text-slate-400"></i>
                     <input type="text" placeholder="ค้นหาบันทึกงาน..." value={logSearchTerm} onChange={e => setLogSearchTerm(e.target.value)} className="w-full pl-12 pr-6 py-4 bg-slate-50 dark:bg-slate-950 rounded-2xl text-sm font-bold outline-none dark:text-white" />
                  </div>
                  <div className="flex gap-2 w-full md:w-auto overflow-x-auto no-scrollbar">
                     {['ทั้งหมด', ...CATEGORIES].map(cat => (
                        <button key={cat} onClick={() => setLogCategoryFilter(cat)} className={`px-5 py-3 rounded-xl text-[10px] font-black uppercase whitespace-nowrap transition-all ${logCategoryFilter === cat ? 'bg-indigo-600 text-white shadow-lg' : 'bg-slate-50 dark:bg-slate-800 text-slate-400'}`}>{cat}</button>
                     ))}
                  </div>
               </div>

               <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                  {currentUserLogs.length === 0 ? (
                    <div className="col-span-full py-24 text-center">
                       <i className="fas fa-file-signature text-7xl text-slate-200 dark:text-slate-800 mb-6"></i>
                       <p className="text-slate-400 font-black uppercase tracking-widest text-xs">ไม่พบรายการบันทึก</p>
                    </div>
                  ) : (
                    currentUserLogs.map(log => (
                       <div key={log.id} className={`${bentoClass} overflow-hidden group hover:-translate-y-2 transition-all duration-500 flex flex-col`}>
                          <div className="p-8 flex-1">
                             <div className="flex justify-between items-start mb-6">
                                <span className={`px-4 py-1.5 rounded-full text-[9px] font-black uppercase tracking-widest ${log.status === 'approved' ? 'bg-emerald-100 text-emerald-600 dark:bg-emerald-900/30' : log.status === 'rejected' ? 'bg-rose-100 text-rose-600 dark:bg-rose-900/30' : log.status === 'needs_correction' ? 'bg-blue-100 text-blue-600 dark:bg-blue-900/30' : 'bg-amber-100 text-amber-600 dark:bg-amber-900/30'}`}>{log.status === 'needs_correction' ? 'แก้ไขใหม่' : log.status}</span>
                                <p className="text-[10px] font-black text-slate-400 uppercase">{new Date(log.date).toLocaleDateString('th-TH')}</p>
                             </div>
                             <h4 className="text-xl font-black text-slate-900 dark:text-white mb-3 line-clamp-1 group-hover:text-indigo-600 transition-colors">{log.title}</h4>
                             <p className="text-sm text-slate-500 line-clamp-2 mb-6 dark:text-slate-400">{log.description}</p>
                             <div className="flex items-center gap-3">
                                <div className="flex items-center gap-2 text-[10px] font-black text-indigo-500 uppercase tracking-widest bg-indigo-50 dark:bg-indigo-900/20 px-3 py-1.5 rounded-xl">
                                   <i className="far fa-clock"></i> {log.hours} ชม.
                                </div>
                             </div>
                          </div>
                          <div className="p-4 bg-slate-50 dark:bg-slate-800/40 flex gap-2 border-t dark:border-slate-800">
                             <button onClick={() => setSelectedLogForDetail(log)} className="flex-1 py-4 bg-white dark:bg-slate-900 rounded-2xl text-[10px] font-black uppercase tracking-widest border dark:border-slate-700 hover:bg-slate-100 transition-all dark:text-white">รายละเอียด</button>
                             {(log.status === 'pending' || log.status === 'needs_correction') && (
                               <button onClick={() => handleEditLog(log)} className="px-5 py-4 bg-white dark:bg-slate-900 rounded-2xl text-[10px] font-black uppercase border dark:border-slate-700 hover:text-indigo-600 transition-all dark:text-white"><i className="fas fa-edit"></i></button>
                             )}
                          </div>
                       </div>
                    ))
                  )}
               </div>
            </div>
          )}

          {view === 'admin' && role === 'admin' && (
            <div className="space-y-8 animate-in fade-in duration-500 pb-24">
               {/* Admin Stats Row */}
               <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                  <div className={`${bentoClass} p-8 flex items-center gap-6`}>
                     <div className="w-14 h-14 bg-indigo-50 dark:bg-indigo-950 rounded-2xl flex items-center justify-center text-indigo-600"><i className="fas fa-user-graduate text-2xl"></i></div>
                     <div><p className="text-[10px] font-black text-slate-400 uppercase">นักศึกษา</p><p className="text-3xl font-black text-slate-900 dark:text-white">{accounts.filter(a => a.role === 'student').length}</p></div>
                  </div>
                  <div className={`${bentoClass} p-8 flex items-center gap-6`}>
                     <div className="w-14 h-14 bg-amber-50 dark:bg-amber-950 rounded-2xl flex items-center justify-center text-amber-500"><i className="fas fa-clock text-2xl"></i></div>
                     <div><p className="text-[10px] font-black text-slate-400 uppercase">รอนุมัติ</p><p className="text-3xl font-black text-amber-500">{logs.filter(l => l.status === 'pending').length}</p></div>
                  </div>
                  <div className={`${bentoClass} p-8 flex items-center gap-6`}>
                     <div className="w-14 h-14 bg-emerald-50 dark:bg-emerald-950 rounded-2xl flex items-center justify-center text-emerald-500"><i className="fas fa-check-double text-2xl"></i></div>
                     <div><p className="text-[10px] font-black text-slate-400 uppercase">อนุมัติแล้ว</p><p className="text-3xl font-black text-emerald-600">{logs.filter(l => l.status === 'approved').length}</p></div>
                  </div>
               </div>

               {/* Admin Tab Navigation */}
               <div className="flex gap-4 border-b dark:border-slate-800 pb-2">
                  <button onClick={() => setAdminTab('approvals')} className={`pb-4 px-6 text-[11px] font-black uppercase tracking-widest transition-all ${adminTab === 'approvals' ? 'text-indigo-600 border-b-2 border-indigo-600' : 'text-slate-400'}`}>รออนุมัติ</button>
                  <button onClick={() => setAdminTab('students')} className={`pb-4 px-6 text-[11px] font-black uppercase tracking-widest transition-all ${adminTab === 'students' ? 'text-indigo-600 border-b-2 border-indigo-600' : 'text-slate-400'}`}>รายชื่อนักศึกษา</button>
                  <button onClick={() => setAdminTab('admins')} className={`pb-4 px-6 text-[11px] font-black uppercase tracking-widest transition-all ${adminTab === 'admins' ? 'text-indigo-600 border-b-2 border-indigo-600' : 'text-slate-400'}`}>คณะผู้ดูแล</button>
               </div>

               {/* Tab Content: Approvals */}
               {adminTab === 'approvals' && (
                  <div className={`${bentoClass} overflow-hidden`}>
                    <div className="divide-y dark:divide-slate-800">
                       {logs.filter(l => l.status === 'pending').length === 0 ? (
                         <div className="p-20 text-center text-slate-400 font-bold italic">ไม่มีรายการรอการอนุมัติในขณะนี้</div>
                       ) : (
                         logs.filter(l => l.status === 'pending').map(log => (
                           <div key={log.id} className="p-8 flex flex-col md:flex-row items-start md:items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-900/50 transition-colors gap-4">
                              <div className="flex gap-6 items-center">
                                 <div className="w-12 h-12 bg-indigo-600 text-white rounded-2xl flex items-center justify-center font-black">{log.studentName.charAt(0)}</div>
                                 <div>
                                    <p className="font-black text-slate-900 dark:text-white">{log.studentName}</p>
                                    <p className="text-xs text-slate-400">{log.title} • {log.date}</p>
                                 </div>
                              </div>
                              <div className="flex flex-wrap gap-2">
                                 <button onClick={() => setSelectedLogForDetail(log)} className="px-5 py-2.5 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-xl font-black text-[10px] uppercase transition-all">ดูรายละเอียด</button>
                                 <button onClick={() => { 
                                   setLogs(logs.map(l => l.id === log.id ? {...l, status: 'approved'} : l));
                                 }} className="px-5 py-2.5 bg-emerald-500 text-white rounded-xl font-black text-[10px] uppercase shadow-lg shadow-emerald-500/20 active:scale-95 transition-all">Approve</button>
                                 <button onClick={() => {
                                   const comment = prompt('ระบุสิ่งที่ควรแก้ไข:');
                                   if(comment) setLogs(logs.map(l => l.id === log.id ? {...l, status: 'needs_correction', comment} : l));
                                 }} className="px-5 py-2.5 bg-blue-500 text-white rounded-xl font-black text-[10px] uppercase shadow-lg shadow-blue-500/20 active:scale-95 transition-all">ส่งกลับไปแก้ไข</button>
                                 <button onClick={() => {
                                   const comment = prompt('เหตุผลที่ไม่อนุมัติ:');
                                   if(comment) setLogs(logs.map(l => l.id === log.id ? {...l, status: 'rejected', comment} : l));
                                 }} className="px-5 py-2.5 bg-rose-500 text-white rounded-xl font-black text-[10px] uppercase shadow-lg shadow-rose-500/20 active:scale-95 transition-all">Reject</button>
                              </div>
                           </div>
                         ))
                       )}
                    </div>
                  </div>
               )}

               {/* Tab Content: Students (With Advanced Filters) */}
               {adminTab === 'students' && (
                  <div className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-white dark:bg-slate-900 p-6 rounded-3xl border dark:border-slate-800">
                       <div className="space-y-1.5">
                          <label className="text-[9px] font-black text-slate-400 uppercase px-2">แผนกวิชา</label>
                          <select value={selectedDept} onChange={e => setSelectedDept(e.target.value)} className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-950 rounded-xl font-bold text-xs dark:text-white outline-none">
                             <option value="ทั้งหมด">ทั้งหมดทุกแผนก</option>
                             {DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}
                          </select>
                       </div>
                       <div className="space-y-1.5">
                          <label className="text-[9px] font-black text-slate-400 uppercase px-2">ห้องเรียน/กลุ่ม</label>
                          <select value={selectedRoomFilter} onChange={e => setSelectedRoomFilter(e.target.value)} className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-950 rounded-xl font-bold text-xs dark:text-white outline-none">
                             <option value="ทั้งหมด">ทั้งหมดทุกห้อง</option>
                             {STUDENT_ROOMS.map(r => <option key={r} value={r}>{r}</option>)}
                          </select>
                       </div>
                       <div className="space-y-1.5">
                          <label className="text-[9px] font-black text-slate-400 uppercase px-2">ค้นหาชื่อ/รหัส</label>
                          <input type="text" placeholder="พิมพ์ชื่อนักศึกษา..." value={adminSearchStudent} onChange={e => setAdminSearchStudent(e.target.value)} className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-950 rounded-xl font-bold text-xs dark:text-white outline-none" />
                       </div>
                    </div>

                    <div className={`${bentoClass} overflow-hidden`}>
                       <table className="w-full text-left">
                          <thead className="bg-slate-50 dark:bg-slate-800/50 border-b dark:border-slate-800">
                             <tr>
                                <th className="p-6 text-[10px] font-black text-slate-400 uppercase">นักศึกษา</th>
                                <th className="p-6 text-[10px] font-black text-slate-400 uppercase">แผนก/ห้อง</th>
                                <th className="p-6 text-[10px] font-black text-slate-400 uppercase">ชั่วโมงสะสม</th>
                                <th className="p-6 text-[10px] font-black text-slate-400 uppercase text-right">จัดการ</th>
                             </tr>
                          </thead>
                          <tbody className="divide-y dark:divide-slate-800">
                             {filteredStudents.length === 0 ? (
                                <tr><td colSpan={4} className="p-20 text-center text-slate-400 font-bold italic">ไม่พบรายชื่อนักศึกษาที่ค้นหา</td></tr>
                             ) : (
                                filteredStudents.map(student => {
                                   const studentLogs = logs.filter(l => l.studentId === student.username && l.status === 'approved');
                                   const totalHours = studentLogs.reduce((sum, l) => sum + l.hours, 0);
                                   return (
                                      <tr key={student.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors">
                                         <td className="p-6">
                                            <div className="flex items-center gap-4">
                                               <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center font-bold text-indigo-600">{student.fullName.charAt(0)}</div>
                                               <div><p className="font-bold text-slate-900 dark:text-white text-sm">{student.fullName}</p><p className="text-[10px] text-slate-400 uppercase">{student.username}</p></div>
                                            </div>
                                         </td>
                                         <td className="p-6">
                                            <p className="text-xs font-bold text-slate-600 dark:text-slate-300">{student.department}</p>
                                            <p className="text-[10px] text-indigo-500 font-black">{student.room}</p>
                                         </td>
                                         <td className="p-6">
                                            <div className="flex items-center gap-2">
                                               <div className="flex-1 h-2 bg-slate-100 dark:bg-slate-800 rounded-full max-w-[80px] overflow-hidden"><div className="h-full bg-indigo-500" style={{width: `${Math.min((totalHours/480)*100, 100)}%`}}></div></div>
                                               <span className="text-xs font-black text-indigo-600">{totalHours} ชม.</span>
                                            </div>
                                         </td>
                                         <td className="p-6 text-right">
                                            <button className="text-[10px] font-black text-indigo-600 uppercase hover:underline">ดูประวัติ</button>
                                         </td>
                                      </tr>
                                   )
                                })
                             )}
                          </tbody>
                       </table>
                    </div>
                  </div>
               )}

               {/* Tab Content: Co-Admins */}
               {adminTab === 'admins' && (
                  <div className="space-y-6">
                    <div className={`${bentoClass} p-8 bg-indigo-50/50 dark:bg-indigo-950/20 border-indigo-100 flex justify-between items-center`}>
                       <div><h4 className="font-black text-indigo-900 dark:text-indigo-100">คณะผู้ดูแล (Admins)</h4><p className="text-xs text-indigo-700 dark:text-indigo-400">รายชื่ออาจารย์และผู้ดูแลระบบทั้งหมดที่ร่วมใช้งาน</p></div>
                       <button onClick={() => setShowAddCoAdminModal(true)} className="bg-indigo-600 text-white px-6 py-3 rounded-xl font-black text-xs shadow-lg">+ เพิ่มผู้ดูแลร่วม</button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                       {accounts.filter(a => a.role === 'admin').map(adm => (
                          <div key={adm.id} className={`${bentoClass} p-8 flex items-start gap-5`}>
                             <div className="w-12 h-12 bg-white dark:bg-slate-800 rounded-2xl flex items-center justify-center text-slate-400 shadow-sm border dark:border-slate-700"><i className="fas fa-user-tie"></i></div>
                             <div>
                                <p className="font-black text-slate-900 dark:text-white">{adm.fullName}</p>
                                <p className="text-[10px] text-indigo-500 font-bold uppercase mb-2">{adm.department}</p>
                                <p className="text-[9px] text-slate-400">สายชั้น: {adm.room}</p>
                             </div>
                          </div>
                       ))}
                    </div>
                  </div>
               )}
            </div>
          )}

          {/* Settings View */}
          {view === 'settings' && (
            <div className="max-w-4xl mx-auto space-y-10 animate-in fade-in duration-500 pb-24">
               <div className={`${bentoClass} p-8 md:p-14 shadow-2xl`}>
                  <div className="flex flex-col md:flex-row items-center gap-8 pb-10 border-b dark:border-slate-800 mb-10">
                     <div className="w-32 h-32 bg-indigo-600 text-white rounded-[2.5rem] flex items-center justify-center text-5xl font-black shadow-2xl transform -rotate-3">{info.studentName?.charAt(0) || 'U'}</div>
                     <div className="text-center md:text-left">
                        <h3 className="text-3xl font-black text-slate-900 dark:text-white mb-2">{info.studentName || 'Your Name'}</h3>
                        <p className="text-[10px] font-black text-indigo-500 uppercase tracking-widest bg-indigo-50 dark:bg-indigo-900/20 px-4 py-1.5 rounded-full inline-block">{info.studentId || 'STUDENT_ID'}</p>
                     </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-10">
                     <div className="space-y-6">
                        <h4 className="text-[11px] font-black text-slate-400 uppercase tracking-widest px-2">ข้อมูลส่วนตัว</h4>
                        <div className="space-y-2">
                           <label className="text-[10px] font-black text-slate-500 uppercase px-2">ชื่อ-นามสกุล</label>
                           <input type="text" value={info.studentName} onChange={e => setInfo({...info, studentName: e.target.value})} className="w-full px-6 py-4 bg-slate-50 dark:bg-slate-950 rounded-2xl font-bold border dark:border-slate-800 outline-none focus:border-indigo-400 dark:text-white transition-all" />
                        </div>
                        <div className="space-y-2">
                           <label className="text-[10px] font-black text-slate-500 uppercase px-2">เบอร์โทรศัพท์</label>
                           <input type="tel" value={info.phoneNumber} onChange={e => setInfo({...info, phoneNumber: e.target.value})} className="w-full px-6 py-4 bg-slate-50 dark:bg-slate-950 rounded-2xl font-bold border dark:border-slate-800 outline-none focus:border-indigo-400 dark:text-white transition-all" />
                        </div>
                        <div className="space-y-2">
                           <label className="text-[10px] font-black text-slate-500 uppercase px-2">อีเมล</label>
                           <input type="email" value={info.email} onChange={e => setInfo({...info, email: e.target.value})} className="w-full px-6 py-4 bg-slate-50 dark:bg-slate-950 rounded-2xl font-bold border dark:border-slate-800 outline-none focus:border-indigo-400 dark:text-white transition-all" />
                        </div>
                     </div>

                     <div className="space-y-6">
                        <h4 className="text-[11px] font-black text-slate-400 uppercase tracking-widest px-2">ข้อมูลสถานประกอบการ & สถาบัน</h4>
                        <div className="space-y-2">
                           <label className="text-[10px] font-black text-slate-500 uppercase px-2">ชื่อบริษัท/หน่วยงาน</label>
                           <input type="text" value={info.companyName} onChange={e => setInfo({...info, companyName: e.target.value})} className="w-full px-6 py-4 bg-slate-50 dark:bg-slate-950 rounded-2xl font-bold border dark:border-slate-800 outline-none focus:border-indigo-400 dark:text-white transition-all" />
                        </div>
                        <div className="space-y-2">
                           <label className="text-[10px] font-black text-slate-500 uppercase px-2">ชื่ออาจารย์ที่ปรึกษา/พี่เลี้ยง</label>
                           <input type="text" value={info.supervisorName} onChange={e => setInfo({...info, supervisorName: e.target.value})} className="w-full px-6 py-4 bg-slate-50 dark:bg-slate-950 rounded-2xl font-bold border dark:border-slate-800 outline-none focus:border-indigo-400 dark:text-white transition-all" />
                        </div>
                        <div className="space-y-2">
                           <label className="text-[10px] font-black text-slate-500 uppercase px-2">สถาบันการศึกษา</label>
                           <input type="text" value={info.universityName} onChange={e => setInfo({...info, universityName: e.target.value})} className="w-full px-6 py-4 bg-slate-50 dark:bg-slate-950 rounded-2xl font-bold border dark:border-slate-800 outline-none focus:border-indigo-400 dark:text-white transition-all" />
                        </div>
                     </div>
                  </div>

                  <div className="mt-12 pt-10 border-t dark:border-slate-800 flex justify-end">
                     <button onClick={handleSaveInfo} className="bg-indigo-600 text-white px-12 py-5 rounded-3xl font-black uppercase tracking-widest shadow-xl shadow-indigo-500/20 active:scale-95 transition-all flex items-center gap-3">
                        {saveFeedback ? <><i className="fas fa-check"></i> บันทึกสำเร็จ</> : 'บันทึกการตั้งค่า'}
                     </button>
                  </div>
               </div>
            </div>
          )}
        </div>
      </main>

      {/* Mobile Floating Nav */}
      <nav className="md:hidden fixed bottom-6 left-1/2 -translate-x-1/2 w-[90%] bg-slate-900/90 dark:bg-slate-800/90 backdrop-blur-xl border border-white/10 p-2.5 rounded-3xl shadow-2xl flex justify-around items-center z-[100]">
        {(role === 'student' ? ['dashboard', 'logs', 'settings'] : ['admin', 'settings']).map(item => (
          <button key={item} onClick={() => setView(item as View)} className={`flex flex-col items-center gap-1.5 p-3 rounded-2xl transition-all ${view === item ? 'bg-indigo-600 text-white shadow-xl' : 'text-slate-500'}`}>
            <i className={`fas fa-${item === 'dashboard' ? 'chart-pie' : item === 'logs' ? 'book' : item === 'admin' ? 'user-shield' : 'cog'} text-sm`}></i>
            <span className="text-[8px] font-black uppercase tracking-widest">{item === 'dashboard' ? 'Home' : item === 'logs' ? 'Logs' : item === 'admin' ? 'Admin' : 'Settings'}</span>
          </button>
        ))}
        <button onClick={handleLogout} className="flex flex-col items-center gap-1.5 p-3 text-rose-400">
           <i className="fas fa-sign-out-alt text-sm"></i>
           <span className="text-[8px] font-black uppercase tracking-widest">Exit</span>
        </button>
      </nav>

      {/* Modal: Add Co-Admin */}
      {showAddCoAdminModal && (
        <div className="fixed inset-0 z-[700] flex items-center justify-center p-4">
           <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-xl" onClick={() => setShowAddCoAdminModal(false)}></div>
           <div className="relative bg-white dark:bg-slate-900 w-full max-w-md rounded-[3rem] shadow-2xl p-8 animate-in zoom-in-95 duration-300 border dark:border-slate-800 space-y-4">
              <h3 className="text-xl font-black text-slate-900 dark:text-white uppercase tracking-widest text-center">เพิ่มผู้ดูแล/อาจารย์ร่วม</h3>
              <div className="space-y-3">
                  <input type="text" placeholder="ชื่อ-นามสกุล" value={regFullName} onChange={e => setRegFullName(e.target.value)} className="w-full px-5 py-3 bg-slate-50 dark:bg-slate-950 rounded-xl font-bold outline-none text-sm dark:text-white" />
                  <select value={regDepartment} onChange={e => setRegDepartment(e.target.value)} className="w-full px-5 py-3 bg-slate-50 dark:bg-slate-950 rounded-xl font-bold outline-none text-sm dark:text-white">
                    <option value="">เลือกแผนกวิชา</option>
                    {DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}
                  </select>
                  <select value={regResponsibleYear} onChange={e => setRegResponsibleYear(e.target.value)} className="w-full px-5 py-3 bg-slate-50 dark:bg-slate-950 rounded-xl font-bold outline-none text-sm dark:text-white">
                    <option value="">เลือกสายชั้นที่รับผิดชอบ</option>
                    {ADMIN_RESPONSIBLE_YEARS.map(y => <option key={y} value={y}>{y}</option>)}
                  </select>
                  <input type="text" placeholder="Username สำหรับแอดมิน" value={regId} onChange={e => setRegId(e.target.value)} className="w-full px-5 py-3 bg-slate-50 dark:bg-slate-950 rounded-xl font-bold outline-none text-sm dark:text-white" />
                  <input type="password" placeholder="รหัสผ่าน" value={regPassword} onChange={e => setRegPassword(e.target.value)} className="w-full px-5 py-3 bg-slate-50 dark:bg-slate-950 rounded-xl font-bold outline-none text-sm dark:text-white" />
              </div>
              {regError && <p className="text-rose-500 text-[10px] font-bold text-center uppercase">{regError}</p>}
              <button onClick={() => handleRegister('admin')} className="w-full bg-indigo-600 text-white py-4 rounded-xl font-black uppercase tracking-widest shadow-lg">ยืนยันการเพิ่ม</button>
              <button onClick={() => setShowAddCoAdminModal(false)} className="w-full text-slate-400 font-bold text-[10px] uppercase tracking-widest text-center">ยกเลิก</button>
           </div>
        </div>
      )}

      {/* Add/Edit Log Modal */}
      {isAddingLog && (
        <div className="fixed inset-0 z-[600] flex items-end md:items-center justify-center p-0 md:p-4">
           <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-xl" onClick={() => !isSubmitting && setIsAddingLog(false)}></div>
           <div className="relative bg-white dark:bg-slate-900 w-full max-w-xl rounded-t-[3rem] md:rounded-[4rem] shadow-2xl flex flex-col max-h-[96vh] overflow-hidden animate-in slide-in-from-bottom-full duration-500 border dark:border-slate-800">
             <div className="p-8 md:p-10 border-b dark:border-slate-800 flex justify-between items-center bg-slate-50/50 dark:bg-slate-950/50">
               <h3 className="text-2xl font-black text-slate-900 dark:text-white uppercase tracking-tighter">{editingLogId ? 'แก้ไขบันทึกงาน' : 'เพิ่มบันทึกการปฏิบัติงาน'}</h3>
               <button onClick={() => { setIsAddingLog(false); setEditingLogId(null); }} className="w-10 h-10 bg-white dark:bg-slate-800 rounded-xl flex items-center justify-center text-slate-400 hover:text-rose-500 shadow-xl border dark:border-slate-700 transition-all"><i className="fas fa-times"></i></button>
             </div>
             <div className="p-8 md:p-10 space-y-8 overflow-y-auto pb-44 custom-scrollbar">
                <div className="grid grid-cols-3 gap-4">
                   <div className="space-y-2"><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">วันที่</label><input type="date" value={newLog.date} onChange={e => setNewLog({...newLog, date: e.target.value})} className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-950 rounded-xl font-bold border dark:border-slate-800 text-xs dark:text-white outline-none" /></div>
                   <div className="space-y-2"><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">เช็คอิน</label><input type="time" value={newLog.checkInTime} onChange={e => setNewLog({...newLog, checkInTime: e.target.value})} className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-950 rounded-xl font-bold border dark:border-slate-800 text-xs dark:text-white outline-none" /></div>
                   <div className="space-y-2"><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">เช็คเอาท์</label><input type="time" value={newLog.checkOutTime} onChange={e => setNewLog({...newLog, checkOutTime: e.target.value})} className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-950 rounded-xl font-bold border dark:border-slate-800 text-xs dark:text-white outline-none" /></div>
                </div>
                <div className="space-y-2"><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">หมวดหมู่</label><select value={newLog.category} onChange={e => setNewLog({...newLog, category: e.target.value})} className="w-full px-6 py-4 bg-slate-50 dark:bg-slate-950 rounded-2xl font-bold border dark:border-slate-800 text-sm dark:text-white outline-none">{CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}</select></div>
                <div className="space-y-2"><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">หัวข้องาน</label><input type="text" placeholder="ระบุหัวข้องานที่ทำวันนี้..." value={newLog.title} onChange={e => setNewLog({...newLog, title: e.target.value})} className="w-full px-6 py-4 bg-slate-50 dark:bg-slate-950 rounded-2xl font-bold border dark:border-slate-800 text-sm dark:text-white shadow-inner outline-none" /></div>
                <div className="space-y-2"><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">รายละเอียดและผลการเรียนรู้</label><textarea rows={4} placeholder="ระบุรายละเอียดการปฏิบัติงาน..." value={newLog.description} onChange={e => setNewLog({...newLog, description: e.target.value})} className="w-full px-6 py-4 bg-slate-50 dark:bg-slate-950 rounded-3xl font-bold border dark:border-slate-800 text-sm dark:text-white shadow-inner outline-none resize-none"></textarea></div>
                <div className="space-y-4">
                   <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">ระดับความพอใจต่อตนเอง</label>
                   <div className="flex justify-between bg-slate-50 dark:bg-slate-950 p-6 rounded-3xl shadow-inner border dark:border-slate-800">
                     {moodEmojis.map((emoji, index) => (
                       <button key={index} type="button" onClick={() => setNewLog({...newLog, satisfaction: index + 1})} className={`text-4xl transition-all transform hover:scale-125 ${newLog.satisfaction === index + 1 ? 'grayscale-0 drop-shadow-lg scale-125' : 'grayscale opacity-20'}`}>{emoji}</button>
                     ))}
                   </div>
                </div>
                <div className="space-y-4">
                   <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">ภาพหลักฐานปฏิบัติงาน</label>
                   <div onClick={() => !isSubmitting && fileInputRef.current?.click()} className="w-full h-44 bg-slate-50 dark:bg-slate-950 border-4 border-dashed dark:border-slate-800 rounded-[2.5rem] flex flex-col items-center justify-center cursor-pointer overflow-hidden transition-all shadow-inner relative group">
                     {newLog.imageUrl ? <img src={newLog.imageUrl} className="w-full h-full object-cover" alt="Selected" /> : <div className="text-center text-slate-300 group-hover:text-indigo-400"><i className="fas fa-camera text-4xl mb-2 opacity-20"></i><p className="text-[9px] font-black uppercase tracking-widest">อัปโหลดภาพ</p></div>}
                   </div>
                   <input type="file" ref={fileInputRef} onChange={(e) => {
                     const file = e.target.files?.[0];
                     if (file) {
                       const reader = new FileReader();
                       reader.onloadend = () => setNewLog({...newLog, imageUrl: reader.result as string});
                       reader.readAsDataURL(file);
                     }
                   }} accept="image/*" className="hidden" />
                </div>
             </div>
             <div className="absolute bottom-0 left-0 right-0 p-8 bg-white/95 dark:bg-slate-900/95 backdrop-blur-3xl border-t dark:border-slate-800">
                <button onClick={handleAddLog} disabled={isSubmitting} className="w-full bg-slate-900 dark:bg-indigo-600 text-white py-5 rounded-[2rem] font-black shadow-2xl uppercase tracking-widest text-sm active:scale-95 disabled:opacity-50 transition-all">{isSubmitting ? 'SAVING...' : editingLogId ? 'บันทึกการแก้ไข' : 'ยืนยันบันทึกงาน'}</button>
             </div>
           </div>
        </div>
      )}

      {/* Log Detail Modal */}
      {selectedLogForDetail && (
        <div className="fixed inset-0 z-[600] flex items-center justify-center p-4">
           <div className="absolute inset-0 bg-slate-950/90 backdrop-blur-2xl" onClick={() => setSelectedLogForDetail(null)}></div>
           <div className="relative bg-white dark:bg-slate-900 w-full max-w-5xl rounded-[3rem] md:rounded-[4rem] shadow-2xl flex flex-col md:flex-row max-h-[94vh] overflow-hidden animate-in zoom-in-95 duration-400 border dark:border-slate-800">
             <div className="flex-[1.5] flex flex-col overflow-y-auto custom-scrollbar border-r dark:border-slate-800">
                <div className="p-10 md:p-14 bg-slate-50/50 dark:bg-slate-950/50 border-b dark:border-slate-800">
                   <div className="flex flex-wrap items-center gap-3 mb-6">
                      <span className="px-4 py-1.5 bg-indigo-100 dark:bg-indigo-900/40 text-indigo-600 rounded-xl text-[10px] font-black uppercase tracking-widest">{selectedLogForDetail.category}</span>
                      <span className={`px-4 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest shadow-sm ${selectedLogForDetail.status === 'approved' ? 'bg-emerald-100 text-emerald-600' : selectedLogForDetail.status === 'rejected' ? 'bg-rose-100 text-rose-600' : selectedLogForDetail.status === 'needs_correction' ? 'bg-blue-100 text-blue-600' : 'bg-amber-100 text-amber-600'}`}>{selectedLogForDetail.status === 'needs_correction' ? 'รอดำเนินการแก้ไข' : selectedLogForDetail.status}</span>
                   </div>
                   <h3 className="text-3xl md:text-5xl font-black text-slate-900 dark:text-white tracking-tighter leading-tight">{selectedLogForDetail.title}</h3>
                </div>
                <div className="p-10 md:p-14 space-y-12">
                   <div className="space-y-4">
                      <h4 className="text-[11px] font-black text-slate-400 uppercase tracking-widest">รายละเอียดการปฏิบัติงาน</h4>
                      <div className="bg-slate-50 dark:bg-slate-950 p-10 rounded-[2.5rem] text-slate-700 dark:text-slate-300 text-lg leading-relaxed whitespace-pre-wrap italic border dark:border-slate-800/50 shadow-inner">{selectedLogForDetail.description}</div>
                   </div>
                   {selectedLogForDetail.imageUrl && (
                     <div className="space-y-4">
                        <h4 className="text-[11px] font-black text-slate-400 uppercase tracking-widest">หลักฐานรูปภาพ</h4>
                        <div className="rounded-[3rem] overflow-hidden shadow-2xl border-[12px] border-white dark:border-slate-800 bg-slate-100"><img src={selectedLogForDetail.imageUrl} alt="Work Proof" className="w-full h-auto object-contain max-h-[600px]" /></div>
                     </div>
                   )}
                </div>
             </div>
             <div className="flex-1 bg-slate-50 dark:bg-slate-950 border-l dark:border-slate-800 overflow-y-auto custom-scrollbar p-10 md:p-14 flex flex-col justify-between">
                <div className="space-y-12">
                   <div className="space-y-6">
                      <h4 className="text-[11px] font-black text-slate-400 uppercase tracking-widest">สรุปเวลา</h4>
                      <div className="relative pl-8 border-l-2 border-slate-200 dark:border-slate-800 space-y-8">
                         <div><p className="text-[9px] font-black text-slate-400 uppercase">เช็คอิน</p><p className="text-xl font-black text-slate-900 dark:text-white">{selectedLogForDetail.checkInTime} น.</p></div>
                         <div><p className="text-[9px] font-black text-slate-400 uppercase">ชั่วโมงงาน</p><p className="text-3xl font-black text-indigo-600">{selectedLogForDetail.hours} ชม.</p></div>
                         <div><p className="text-[9px] font-black text-slate-400 uppercase">เช็คเอาท์</p><p className="text-xl font-black text-slate-900 dark:text-white">{selectedLogForDetail.checkOutTime} น.</p></div>
                      </div>
                   </div>
                   <div className="space-y-6">
                      <div className="flex justify-between items-center"><h4 className="text-[11px] font-black text-slate-400 uppercase tracking-widest">AI Analysis</h4><button onClick={() => getAIAnalysis(selectedLogForDetail)} className="text-[9px] font-black text-indigo-600 hover:underline">เริ่มวิเคราะห์</button></div>
                      <div className="bg-white dark:bg-slate-900 p-8 rounded-[2.5rem] min-h-[100px] border dark:border-slate-800">
                         {isAnalyzing ? <div className="text-center py-4"><i className="fas fa-spinner animate-spin text-indigo-600"></i></div> : aiInsight ? <div className="text-sm text-slate-600 dark:text-slate-400 italic leading-relaxed">{aiInsight}</div> : <p className="text-xs text-slate-400 text-center py-4 italic">วิเคราะห์ทักษะด้วย Gemini</p>}
                      </div>
                   </div>
                </div>
                <div className="pt-10 flex flex-col gap-4">
                   {role === 'admin' && selectedLogForDetail.status === 'pending' && (
                      <div className="grid grid-cols-1 gap-2">
                         <button onClick={() => { 
                           setLogs(logs.map(l => l.id === selectedLogForDetail.id ? {...l, status: 'approved'} : l));
                           setSelectedLogForDetail(null);
                         }} className="w-full bg-emerald-500 text-white py-4 rounded-2xl font-black uppercase text-xs shadow-xl active:scale-95 transition-all">อนุมัติ (Approve)</button>
                         <button onClick={() => {
                           const comment = prompt('ระบุสิ่งที่ควรแก้ไข:');
                           if(comment) {
                             setLogs(logs.map(l => l.id === selectedLogForDetail.id ? {...l, status: 'needs_correction', comment} : l));
                             setSelectedLogForDetail(null);
                           }
                         }} className="w-full bg-blue-500 text-white py-4 rounded-2xl font-black uppercase text-xs shadow-xl active:scale-95 transition-all">ส่งกลับไปแก้ไข</button>
                         <button onClick={() => {
                           const comment = prompt('เหตุผลที่ไม่อนุมัติ:');
                           if(comment) {
                             setLogs(logs.map(l => l.id === selectedLogForDetail.id ? {...l, status: 'rejected', comment} : l));
                             setSelectedLogForDetail(null);
                           }
                         }} className="w-full bg-rose-500 text-white py-4 rounded-2xl font-black uppercase text-xs shadow-xl active:scale-95 transition-all">ไม่อนุมัติ (Reject)</button>
                      </div>
                   )}
                   {role === 'student' && (
                      <div className="flex gap-2">
                        {(selectedLogForDetail.status === 'pending' || selectedLogForDetail.status === 'needs_correction') && (
                          <button onClick={() => handleEditLog(selectedLogForDetail)} className="flex-1 bg-indigo-600 text-white py-4 rounded-2xl font-black uppercase text-xs shadow-xl active:scale-95 transition-all">แก้ไขบันทึก</button>
                        )}
                        <button onClick={() => handleDeleteLog(selectedLogForDetail.id)} className="w-14 h-14 bg-rose-50 text-rose-500 border-2 border-rose-500 rounded-2xl flex items-center justify-center transition-all"><i className="fas fa-trash-alt"></i></button>
                      </div>
                   )}
                </div>
             </div>
           </div>
        </div>
      )}

      {saveFeedback && (
        <div className="fixed top-12 right-12 bg-emerald-600 text-white px-10 py-5 rounded-[2rem] font-black shadow-2xl z-[800] flex items-center gap-5 animate-in slide-in-from-right-full backdrop-blur-md border border-white/20">
          <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center"><i className="fas fa-check"></i></div>
          <span className="text-sm uppercase tracking-widest">บันทึกข้อมูลเรียบร้อยแล้ว</span>
        </div>
      )}
    </div>
  );
};

export default App;
