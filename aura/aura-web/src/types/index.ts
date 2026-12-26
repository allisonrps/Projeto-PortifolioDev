export interface Professor {
  id: string;
  email: string;
  name: string;
  phone?: string;
  cpfCnpj?: string;
  photoUrl?: string;
  theme: 'light' | 'dark';
  primaryColor: string;
  secondaryColor: string;
  planType: string;
  subscriptionStatus?: 'trial' | 'active' | 'expired' | 'overdue' | 'canceled' | 'blocked';
  trialEndsAt?: string | null;
  subscriptionExpiresAt?: string | null;
  daysRemaining?: number;
  isWriteAllowed?: boolean;
  isAdmin?: boolean;
  visualTheme?: 'classic' | 'retro-comic' | 'cyber-grid';
}

export interface AdminProfessorItem {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  cpfCnpj?: string | null;
  isAdmin: boolean;
  planType: 'trial' | 'monthly' | 'annual' | 'lifetime' | string;
  subscriptionStatus: 'trial' | 'active' | 'expired' | 'blocked' | string;
  trialEndsAt?: string | null;
  subscriptionExpiresAt?: string | null;
  daysRemaining: number;
  isWriteAllowed: boolean;
  studentsCount: number;
  activeStudentsCount: number;
  lessonsCount: number;
  activitiesCount: number;
  totalPaidAmount: number;
  storageTotalBytes?: number;
  storageDatabaseBytes?: number;
  storageMediaBytes?: number;
  storageContentBytes?: number;
  createdAt: string;
}

export interface AdminSubscriptionItem {
  id: string;
  professorId: string;
  professorName: string;
  professorEmail: string;
  planType: string;
  price: number;
  status: string;
  billingType: string;
  startDate: string;
  endDate?: string | null;
  paymentGatewayId?: string | null;
  invoiceUrl?: string | null;
  createdAt: string;
}

export interface AdminDashboardData {
  totalProfessors: number;
  activeSubscribersCount: number;
  monthlySubscribersCount: number;
  annualSubscribersCount: number;
  lifetimeSubscribersCount: number;
  trialProfessorsCount: number;
  expiredOrBlockedCount: number;
  mrr: number;
  arr: number;
  totalPlatformRevenue: number;
  totalPlatformStudents: number;
  totalPlatformLessons: number;
  totalPlatformActivities: number;
  databaseTotalSizeBytes?: number;
  schemaTotalSizeBytes?: number;
  uploadsDiskSizeBytes?: number;
  totalProfessorsStorageBytes?: number;
  gatewayConfigured?: boolean;
  gatewayEnvironment?: 'production' | 'sandbox' | 'none' | string;
  maskedGatewayKey?: string | null;
  professors: AdminProfessorItem[];
  recentSubscriptions: AdminSubscriptionItem[];
}

export interface SubscriptionHistoryItem {
  id: string;
  planType: 'monthly' | 'annual' | string;
  price: number;
  status: 'pending' | 'active' | 'overdue' | 'canceled' | string;
  billingType: string;
  startDate: string;
  endDate?: string | null;
  invoiceUrl?: string | null;
  pixQrCodeImage?: string | null;
  pixCopyPaste?: string | null;
  createdAt: string;
}

export interface SubscriptionSummary {
  planType: string;
  subscriptionStatus: 'trial' | 'active' | 'expired' | 'overdue' | 'canceled';
  trialEndsAt?: string | null;
  subscriptionExpiresAt?: string | null;
  daysRemaining: number;
  isWriteAllowed: boolean;
  cpfCnpj?: string | null;
  gatewayConfigured: boolean;
  history: SubscriptionHistoryItem[];
}

export interface SubscriptionCheckoutResponse {
  subscriptionId: string;
  planType: 'monthly' | 'annual';
  price: number;
  status: string;
  billingType: string;
  paymentGatewayId?: string | null;
  invoiceUrl?: string | null;
  pixQrCodeImage?: string | null;
  pixCopyPaste?: string | null;
  isSandboxOrDemo: boolean;
  gatewayMessage?: string | null;
}

export interface Student {
  id: string;
  professorId: string;
  subjectId: string;
  levelId: string;
  name: string;
  birthDate?: string;
  phone?: string;
  guardianName?: string;
  guardianPhone?: string;
  city?: string | null;
  state?: string | null;
  country?: string | null;
  observation?: string;
  monthlyPrice: number;
  paymentDueDay?: number | null;
  isActive: boolean;
  firstClassDate?: string | null;
  lastClassDate?: string | null;
  attendanceRate: number;
  averageGrade?: number | null;
  currentLevelStartedAt?: string | null;
  photoUrl?: string;
  subjectName?: string;
  levelName?: string;
  createdAt: string;
}

export interface StudentDetail extends Student {
  lessons: Lesson[];
  payments: MonthlyPayment[];
  exams: Exam[];
  exercises: Exercise[];
}

export interface Subject {
  id: string;
  name: string;
  studentCount: number;
  levels: Level[];
}

export interface Level {
  id: string;
  subjectId: string;
  name: string;
  studentCount: number;
  classSheets?: ClassSheet[];
}

export interface ClassSheet {
  id: string;
  levelId: string;
  levelName?: string;
  title: string;
  content: string;
  createdAt: string;
  updatedAt: string;
}

export interface Lesson {
  id: string;
  studentId: string;
  professorId: string;
  title: string;
  scheduledAt: string;
  durationMinutes: number;
  status: 'scheduled' | 'completed' | 'cancelled' | 'holiday';
  notes?: string;
  studentName?: string;
  subjectName?: string;
  levelName?: string;
  classGroupId?: string | null;
  groupLessonId?: string | null;
  classGroupName?: string | null;
  lastLessonDate?: string;
  lastLessonTitle?: string;
  lastLessonNotes?: string;
  createdAt: string;
}

export interface MonthlyPayment {
  id: string;
  studentId: string;
  month: number;
  year: number;
  amount: number;
  isPaid: boolean;
  paidAt?: string;
  studentName?: string;
}

export interface Exam {
  id: string;
  studentId: string;
  title: string;
  scheduledAt: string;
  notes?: string;
  grade?: number | null;
  maxGrade: number;
  studentName?: string;
  createdAt: string;
}

export interface Exercise {
  id: string;
  studentId: string;
  title: string;
  scheduledAt: string;
  notes?: string;
  grade?: number | null;
  maxGrade: number;
  studentName?: string;
  createdAt: string;
}

export interface ScheduleEntry {
  id: string;
  professorId: string;
  studentId: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  frequency?: 'weekly' | 'biweekly' | 'monthly' | string;
  isRecurring: boolean;
  validFrom: string;
  validUntil?: string | null;
  studentName?: string;
}

export interface Holiday {
  id: string;
  name: string;
  date?: string;
  isVacationPeriod: boolean;
  vacationStart?: string;
  vacationEnd?: string;
}

export interface LessonStatusStat {
  status: string;
  label: string;
  count: number;
  hours: number;
  percentage: number;
}

export interface DashboardData {
  totalStudents: number;
  activeStudentsCount: number;
  archivedStudentsCount: number;
  monthlyLessonsCount: number;
  yearlyLessonsCount: number;
  monthlyWorkloadHours: number;
  yearlyWorkloadHours: number;
  todayLessons: Lesson[];
  nextUpcomingLesson: Lesson | null;
  birthdayStudents: BirthdayStudent[];
  averageAttendanceRate: number;
  subjectStats: SubjectStat[];
  monthlyLessonStatusStats: LessonStatusStat[];
  yearlyLessonStatusStats: LessonStatusStat[];
  monthlyEffectivenessRate: number;
  yearlyEffectivenessRate: number;
  pendingPreviousLessons: Lesson[];
  pendingCorrections: PendingCorrection[];
  completedActivities: CompletedActivity[];
  pendingPayments: PendingPayment[];
  unreadMessages?: StudentUnreadSummary[];
  totalUnreadMessagesCount?: number;
}

export interface CompletedActivity {
  studentActivityId: string;
  studentId: string;
  studentName: string;
  activityTitle: string;
  completedAt?: string;
  grade?: number | null;
  maxGrade: number;
}

export interface PendingPayment {
  studentId: string;
  studentName: string;
  monthlyPrice: number;
}

export interface PendingCorrection {
  studentActivityId: string;
  studentId: string;
  studentName: string;
  activityTitle: string;
  submittedAt?: string;
}

export interface BirthdayStudent {
  studentId: string;
  studentName: string;
  birthDay: number;
  age: number;
}

export interface FinanceData {
  totalRevenue: number;
  monthlyRevenue: number;
  yearlyRevenue: number;
  revenueProgression: {
    monthName: string;
    month: number;
    year: number;
    amount: number;
  }[];
  revenueBySubject: {
    subjectName: string;
    amount: number;
  }[];
  studentPaymentStatuses: {
    paymentId?: string | null;
    studentId: string;
    studentName: string;
    subjectName?: string;
    levelName?: string;
    monthlyPrice: number;
    isPaid: boolean;
    amountPaid: number;
  }[];
  manualEntries?: {
    id: string;
    amount: number;
    date: string;
    month: number;
    year: number;
    description: string;
  }[];
}

export interface SubjectStat {
  subjectId: string;
  subjectName: string;
  studentCount: number;
}

export interface AuthResponse {
  token: string;
  professor: Professor;
}

export interface TemplateQuestion {
  id: string;
  questionText: string;
  questionType: 'multiple_choice' | 'writing' | 'text_block';
  optionA?: string | null;
  optionB?: string | null;
  optionC?: string | null;
  optionD?: string | null;
  correctOption?: string | null;
  weight: number;
  audioUrl?: string | null;
  audioAnswerMode?: 'none' | 'optional' | 'required';
  createdAt?: string;
}

export interface TemplateActivity {
  id: string;
  title: string;
  subjectId: string;
  subjectName: string;
  levelId: string;
  levelName: string;
  type: 'exam' | 'exercise';
  createdAt: string;
  maxGrade: number;
  questions: TemplateQuestion[];
}

export interface StudentAnswer {
  id: string;
  questionText: string;
  questionType: 'multiple_choice' | 'writing' | 'text_block';
  optionA?: string | null;
  optionB?: string | null;
  optionC?: string | null;
  optionD?: string | null;
  correctOption?: string | null;
  selectedOption?: string | null;
  writtenAnswer?: string | null;
  evaluationMention?: string | null;
  evaluationScore?: number | null;
  weight: number;
  evaluationNotes?: string | null;
  audioUrl?: string | null;
  audioAnswerMode?: 'none' | 'optional' | 'required';
  studentAudioUrl?: string | null;
  createdAt?: string;
}

export interface StudentActivity {
  id: string;
  studentId: string;
  studentName: string;
  templateActivityId: string;
  title: string;
  type: 'exam' | 'exercise';
  scheduledAt: string;
  completedAt?: string | null;
  grade?: number | null;
  maxGrade: number;
  status: 'pending' | 'completed' | 'corrigir';
  answers: StudentAnswer[];
}

export interface Certificate {
  id: string;
  studentId: string;
  studentName?: string;
  title: string;
  description?: string | null;
  fileUrl: string;
  fileType: 'image' | 'pdf';
  fileName?: string | null;
  issueDate: string;
  createdAt: string;
}

export interface ChatMessage {
  id: string;
  studentId: string;
  professorId: string;
  senderType: 'student' | 'professor';
  content: string;
  createdAt: string;
  isReadByProfessor: boolean;
  isReadByStudent: boolean;
}

export interface StudentUnreadSummary {
  studentId: string;
  studentName: string;
  studentPhotoUrl?: string | null;
  unreadCount: number;
  lastMessageContent: string;
  lastMessageDate: string;
}


export interface ClassGroupMember {
  studentId: string;
  name: string;
  photoUrl?: string | null;
  isActive: boolean;
  subjectName?: string | null;
  levelName?: string | null;
  attendanceRate: number;
  averageGrade?: number | null;
  joinedAt: string;
}

export interface ClassGroup {
  id: string;
  professorId: string;
  subjectId: string;
  levelId: string;
  name: string;
  description?: string | null;
  subjectName?: string | null;
  levelName?: string | null;
  isActive: boolean;
  membersCount: number;
  attendanceRate: number;
  averageGrade?: number | null;
  membersPreview: ClassGroupMember[];
  createdAt: string;
}

export interface ClassGroupLessonAttendance {
  lessonId: string;
  studentId: string;
  studentName: string;
  studentPhotoUrl?: string | null;
  status: 'scheduled' | 'completed' | 'cancelled' | 'holiday';
}

export interface ClassGroupLesson {
  groupLessonId: string;
  classGroupId: string;
  title?: string | null;
  scheduledAt: string;
  durationMinutes: number;
  status: 'scheduled' | 'completed' | 'cancelled' | 'holiday';
  notes?: string | null;
  presentCount: number;
  absentCount: number;
  totalCount: number;
  attendances: ClassGroupLessonAttendance[];
}

export interface ClassGroupSchedule {
  groupScheduleId: string;
  classGroupId: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  frequency: string;
  isRecurring: boolean;
  validFrom: string;
  validUntil?: string | null;
  studentCount: number;
}

export interface ClassGroupOnlineActivityItem {
  studentActivityId: string;
  studentId: string;
  studentName: string;
  studentPhotoUrl?: string | null;
  status: 'pending' | 'completed' | 'corrigir';
  grade?: number | null;
  maxGrade: number;
  completedAt?: string | null;
}

export interface ClassGroupOnlineActivityBatch {
  batchId: string;
  templateActivityId: string;
  title: string;
  type: 'exam' | 'exercise';
  scheduledAt: string;
  maxGrade: number;
  totalStudents: number;
  completedCount: number;
  pendingGradingCount: number;
  averageGrade?: number | null;
  items: ClassGroupOnlineActivityItem[];
}

export interface ClassGroupManualAssessmentItem {
  id: string;
  studentId: string;
  studentName: string;
  studentPhotoUrl?: string | null;
  grade?: number | null;
  maxGrade: number;
  notes?: string | null;
}

export interface ClassGroupManualAssessmentBatch {
  batchId: string;
  assessmentType: 'exam' | 'exercise';
  title: string;
  scheduledAt: string;
  maxGrade: number;
  notes?: string | null;
  totalStudents: number;
  gradedCount: number;
  averageGrade?: number | null;
  items: ClassGroupManualAssessmentItem[];
}

export interface ClassGroupDetail extends ClassGroup {
  members: ClassGroupMember[];
  lessons: ClassGroupLesson[];
  schedules: ClassGroupSchedule[];
  onlineActivities: ClassGroupOnlineActivityBatch[];
  manualAssessments: ClassGroupManualAssessmentBatch[];
  releasedSheetIds: string[];
}


export interface StudentLevelHistoryAssessment {
  id: string;
  title: string;
  type: 'exam' | 'exercise';
  isOnline: boolean;
  scheduledAt: string;
  completedAt?: string | null;
  grade?: number | null;
  maxGrade: number;
  status: string;
}

export interface StudentLevelHistoryItem {
  id: string;
  studentId: string;
  subjectId: string;
  subjectName: string;
  levelId: string;
  levelName: string;
  startedAt: string;
  endedAt?: string | null;
  isCurrent: boolean;
  notes?: string | null;
  totalLessons: number;
  completedLessons: number;
  cancelledLessons: number;
  attendanceRate: number;
  assessmentsCount: number;
  averageGrade?: number | null;
  assessments: StudentLevelHistoryAssessment[];
}
