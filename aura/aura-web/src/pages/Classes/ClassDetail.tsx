import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  MdGroups, MdCalendarToday, MdSchedule, MdAssignmentTurnedIn, MdSchool,
  MdAdd, MdEdit, MdDelete, MdCheck, MdCheckCircle, MdCancel, MdPercent,
  MdEmojiEvents, MdMenuBook, MdOpenInNew, MdPersonAdd, MdPersonRemove,
  MdExpandMore, MdExpandLess, MdShare, MdEventBusy, MdSwapVert
} from 'react-icons/md';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import Avatar from '../../components/ui/Avatar';
import Modal from '../../components/ui/Modal';
import Input, { TextArea } from '../../components/ui/Input';
import GradeCircle from '../../components/ui/GradeCircle';
import { classGroupService } from '../../services/classGroupService';
import { studentService } from '../../services/studentService';
import { subjectService, levelService, classSheetService } from '../../services/dataServices';
import { activityService } from '../../services/activityService';
import type {
  ClassGroupDetail, ClassGroupLesson, ClassGroupSchedule,
  ClassGroupManualAssessmentBatch, Student, Subject, Level,
  TemplateActivity, ClassSheet
} from '../../types';
import toast from 'react-hot-toast';
import './ClassDetail.css';

const DAYS_OF_WEEK = [
  'Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira',
  'Quinta-feira', 'Sexta-feira', 'Sábado'
];

const FREQUENCY_LABELS: Record<string, string> = {
  weekly: 'Semanal',
  biweekly: 'Quinzenal',
  monthly: 'Mensal',
};

type ClassTab = 'members' | 'lessons' | 'schedules' | 'activities' | 'sheets';

export default function ClassDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [classGroup, setClassGroup] = useState<ClassGroupDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<ClassTab>('lessons');

  // Edit class modal
  const [editClassOpen, setEditClassOpen] = useState(false);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [editLevels, setEditLevels] = useState<Level[]>([]);
  const [savingClass, setSavingClass] = useState(false);
  const [classForm, setClassForm] = useState({
    name: '',
    subjectId: '',
    levelId: '',
    description: '',
    isActive: 'true',
  });

  // Add members modal
  const [addMembersOpen, setAddMembersOpen] = useState(false);
  const [allStudents, setAllStudents] = useState<Student[]>([]);
  const [memberSearch, setMemberSearch] = useState('');
  const [selectedToAdd, setSelectedToAdd] = useState<string[]>([]);
  const [syncSchedulesOnAdd, setSyncSchedulesOnAdd] = useState(true);
  const [savingMembers, setSavingMembers] = useState(false);

  // Lesson modal (shared notes/time + individual attendance — all present by default!)
  const [selectedMonth, setSelectedMonth] = useState<string>(format(new Date(), 'MM'));
  const [selectedYear, setSelectedYear] = useState<string>(format(new Date(), 'yyyy'));
  const [lessonSortOrder, setLessonSortOrder] = useState<'asc' | 'desc'>('asc');
  const [lessonModalOpen, setLessonModalOpen] = useState(false);
  const [editingLesson, setEditingLesson] = useState<ClassGroupLesson | null>(null);
  const [lessonDate, setLessonDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [lessonStartTime, setLessonStartTime] = useState('18:00');
  const [lessonEndTime, setLessonEndTime] = useState('19:00');
  const [lessonTitle, setLessonTitle] = useState('');
  const [lessonStatus, setLessonStatus] = useState<'scheduled' | 'completed' | 'cancelled' | 'holiday'>('scheduled');
  const [lessonNotes, setLessonNotes] = useState('');
  // Map of studentId -> isPresent (true = completed, false = cancelled). All true by default!
  const [presentMap, setPresentMap] = useState<Record<string, boolean>>({});
  const [savingLesson, setSavingLesson] = useState(false);

  // Schedule modal
  const [scheduleModalOpen, setScheduleModalOpen] = useState(false);
  const [editingSchedule, setEditingSchedule] = useState<ClassGroupSchedule | null>(null);
  const [schDayOfWeek, setSchDayOfWeek] = useState(1);
  const [schStartTime, setSchStartTime] = useState('18:00');
  const [schEndTime, setSchEndTime] = useState('19:00');
  const [schFrequency, setSchFrequency] = useState('weekly');
  const [schValidFrom, setSchValidFrom] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [schValidUntil, setSchValidUntil] = useState('');
  const [savingSchedule, setSavingSchedule] = useState(false);

  // End schedule modal
  const [endScheduleTarget, setEndScheduleTarget] = useState<ClassGroupSchedule | null>(null);
  const [endScheduleDate, setEndScheduleDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [endingSchedule, setEndingSchedule] = useState(false);

  // Assign online activity modal
  const [assignOnlineOpen, setAssignOnlineOpen] = useState(false);
  const [templates, setTemplates] = useState<TemplateActivity[]>([]);
  const [selectedTemplateId, setSelectedTemplateId] = useState('');
  const [assigningOnline, setAssigningOnline] = useState(false);
  const [expandedOnlineBatches, setExpandedOnlineBatches] = useState<string[]>([]);

  // Manual assessment modal (create + individual grades)
  const [manualModalOpen, setManualModalOpen] = useState(false);
  const [editingManualBatch, setEditingManualBatch] = useState<ClassGroupManualAssessmentBatch | null>(null);
  const [manualType, setManualType] = useState<'exam' | 'exercise'>('exam');
  const [manualTitle, setManualTitle] = useState('');
  const [manualDate, setManualDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [manualMaxGrade, setManualMaxGrade] = useState('10');
  const [manualNotes, setManualNotes] = useState('');
  const [manualGradesMap, setManualGradesMap] = useState<Record<string, string>>({});
  const [savingManual, setSavingManual] = useState(false);
  const [expandedManualBatches, setExpandedManualBatches] = useState<string[]>([]);

  // Sheets tab state
  const [sheetsByLevel, setSheetsByLevel] = useState<{ levelId: string; levelName: string; sheets: ClassSheet[] }[]>([]);
  const [loadingSheets, setLoadingSheets] = useState(false);
  const [togglingSheetId, setTogglingSheetId] = useState<string | null>(null);

  const loadClassDetail = async () => {
    if (!id) return;
    try {
      const res = await classGroupService.getDetail(id);
      setClassGroup(res.data);
    } catch {
      toast.error('Erro ao carregar turma.');
      navigate('/classes');
    }
    setLoading(false);
  };

  useEffect(() => {
    loadClassDetail();
  }, [id]);

  // Load sheets when switching to sheets tab
  useEffect(() => {
    if (tab !== 'sheets' || !classGroup) return;
    const loadSheets = async () => {
      setLoadingSheets(true);
      try {
        const lvlRes = await levelService.getBySubject(classGroup.subjectId);
        const lvls: Level[] = lvlRes.data || [];
        const groups = await Promise.all(
          lvls.map(async lvl => {
            try {
              const sRes = await classSheetService.getByLevel(lvl.id);
              return { levelId: lvl.id, levelName: lvl.name, sheets: sRes.data || [] };
            } catch {
              return { levelId: lvl.id, levelName: lvl.name, sheets: [] };
            }
          })
        );
        setSheetsByLevel(groups.filter(g => g.sheets.length > 0));
      } catch {
        setSheetsByLevel([]);
      }
      setLoadingSheets(false);
    };
    loadSheets();
  }, [tab, classGroup?.subjectId]);

  // --- Edit Class ---
  const openEditClassModal = async () => {
    if (!classGroup) return;
    setClassForm({
      name: classGroup.name,
      subjectId: classGroup.subjectId,
      levelId: classGroup.levelId,
      description: classGroup.description || '',
      isActive: String(classGroup.isActive),
    });
    try {
      const [subRes, lvlRes] = await Promise.all([
        subjectService.getAll(),
        levelService.getBySubject(classGroup.subjectId),
      ]);
      setSubjects(subRes.data || []);
      setEditLevels(lvlRes.data || []);
    } catch {}
    setEditClassOpen(true);
  };

  const handleSaveClass = async (e: FormEvent) => {
    e.preventDefault();
    if (!id || !classForm.name.trim()) return;
    setSavingClass(true);
    try {
      await classGroupService.update(id, {
        name: classForm.name.trim(),
        subjectId: classForm.subjectId || undefined,
        levelId: classForm.levelId || undefined,
        description: classForm.description,
        isActive: classForm.isActive === 'true',
      });
      toast.success('Turma atualizada!');
      setEditClassOpen(false);
      loadClassDetail();
    } catch {
      toast.error('Erro ao atualizar turma.');
    }
    setSavingClass(false);
  };

  const handleDeleteClass = async () => {
    if (!id) return;
    if (!window.confirm('Deseja excluir esta turma? O histórico anterior dos alunos será mantido, mas horários futuros vinculados à turma serão encerrados.')) return;
    try {
      await classGroupService.delete(id);
      toast.success('Turma excluída.');
      navigate('/classes');
    } catch {
      toast.error('Erro ao excluir turma.');
    }
  };

  // --- Members ---
  const openAddMembersModal = async () => {
    try {
      const res = await studentService.getAll();
      setAllStudents(res.data || []);
    } catch {}
    setSelectedToAdd([]);
    setMemberSearch('');
    setSyncSchedulesOnAdd(true);
    setAddMembersOpen(true);
  };

  const handleAddMembers = async () => {
    if (!id || selectedToAdd.length === 0) return;
    setSavingMembers(true);
    try {
      const res = await classGroupService.addMembers(id, selectedToAdd, syncSchedulesOnAdd);
      setClassGroup(res.data);
      toast.success(`${selectedToAdd.length} aluno(s) adicionado(s) à turma!`);
      setAddMembersOpen(false);
    } catch {
      toast.error('Erro ao adicionar alunos.');
    }
    setSavingMembers(false);
  };

  const handleRemoveMember = async (studentId: string, studentName: string) => {
    if (!id) return;
    if (!window.confirm(`Remover "${studentName}" desta turma? O histórico anterior do aluno permanece salvo.`)) return;
    try {
      await classGroupService.removeMember(id, studentId);
      toast.success(`${studentName} removido(a) da turma.`);
      loadClassDetail();
    } catch {
      toast.error('Erro ao remover aluno.');
    }
  };

  // --- Lessons (with individual attendance, all present by default) ---
  const openNewLessonModal = () => {
    if (!classGroup) return;
    setEditingLesson(null);
    setLessonDate(format(new Date(), 'yyyy-MM-dd'));
    setLessonStartTime('18:00');
    setLessonEndTime('19:00');
    setLessonTitle(`Aula - ${classGroup.name}`);
    setLessonStatus('completed');
    setLessonNotes('');
    // Todos presentes por padrão!
    const initialPresent: Record<string, boolean> = {};
    classGroup.members.filter(m => m.isActive).forEach(m => {
      initialPresent[m.studentId] = true;
    });
    setPresentMap(initialPresent);
    setLessonModalOpen(true);
  };

  const openEditLessonModal = (lesson: ClassGroupLesson) => {
    setEditingLesson(lesson);
    const start = new Date(lesson.scheduledAt);
    const end = new Date(start.getTime() + (lesson.durationMinutes || 60) * 60000);
    setLessonDate(format(start, 'yyyy-MM-dd'));
    setLessonStartTime(format(start, 'HH:mm'));
    setLessonEndTime(format(end, 'HH:mm'));
    setLessonTitle(lesson.title || '');
    setLessonStatus(lesson.status);
    setLessonNotes(lesson.notes || '');

    // Se a aula já foi concluída, respeita quem faltou; se está agendada, já deixa todos marcados como presentes por padrão
    const map: Record<string, boolean> = {};
    lesson.attendances.forEach(a => {
      map[a.studentId] = lesson.status === 'completed' ? a.status === 'completed' : true;
    });
    setPresentMap(map);
    setLessonModalOpen(true);
  };

  const handleSaveLesson = async (e?: FormEvent, forceStatus?: 'scheduled' | 'completed' | 'cancelled' | 'holiday') => {
    if (e) e.preventDefault();
    if (!id || !classGroup) return;

    const effectiveStatus = forceStatus || lessonStatus;

    const [sh, sm] = lessonStartTime.split(':').map(Number);
    const [eh, em] = lessonEndTime.split(':').map(Number);
    let diff = (eh * 60 + em) - (sh * 60 + sm);
    if (diff <= 0) diff = 60;

    const scheduledAt = `${lessonDate}T${lessonStartTime}:00`;
    const memberIds = editingLesson
      ? editingLesson.attendances.map(a => a.studentId)
      : classGroup.members.filter(m => m.isActive).map(m => m.studentId);

    const attendances = effectiveStatus === 'completed'
      ? memberIds.map(sid => ({
          studentId: sid,
          status: presentMap[sid] === false ? 'cancelled' : 'completed',
        }))
      : memberIds.map(sid => ({
          studentId: sid,
          status: effectiveStatus,
        }));

    setSavingLesson(true);
    try {
      if (editingLesson) {
        await classGroupService.updateLesson(id, editingLesson.groupLessonId, {
          title: lessonTitle,
          scheduledAt,
          durationMinutes: diff,
          status: effectiveStatus,
          notes: lessonNotes,
          attendances,
        });
        toast.success('Aula e chamada atualizadas para toda a turma!');
      } else {
        await classGroupService.createLesson(id, {
          title: lessonTitle,
          scheduledAt,
          durationMinutes: diff,
          status: effectiveStatus,
          notes: lessonNotes,
          attendances,
        });
        toast.success('Aula registrada e replicada para todos os alunos da turma!');
      }
      setLessonModalOpen(false);
      loadClassDetail();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Erro ao salvar aula da turma.');
    }
    setSavingLesson(false);
  };

  const handleDeleteLesson = async (groupLessonId: string) => {
    if (!id) return;
    if (!window.confirm('Excluir esta aula de todos os alunos da turma?')) return;
    try {
      await classGroupService.deleteLesson(id, groupLessonId);
      toast.success('Aula removida da turma.');
      loadClassDetail();
    } catch {
      toast.error('Erro ao excluir aula.');
    }
  };

  // --- Schedules ---
  const openNewScheduleModal = () => {
    setEditingSchedule(null);
    setSchDayOfWeek(1);
    setSchStartTime('18:00');
    setSchEndTime('19:00');
    setSchFrequency('weekly');
    setSchValidFrom(format(new Date(), 'yyyy-MM-dd'));
    setSchValidUntil('');
    setScheduleModalOpen(true);
  };

  const openEditScheduleModal = (sch: ClassGroupSchedule) => {
    setEditingSchedule(sch);
    setSchDayOfWeek(sch.dayOfWeek);
    setSchStartTime(sch.startTime);
    setSchEndTime(sch.endTime);
    setSchFrequency(sch.frequency || 'weekly');
    setSchValidFrom(sch.validFrom.substring(0, 10));
    setSchValidUntil(sch.validUntil ? sch.validUntil.substring(0, 10) : '');
    setScheduleModalOpen(true);
  };

  const handleSaveSchedule = async (e: FormEvent) => {
    e.preventDefault();
    if (!id) return;
    setSavingSchedule(true);
    try {
      const payload = {
        dayOfWeek: schDayOfWeek,
        startTime: schStartTime,
        endTime: schEndTime,
        frequency: schFrequency,
        isRecurring: true,
        validFrom: `${schValidFrom}T00:00:00`,
        validUntil: schValidUntil ? `${schValidUntil}T00:00:00` : null,
      };
      if (editingSchedule) {
        await classGroupService.updateSchedule(id, editingSchedule.groupScheduleId, payload);
        toast.success('Horário atualizado para toda a turma!');
      } else {
        await classGroupService.createSchedule(id, payload);
        toast.success('Horário criado e replicado para todos os alunos!');
      }
      setScheduleModalOpen(false);
      loadClassDetail();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Erro ao salvar horário.');
    }
    setSavingSchedule(false);
  };

  const handleEndSchedule = async () => {
    if (!id || !endScheduleTarget) return;
    setEndingSchedule(true);
    try {
      await classGroupService.endSchedule(id, endScheduleTarget.groupScheduleId, `${endScheduleDate}T00:00:00`);
      toast.success('Vigência do horário encerrada.');
      setEndScheduleTarget(null);
      loadClassDetail();
    } catch {
      toast.error('Erro ao encerrar horário.');
    }
    setEndingSchedule(false);
  };

  const handleDeleteSchedule = async (groupScheduleId: string) => {
    if (!id) return;
    if (!window.confirm('Excluir este horário e suas aulas futuras para toda a turma?')) return;
    try {
      await classGroupService.deleteSchedule(id, groupScheduleId);
      toast.success('Horário excluído.');
      loadClassDetail();
    } catch {
      toast.error('Erro ao excluir horário.');
    }
  };

  // --- Online Activities ---
  const openAssignOnlineModal = async () => {
    try {
      const res = await activityService.getTemplates();
      setTemplates(res.data || []);
    } catch {}
    setSelectedTemplateId('');
    setAssignOnlineOpen(true);
  };

  const handleAssignOnline = async (e: FormEvent) => {
    e.preventDefault();
    if (!id || !selectedTemplateId) return;
    setAssigningOnline(true);
    try {
      await classGroupService.assignOnlineActivity(id, selectedTemplateId);
      toast.success('Atividade online enviada individualmente para todos os alunos da turma!');
      setAssignOnlineOpen(false);
      loadClassDetail();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Erro ao atribuir atividade.');
    }
    setAssigningOnline(false);
  };

  const handleDeleteOnlineBatch = async (batchId: string) => {
    if (!id) return;
    if (!window.confirm('Excluir esta atividade online de todos os alunos da turma?')) return;
    try {
      await classGroupService.deleteOnlineActivityBatch(id, batchId);
      toast.success('Atividade removida.');
      loadClassDetail();
    } catch {
      toast.error('Erro ao excluir atividade.');
    }
  };

  // --- Manual Assessments (individual grades per student) ---
  const openNewManualModal = () => {
    if (!classGroup) return;
    setEditingManualBatch(null);
    setManualType('exam');
    setManualTitle('');
    setManualDate(format(new Date(), 'yyyy-MM-dd'));
    setManualMaxGrade('10');
    setManualNotes('');
    const initGrades: Record<string, string> = {};
    classGroup.members.filter(m => m.isActive).forEach(m => {
      initGrades[m.studentId] = '';
    });
    setManualGradesMap(initGrades);
    setManualModalOpen(true);
  };

  const openEditManualModal = (batch: ClassGroupManualAssessmentBatch) => {
    setEditingManualBatch(batch);
    setManualType(batch.assessmentType);
    setManualTitle(batch.title);
    setManualDate(batch.scheduledAt.substring(0, 10));
    setManualMaxGrade(String(batch.maxGrade));
    setManualNotes(batch.notes || '');
    const map: Record<string, string> = {};
    batch.items.forEach(it => {
      map[it.studentId] = it.grade !== null && it.grade !== undefined ? String(it.grade) : '';
    });
    setManualGradesMap(map);
    setManualModalOpen(true);
  };

  const handleSaveManual = async (e: FormEvent) => {
    e.preventDefault();
    if (!id || !classGroup || !manualTitle.trim()) return;
    setSavingManual(true);
    try {
      const studentGrades = Object.entries(manualGradesMap).map(([studentId, val]) => {
        const parsed = val.trim() === '' ? null : parseFloat(val.replace(',', '.'));
        return {
          studentId,
          grade: parsed !== null && !isNaN(parsed) ? parsed : null,
        };
      });

      if (editingManualBatch) {
        await classGroupService.updateManualAssessment(id, editingManualBatch.batchId, {
          assessmentType: manualType,
          title: manualTitle.trim(),
          scheduledAt: `${manualDate}T00:00:00`,
          maxGrade: parseFloat(manualMaxGrade) || 10,
          notes: manualNotes,
          studentGrades,
        });
        toast.success('Notas individuais atualizadas!');
      } else {
        await classGroupService.createManualAssessment(id, {
          assessmentType: manualType,
          title: manualTitle.trim(),
          scheduledAt: `${manualDate}T00:00:00`,
          maxGrade: parseFloat(manualMaxGrade) || 10,
          notes: manualNotes,
          studentGrades,
        });
        toast.success('Lançamento criado para toda a turma!');
      }
      setManualModalOpen(false);
      loadClassDetail();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Erro ao salvar lançamento.');
    }
    setSavingManual(false);
  };

  const handleDeleteManualBatch = async (batch: ClassGroupManualAssessmentBatch) => {
    if (!id) return;
    if (!window.confirm(`Excluir "${batch.title}" de todos os alunos da turma?`)) return;
    try {
      await classGroupService.deleteManualAssessment(id, batch.batchId, batch.assessmentType);
      toast.success('Lançamento excluído.');
      loadClassDetail();
    } catch {
      toast.error('Erro ao excluir lançamento.');
    }
  };

  // --- Sheets toggle ---
  const handleToggleSheet = async (sheetId: string) => {
    if (!id) return;
    setTogglingSheetId(sheetId);
    try {
      const res = await classGroupService.toggleSheet(id, sheetId);
      setClassGroup(prev => {
        if (!prev) return prev;
        const set = new Set(prev.releasedSheetIds);
        if (res.data.released) set.add(sheetId);
        else set.delete(sheetId);
        return { ...prev, releasedSheetIds: Array.from(set) };
      });
      toast.success(res.data.released ? 'Ficha liberada para toda a turma!' : 'Ficha ocultada da turma.');
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Erro ao alterar ficha.');
    }
    setTogglingSheetId(null);
  };

  if (loading || !classGroup) {
    return (
      <div className="page-loading" style={{ display: 'flex', justifyContent: 'center', padding: '60px' }}>
        <span className="loading-spinner" />
      </div>
    );
  }

  const memberIdsSet = new Set(classGroup.members.map(m => m.studentId));
  const availableStudentsToAdd = allStudents
    .filter(s => s.isActive && !memberIdsSet.has(s.id) && (!memberSearch.trim() || s.name.toLowerCase().includes(memberSearch.toLowerCase())))
    .sort((a, b) => a.name.localeCompare(b.name));

  const hasAvg = classGroup.averageGrade !== null && classGroup.averageGrade !== undefined;
  const gradePerfTier = !hasAvg
    ? 'grade-perf-none'
    : classGroup.averageGrade! >= 8
      ? 'grade-perf-green'
      : classGroup.averageGrade! >= 6
        ? 'grade-perf-yellow'
        : classGroup.averageGrade! >= 4
          ? 'grade-perf-orange'
          : 'grade-perf-red';

  const tabs: { key: ClassTab; icon: ReactNode; label: string; count: number }[] = [
    { key: 'members', icon: <MdGroups />, label: 'Alunos', count: classGroup.members.length },
    { key: 'lessons', icon: <MdCalendarToday />, label: 'Aulas', count: classGroup.lessons.length },
    { key: 'schedules', icon: <MdSchedule />, label: 'Horários', count: classGroup.schedules.length },
    {
      key: 'activities',
      icon: <MdAssignmentTurnedIn />,
      label: 'Provas & Exercícios',
      count: classGroup.onlineActivities.length + classGroup.manualAssessments.length,
    },
    { key: 'sheets', icon: <MdSchool />, label: 'Fichas', count: classGroup.releasedSheetIds.length },
  ];

  const attendanceStudentsList = editingLesson
    ? editingLesson.attendances.map(a => ({ id: a.studentId, name: a.studentName, photoUrl: a.studentPhotoUrl }))
    : classGroup.members.filter(m => m.isActive).map(m => ({ id: m.studentId, name: m.name, photoUrl: m.photoUrl }));

  const manualStudentsList = editingManualBatch
    ? editingManualBatch.items.map(it => ({ id: it.studentId, name: it.studentName, photoUrl: it.studentPhotoUrl }))
    : classGroup.members.filter(m => m.isActive).map(m => ({ id: m.studentId, name: m.name, photoUrl: m.photoUrl }));

  return (
    <div className="class-detail animate-fadeIn">
      {/* Header Card */}
      <Card variant="elevated" className="class-header-card animate-slideUp">
        <div className="class-header-top">
          <div className="class-emblem-large">
            <MdGroups />
          </div>

          <div className="class-header-info">
            <div className="class-header-title-row">
              <h2 className="class-header-name">{classGroup.name}</h2>
              <div className="class-header-actions">
                <button className="icon-btn" onClick={openEditClassModal} title="Editar Turma"><MdEdit /></button>
                <button className="icon-btn icon-btn-danger" onClick={handleDeleteClass} title="Excluir Turma"><MdDelete /></button>
              </div>
            </div>

            <div className="class-header-pills">
              <Badge variant={classGroup.isActive ? 'success' : 'danger'}>
                {classGroup.isActive ? 'Ativa' : 'Arquivada'}
              </Badge>
              {classGroup.subjectName && (
                <Badge variant="primary">
                  <MdMenuBook style={{ marginRight: '4px', verticalAlign: 'text-bottom' }} />
                  {classGroup.subjectName}
                </Badge>
              )}
              {classGroup.levelName && (
                <Badge variant="secondary">
                  <MdSchool style={{ marginRight: '4px', verticalAlign: 'text-bottom' }} />
                  {classGroup.levelName}
                </Badge>
              )}
              <Badge variant="info">{classGroup.membersCount} {classGroup.membersCount === 1 ? 'aluno' : 'alunos'}</Badge>
            </div>

            {classGroup.description && (
              <p className="class-header-description">{classGroup.description}</p>
            )}

            <div className="class-dials-row">
              <div className="metric-dial-item metric-dial-portal" onClick={() => setTab('members')} style={{ cursor: 'pointer' }}>
                <div className="metric-dial-circle"><MdGroups /></div>
                <span className="metric-dial-counter">{classGroup.membersCount}</span>
              </div>
              <div className="metric-dial-item metric-dial-total-att">
                <div className="metric-dial-circle"><MdPercent /></div>
                <span className="metric-dial-counter">{classGroup.attendanceRate}%</span>
              </div>
              <div className={`metric-dial-item metric-dial-grade ${gradePerfTier}`}>
                <div className="metric-dial-circle"><MdEmojiEvents /></div>
                <span className="metric-dial-counter">{hasAvg ? classGroup.averageGrade!.toFixed(1) : '--'}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="class-detail-tabs">
          {tabs.map(t => (
            <button
              key={t.key}
              type="button"
              className={`tab-btn ${tab === t.key ? 'tab-active' : ''}`}
              onClick={() => setTab(t.key)}
              title={t.label}
            >
              <span className="tab-icon">{t.icon}</span>
              <span className="tab-label">{t.label}</span>
              <span className="tab-count">{t.count}</span>
            </button>
          ))}
        </div>
      </Card>

      {/* TAB 1: ALUNOS */}
      {tab === 'members' && (
        <div className="class-tab-panel animate-fadeIn">
          <div className="tab-toolbar">
            <h3 style={{ margin: 0, fontSize: '16px' }}>Alunos da Turma</h3>
            <button type="button" className="round-add-btn" onClick={openAddMembersModal} title="Adicionar Alunos à Turma">
              <MdPersonAdd />
            </button>
          </div>

          {classGroup.members.length === 0 ? (
            <Card className="empty-state">
              <MdGroups className="empty-icon" />
              <p>Nenhum aluno vinculado a esta turma ainda.</p>
              <Button icon={<MdPersonAdd />} onClick={openAddMembersModal}>Adicionar Alunos</Button>
            </Card>
          ) : (
            <div className="class-members-list">
              {classGroup.members.map(m => {
                const attTier = m.attendanceRate >= 80 ? 'metric-green' : m.attendanceRate >= 60 ? 'metric-yellow' : 'metric-red';
                const mHasAvg = m.averageGrade !== null && m.averageGrade !== undefined;
                const mGradeTier = !mHasAvg
                  ? 'metric-none'
                  : m.averageGrade! >= 8
                    ? 'metric-green'
                    : m.averageGrade! >= 6
                      ? 'metric-yellow'
                      : m.averageGrade! >= 4
                        ? 'metric-orange'
                        : 'metric-red';

                return (
                  <Card
                    key={m.studentId}
                    hoverable
                    className="class-member-card"
                    onClick={() => navigate(`/students/${m.studentId}`)}
                  >
                    <div className="class-member-left">
                      <Avatar src={m.photoUrl || undefined} name={m.name} size="md" shape="circle" />
                      <div className="class-member-info">
                        <strong>{m.name}</strong>
                        <div className="class-member-sub">
                          {m.subjectName && <Badge variant="primary">{m.subjectName}</Badge>}
                          {m.levelName && <Badge variant="secondary">{m.levelName}</Badge>}
                          {!m.isActive && <Badge variant="danger">Arquivado</Badge>}
                        </div>
                      </div>
                    </div>

                    <div className="class-member-right" onClick={e => e.stopPropagation()}>
                      <span className={`student-metric-chip ${attTier}`} title={`Presença individual: ${m.attendanceRate}%`}>
                        <MdPercent className="student-metric-icon" />
                        <span>{m.attendanceRate}</span>
                      </span>
                      <span className={`student-metric-chip ${mGradeTier}`} title={mHasAvg ? `Média individual: ${m.averageGrade!.toFixed(1)}` : 'Sem notas'}>
                        <MdEmojiEvents className="student-metric-icon" />
                        <span>{mHasAvg ? m.averageGrade!.toFixed(1) : '--'}</span>
                      </span>
                      <button
                        className="icon-btn icon-btn-danger"
                        title="Remover aluno da turma"
                        onClick={() => handleRemoveMember(m.studentId, m.name)}
                      >
                        <MdPersonRemove />
                      </button>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: AULAS */}
      {tab === 'lessons' && (() => {
        const availableYears = Array.from(new Set(
          classGroup.lessons.map(l => format(new Date(l.scheduledAt), 'yyyy'))
        )).sort().reverse();

        const monthsList = [
          { value: '01', label: 'Jan' },
          { value: '02', label: 'Fev' },
          { value: '03', label: 'Mar' },
          { value: '04', label: 'Abr' },
          { value: '05', label: 'Mai' },
          { value: '06', label: 'Jun' },
          { value: '07', label: 'Jul' },
          { value: '08', label: 'Ago' },
          { value: '09', label: 'Set' },
          { value: '10', label: 'Out' },
          { value: '11', label: 'Nov' },
          { value: '12', label: 'Dez' },
        ];

        const filteredLessons = classGroup.lessons
          .filter(l => {
            const d = new Date(l.scheduledAt);
            const m = format(d, 'MM');
            const y = format(d, 'yyyy');
            const monthMatch = selectedMonth === 'all' || m === selectedMonth;
            const yearMatch = selectedYear === 'all' || y === selectedYear;
            return monthMatch && yearMatch;
          })
          .sort((a, b) => {
            const timeA = new Date(a.scheduledAt).getTime();
            const timeB = new Date(b.scheduledAt).getTime();
            return lessonSortOrder === 'desc' ? timeB - timeA : timeA - timeB;
          });

        return (
          <div className="class-tab-panel animate-fadeIn">
            <div className="tab-toolbar" style={{ display: 'flex', flexDirection: 'row', flexWrap: 'wrap', gap: '8px', alignItems: 'center', justifyContent: 'flex-start', width: '100%', marginBottom: '4px' }}>
              <Button
                icon={<MdAdd />}
                size="sm"
                onClick={openNewLessonModal}
                style={{ height: '36px', padding: '0 12px', fontSize: '13px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', whiteSpace: 'nowrap' }}
              >
                Aula Extra
              </Button>

              <select
                className="input-field"
                style={{ height: '36px', padding: '0 8px', fontSize: '13px', width: 'auto', minWidth: '82px', boxSizing: 'border-box' }}
                value={selectedMonth}
                onChange={e => setSelectedMonth(e.target.value)}
              >
                <option value="all">Mês</option>
                {monthsList.map(m => (
                  <option key={m.value} value={m.value}>{m.label}</option>
                ))}
              </select>

              <select
                className="input-field"
                style={{ height: '36px', padding: '0 8px', fontSize: '13px', width: 'auto', minWidth: '75px', boxSizing: 'border-box' }}
                value={selectedYear}
                onChange={e => setSelectedYear(e.target.value)}
              >
                <option value="all">Ano</option>
                {availableYears.map(y => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </select>

              <Button
                variant="outline"
                size="sm"
                onClick={() => setLessonSortOrder(prev => prev === 'asc' ? 'desc' : 'asc')}
                style={{ height: '36px', width: '36px', padding: '0', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                title={lessonSortOrder === 'desc' ? 'Exibindo decrescente. Clique para crescente.' : 'Exibindo crescente. Clique para decrescente.'}
              >
                <MdSwapVert style={{ fontSize: '18px' }} />
              </Button>
            </div>

            <div style={{ display: 'block', width: '100%', textAlign: 'left', marginBottom: '6px' }}>
              <span className="tab-toolbar-info" style={{ fontSize: '12px', color: 'var(--text-muted)', fontWeight: 500 }}>
                Exibindo {filteredLessons.length} de {classGroup.lessons.length} aula(s)
              </span>
            </div>

            {filteredLessons.length === 0 ? (
              <Card variant="outlined" style={{ textAlign: 'center', padding: 'var(--space-xl)', color: 'var(--text-muted)' }}>
                <p style={{ margin: 0 }}>Nenhuma aula encontrada para os filtros selecionados.</p>
              </Card>
            ) : (
              <div className="detail-list">
                {filteredLessons.map(lesson => {
                  const start = new Date(lesson.scheduledAt);
                  const end = new Date(start.getTime() + (lesson.durationMinutes || 60) * 60000);
                  const formattedTitle = `${format(start, "eeee, dd/MM/yyyy", { locale: ptBR })} das ${format(start, 'HH:mm')} às ${format(end, 'HH:mm')}`;
                  const capitalizedTitle = formattedTitle.charAt(0).toUpperCase() + formattedTitle.slice(1);

                  return (
                    <Card
                      key={lesson.groupLessonId}
                      className={`detail-item clickable status-${lesson.status} class-lesson-card`}
                      onClick={() => openEditLessonModal(lesson)}
                    >
                      <div className="class-lesson-left">
                        <div className="class-lesson-header-row">
                          <strong className="lesson-title">{capitalizedTitle}</strong>
                          {lesson.status === 'completed' ? (
                            <Badge variant="success">
                              Concluída ({lesson.presentCount}/{lesson.totalCount} presentes)
                            </Badge>
                          ) : lesson.status === 'cancelled' ? (
                            <Badge variant="danger">Cancelada</Badge>
                          ) : lesson.status === 'holiday' ? (
                            <Badge variant="warning">Feriado</Badge>
                          ) : (
                            <Badge variant="info">Agendada ({lesson.totalCount} alunos)</Badge>
                          )}
                        </div>
                        {lesson.title && <span className="detail-meta">{lesson.title}</span>}
                        {lesson.notes && (
                          <div className="lesson-notes-preview">📝 {lesson.notes}</div>
                        )}
                      </div>

                      <div className="class-lesson-actions" onClick={e => e.stopPropagation()}>
                        <button className="icon-btn" onClick={() => openEditLessonModal(lesson)} title="Editar aula e chamada">
                          <MdEdit />
                        </button>
                        <button className="icon-btn icon-btn-danger" onClick={() => handleDeleteLesson(lesson.groupLessonId)} title="Excluir aula da turma">
                          <MdDelete />
                        </button>
                      </div>
                    </Card>
                  );
                })}
              </div>
            )}
          </div>
        );
      })()}

      {/* TAB 3: HORÁRIOS */}
      {tab === 'schedules' && (
        <div className="class-tab-panel animate-fadeIn">
          <div className="tab-toolbar">
            <h3 style={{ margin: 0, fontSize: '16px' }}>Horários da Turma</h3>
            <button type="button" className="round-add-btn" onClick={openNewScheduleModal} title="Novo Horário da Turma">
              <MdAdd />
            </button>
          </div>

          {classGroup.schedules.length === 0 ? (
            <Card className="empty-state">
              <MdSchedule className="empty-icon" />
              <p>Nenhum horário recorrente definido para esta turma.</p>
              <Button icon={<MdAdd />} onClick={openNewScheduleModal}>Adicionar Horário</Button>
            </Card>
          ) : (
            <div className="detail-list">
              {classGroup.schedules.map(sch => (
                <Card key={sch.groupScheduleId} className="schedule-row-card">
                  <div className="schedule-row-main">
                    <div className="schedule-row-header-part">
                      <MdSchedule className="schedule-icon" />
                      <span className="schedule-time-title">
                        {DAYS_OF_WEEK[sch.dayOfWeek]} • {sch.startTime} às {sch.endTime}
                      </span>
                    </div>
                    <div className="schedule-row-details-part">
                      <Badge variant="primary">{FREQUENCY_LABELS[sch.frequency] || 'Semanal'}</Badge>
                      <Badge variant="info">{sch.studentCount} alunos sincronizados</Badge>
                      <span className="schedule-validity-text">
                        Início: {format(new Date(sch.validFrom), 'dd/MM/yyyy')}
                        {sch.validUntil ? ` • Fim: ${format(new Date(sch.validUntil), 'dd/MM/yyyy')}` : ' • Contínuo'}
                      </span>
                    </div>
                  </div>
                  <div className="schedule-row-actions">
                    <button className="icon-btn" onClick={() => openEditScheduleModal(sch)} title="Editar horário"><MdEdit /></button>
                    <button
                      className="icon-btn"
                      onClick={() => { setEndScheduleTarget(sch); setEndScheduleDate(format(new Date(), 'yyyy-MM-dd')); }}
                      title="Encerrar vigência"
                    >
                      <MdEventBusy />
                    </button>
                    <button className="icon-btn icon-btn-danger" onClick={() => handleDeleteSchedule(sch.groupScheduleId)} title="Excluir horário"><MdDelete /></button>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: PROVAS & EXERCÍCIOS */}
      {tab === 'activities' && (
        <div className="class-tab-panel animate-fadeIn">
          {/* Online Activities */}
          <div className="tab-toolbar">
            <h3 style={{ margin: 0, fontSize: '16px' }}>Atividades Online</h3>
            <button type="button" className="round-add-btn" onClick={openAssignOnlineModal} title="Atribuir Atividade Online à Turma">
              <MdAdd />
            </button>
          </div>

          <div className="detail-list" style={{ marginBottom: 'var(--space-xl)' }}>
            {classGroup.onlineActivities.length === 0 ? (
              <p className="empty-text">Nenhuma atividade online atribuída à turma.</p>
            ) : (
              classGroup.onlineActivities.map(batch => {
                const isExpanded = expandedOnlineBatches.includes(batch.batchId);
                return (
                  <Card key={batch.batchId} className="teacher-assessment-card">
                    <div className="teacher-assessment-top">
                      <div className="teacher-assessment-left">
                        <strong className="teacher-assessment-title">{batch.title}</strong>
                        <div className="teacher-assessment-pills">
                          <span className="assessment-date-pill">
                            <MdCalendarToday size={12} /> {format(new Date(batch.scheduledAt), 'dd/MM/yyyy')}
                          </span>
                          <Badge variant={batch.type === 'exam' ? 'primary' : 'secondary'}>
                            {batch.type === 'exam' ? 'Prova' : 'Exercício'}
                          </Badge>
                          <Badge variant={batch.completedCount === batch.totalStudents ? 'success' : 'info'}>
                            {batch.completedCount}/{batch.totalStudents} concluídas
                          </Badge>
                          {batch.pendingGradingCount > 0 && (
                            <Badge variant="warning">{batch.pendingGradingCount} p/ corrigir</Badge>
                          )}
                        </div>
                      </div>
                      <div className="teacher-assessment-right">
                        <GradeCircle grade={batch.averageGrade ?? null} maxGrade={10} size="lg" />
                      </div>
                    </div>

                    <div className="teacher-assessment-actions-row">
                      <Button
                        size="sm"
                        variant="outline"
                        icon={isExpanded ? <MdExpandLess /> : <MdExpandMore />}
                        onClick={() =>
                          setExpandedOnlineBatches(prev =>
                            prev.includes(batch.batchId) ? prev.filter(x => x !== batch.batchId) : [...prev, batch.batchId]
                          )
                        }
                      >
                        {isExpanded ? 'Ocultar Notas Individuais' : 'Ver Notas Individuais'}
                      </Button>
                      <button
                        className="icon-btn icon-btn-danger"
                        onClick={() => handleDeleteOnlineBatch(batch.batchId)}
                        title="Excluir atividade de toda a turma"
                      >
                        <MdDelete />
                      </button>
                    </div>

                    {isExpanded && (
                      <div className="class-batch-students-list animate-fadeIn">
                        {batch.items.map(it => (
                          <div key={it.studentActivityId} className="class-batch-student-row">
                            <div
                              className="class-batch-student-left"
                              onClick={() => navigate(`/students/${it.studentId}`)}
                              style={{ cursor: 'pointer' }}
                            >
                              <Avatar src={it.studentPhotoUrl || undefined} name={it.studentName} size="sm" shape="circle" />
                              <div>
                                <strong>{it.studentName}</strong>
                                <div style={{ display: 'flex', gap: '6px', marginTop: '2px' }}>
                                  {it.status === 'completed' ? (
                                    <Badge variant="success">Concluída</Badge>
                                  ) : it.status === 'corrigir' ? (
                                    <Badge variant="warning">Aguardando Correção</Badge>
                                  ) : (
                                    <Badge variant="info">Em Aberto</Badge>
                                  )}
                                </div>
                              </div>
                            </div>
                            <div className="class-batch-student-right">
                              <button
                                className="icon-btn"
                                title="Copiar link individual do aluno"
                                onClick={() => {
                                  navigator.clipboard.writeText(`${window.location.origin}/quiz/${it.studentActivityId}`);
                                  toast.success(`Link de ${it.studentName} copiado!`);
                                }}
                              >
                                <MdShare size={16} />
                              </button>
                              <button
                                className="icon-btn"
                                title="Abrir prova do aluno"
                                onClick={() => window.open(`${window.location.origin}/quiz/${it.studentActivityId}`, '_blank')}
                              >
                                <MdOpenInNew size={16} />
                              </button>
                              <GradeCircle
                                grade={it.status === 'completed' ? (it.grade ?? null) : null}
                                maxGrade={it.maxGrade}
                                size="md"
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </Card>
                );
              })
            )}
          </div>

          {/* Manual Assessments */}
          <div className="tab-toolbar">
            <h3 style={{ margin: 0, fontSize: '16px' }}>Lançamentos (Notas Individuais)</h3>
            <button type="button" className="round-add-btn" onClick={openNewManualModal} title="Novo Lançamento para a Turma">
              <MdAdd />
            </button>
          </div>

          <div className="detail-list">
            {classGroup.manualAssessments.length === 0 ? (
              <p className="empty-text">Nenhuma prova ou exercício lançado para esta turma.</p>
            ) : (
              classGroup.manualAssessments.map(batch => {
                const isExpanded = expandedManualBatches.includes(batch.batchId);
                return (
                  <Card key={batch.batchId} className="teacher-assessment-card">
                    <div className="teacher-assessment-top">
                      <div className="teacher-assessment-left">
                        <strong className="teacher-assessment-title">{batch.title}</strong>
                        <div className="teacher-assessment-pills">
                          <span className="assessment-date-pill">
                            <MdCalendarToday size={12} /> {format(new Date(batch.scheduledAt), 'dd/MM/yyyy')}
                          </span>
                          <Badge variant={batch.assessmentType === 'exam' ? 'primary' : 'secondary'}>
                            {batch.assessmentType === 'exam' ? 'Prova' : 'Exercício'}
                          </Badge>
                          <Badge variant={batch.gradedCount === batch.totalStudents ? 'success' : 'warning'}>
                            {batch.gradedCount}/{batch.totalStudents} avaliados
                          </Badge>
                        </div>
                      </div>
                      <div className="teacher-assessment-right">
                        <GradeCircle grade={batch.averageGrade ?? null} maxGrade={10} size="lg" />
                      </div>
                    </div>

                    <div className="teacher-assessment-actions-row">
                      <Button
                        size="sm"
                        variant="primary"
                        icon={<MdEdit />}
                        onClick={() => openEditManualModal(batch)}
                      >
                        Lançar / Editar Notas
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        icon={isExpanded ? <MdExpandLess /> : <MdExpandMore />}
                        onClick={() =>
                          setExpandedManualBatches(prev =>
                            prev.includes(batch.batchId) ? prev.filter(x => x !== batch.batchId) : [...prev, batch.batchId]
                          )
                        }
                      >
                        {isExpanded ? 'Ocultar' : 'Ver Notas'}
                      </Button>
                      <button
                        className="icon-btn icon-btn-danger"
                        onClick={() => handleDeleteManualBatch(batch)}
                        title="Excluir lançamento de toda a turma"
                      >
                        <MdDelete />
                      </button>
                    </div>

                    {isExpanded && (
                      <div className="class-batch-students-list animate-fadeIn">
                        {batch.items.map(it => (
                          <div key={it.id} className="class-batch-student-row">
                            <div
                              className="class-batch-student-left"
                              onClick={() => navigate(`/students/${it.studentId}`)}
                              style={{ cursor: 'pointer' }}
                            >
                              <Avatar src={it.studentPhotoUrl || undefined} name={it.studentName} size="sm" shape="circle" />
                              <strong>{it.studentName}</strong>
                            </div>
                            <GradeCircle grade={it.grade ?? null} maxGrade={it.maxGrade} size="md" />
                          </div>
                        ))}
                      </div>
                    )}
                  </Card>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* TAB 5: FICHAS PEDAGÓGICAS */}
      {tab === 'sheets' && (
        <div className="class-tab-panel animate-fadeIn">
          <div className="tab-toolbar">
            <h3 style={{ margin: 0, fontSize: '16px' }}>Fichas Pedagógicas da Turma</h3>
            <span className="tab-toolbar-info">Libere ou oculte fichas para todos os alunos da turma em 1 clique</span>
          </div>

          {loadingSheets ? (
            <div style={{ display: 'flex', justifyContent: 'center', padding: '40px' }}>
              <span className="loading-spinner" />
            </div>
          ) : sheetsByLevel.length === 0 ? (
            <Card className="empty-state">
              <MdSchool className="empty-icon" />
              <p>Nenhuma ficha pedagógica cadastrada para a matéria desta turma.</p>
            </Card>
          ) : (
            <div className="class-sheets-groups">
              {sheetsByLevel.map(group => (
                <Card key={group.levelId} className="class-sheet-group-card">
                  <h4 className="class-sheet-group-title">{group.levelName}</h4>
                  <div className="class-sheets-list">
                    {group.sheets.map(sheet => {
                      const isReleased = classGroup.releasedSheetIds.includes(sheet.id);
                      return (
                        <div key={sheet.id} className="class-sheet-row">
                          <div className="class-sheet-row-info">
                            <strong>{sheet.title}</strong>
                            <Badge variant={isReleased ? 'success' : 'secondary'}>
                              {isReleased ? 'Liberada para a turma' : 'Não liberada'}
                            </Badge>
                          </div>
                          <Button
                            size="sm"
                            variant={isReleased ? 'outline' : 'primary'}
                            isLoading={togglingSheetId === sheet.id}
                            onClick={() => handleToggleSheet(sheet.id)}
                          >
                            {isReleased ? 'Ocultar da Turma' : 'Liberar para Turma'}
                          </Button>
                        </div>
                      );
                    })}
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* MODAL: Editar Turma */}
      <Modal
        isOpen={editClassOpen}
        onClose={() => setEditClassOpen(false)}
        title="Editar Turma"
        footer={
          <>
            <Button variant="ghost" onClick={() => setEditClassOpen(false)}>Cancelar</Button>
            <Button isLoading={savingClass} onClick={handleSaveClass}>Salvar</Button>
          </>
        }
      >
        <form onSubmit={handleSaveClass} className="modal-form">
          <Input
            label="Nome da Turma *"
            value={classForm.name}
            onChange={e => setClassForm({ ...classForm, name: e.target.value })}
            required
          />
          <div className="form-row">
            <div className="input-group">
              <label className="input-label">Matéria</label>
              <select
                className="input-field"
                value={classForm.subjectId}
                onChange={async e => {
                  const sid = e.target.value;
                  setClassForm(prev => ({ ...prev, subjectId: sid, levelId: '' }));
                  if (sid) {
                    const r = await levelService.getBySubject(sid);
                    setEditLevels(r.data || []);
                  }
                }}
              >
                {subjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
            <div className="input-group">
              <label className="input-label">Nível</label>
              <select
                className="input-field"
                value={classForm.levelId}
                onChange={e => setClassForm({ ...classForm, levelId: e.target.value })}
              >
                {editLevels.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
              </select>
            </div>
          </div>
          <TextArea
            label="Descrição"
            value={classForm.description}
            onChange={e => setClassForm({ ...classForm, description: e.target.value })}
            rows={2}
          />
          <div className="input-group">
            <label className="input-label">Status</label>
            <select
              className="input-field"
              value={classForm.isActive}
              onChange={e => setClassForm({ ...classForm, isActive: e.target.value })}
            >
              <option value="true">Ativa</option>
              <option value="false">Arquivada</option>
            </select>
          </div>
        </form>
      </Modal>

      {/* MODAL: Adicionar Alunos */}
      <Modal
        isOpen={addMembersOpen}
        onClose={() => setAddMembersOpen(false)}
        title="Adicionar Alunos à Turma"
        footer={
          <>
            <Button variant="ghost" onClick={() => setAddMembersOpen(false)}>Cancelar</Button>
            <Button isLoading={savingMembers} disabled={selectedToAdd.length === 0} onClick={handleAddMembers}>
              Adicionar ({selectedToAdd.length})
            </Button>
          </>
        }
      >
        <div className="modal-form">
          <input
            type="text"
            className="input-field"
            placeholder="Buscar aluno cadastrado..."
            value={memberSearch}
            onChange={e => setMemberSearch(e.target.value)}
          />

          <label className="class-sync-checkbox-row">
            <input
              type="checkbox"
              checked={syncSchedulesOnAdd}
              onChange={e => setSyncSchedulesOnAdd(e.target.checked)}
            />
            <span>Replicar horários ativos e aulas futuras da turma para os alunos selecionados</span>
          </label>

          <div className="class-student-picker-list">
            {availableStudentsToAdd.length === 0 ? (
              <p className="empty-text" style={{ textAlign: 'center', padding: '16px', margin: 0 }}>
                Todos os alunos ativos já fazem parte desta turma.
              </p>
            ) : (
              availableStudentsToAdd.map(st => {
                const checked = selectedToAdd.includes(st.id);
                return (
                  <div
                    key={st.id}
                    className={`class-student-picker-item ${checked ? 'selected' : ''}`}
                    onClick={() =>
                      setSelectedToAdd(prev =>
                        prev.includes(st.id) ? prev.filter(x => x !== st.id) : [...prev, st.id]
                      )
                    }
                  >
                    <div className={`picker-checkbox ${checked ? 'checked' : ''}`}>
                      {checked && <MdCheck size={14} />}
                    </div>
                    <Avatar src={st.photoUrl} name={st.name} size="sm" shape="circle" />
                    <div className="picker-student-info">
                      <strong>{st.name}</strong>
                      <span>{[st.subjectName, st.levelName].filter(Boolean).join(' • ')}</span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </Modal>

      {/* MODAL: Aula da Turma + Chamada Individual (todos presentes por padrão) */}
      <Modal
        isOpen={lessonModalOpen}
        onClose={() => setLessonModalOpen(false)}
        title={editingLesson ? 'Aula da Turma & Chamada' : 'Nova Aula da Turma'}
        size="md"
        footer={
          <>
            <Button variant="ghost" onClick={() => setLessonModalOpen(false)}>Cancelar</Button>
            {lessonStatus === 'scheduled' && (
              <Button
                variant="outline"
                isLoading={savingLesson}
                icon={<MdCheckCircle />}
                onClick={() => handleSaveLesson(undefined, 'completed')}
              >
                Concluir & Salvar Chamada
              </Button>
            )}
            <Button isLoading={savingLesson} onClick={() => handleSaveLesson()}>
              Salvar
            </Button>
          </>
        }
      >
        <form onSubmit={handleSaveLesson} className="modal-form">
          <Input
            label="Título da Aula"
            placeholder="Ex: Aula 12 - Present Perfect"
            value={lessonTitle}
            onChange={e => setLessonTitle(e.target.value)}
          />

          <div className="form-row">
            <Input label="Data" type="date" value={lessonDate} onChange={e => setLessonDate(e.target.value)} required />
            <div className="input-group">
              <label className="input-label">Status da Aula</label>
              <select
                className="input-field"
                value={lessonStatus}
                onChange={e => setLessonStatus(e.target.value as any)}
              >
                <option value="scheduled">Agendada</option>
                <option value="completed">Concluída (Chamada)</option>
                <option value="cancelled">Cancelada (Todos)</option>
                <option value="holiday">Feriado</option>
              </select>
            </div>
          </div>

          <div className="form-row">
            <Input label="Início" type="time" value={lessonStartTime} onChange={e => setLessonStartTime(e.target.value)} required />
            <Input label="Fim" type="time" value={lessonEndTime} onChange={e => setLessonEndTime(e.target.value)} required />
          </div>

          <TextArea
            label="Anotações da Aula (replicadas para todos os alunos)"
            placeholder="Conteúdo dado, páginas do livro, tarefa de casa..."
            value={lessonNotes}
            onChange={e => setLessonNotes(e.target.value)}
            rows={4}
          />

          {lessonStatus !== 'holiday' && lessonStatus !== 'cancelled' && attendanceStudentsList.length > 0 && (
            <div className="class-attendance-box">
              <div className="class-attendance-box-header">
                <label className="input-label" style={{ margin: 0 }}>
                  Lista de Chamada (desmarque quem faltou)
                </label>
                <span className="class-attendance-summary">
                  {attendanceStudentsList.filter(s => presentMap[s.id] !== false).length}/{attendanceStudentsList.length} presentes
                </span>
              </div>
              <div className="class-attendance-list">
                {attendanceStudentsList.map(st => {
                  const isPresent = presentMap[st.id] !== false;
                  return (
                    <div
                      key={st.id}
                      className={`class-attendance-row ${isPresent ? 'present' : 'absent'}`}
                      onClick={() => {
                        setPresentMap(prev => ({ ...prev, [st.id]: !isPresent }));
                        if (lessonStatus === 'scheduled') {
                          setLessonStatus('completed');
                        }
                      }}
                    >
                      <div className="class-attendance-student">
                        <Avatar src={st.photoUrl || undefined} name={st.name} size="sm" shape="circle" />
                        <strong>{st.name}</strong>
                      </div>
                      <span className={`attendance-pill ${isPresent ? 'present' : 'absent'}`}>
                        {isPresent ? <><MdCheckCircle size={16} /> Presente</> : <><MdCancel size={16} /> Faltou</>}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </form>
      </Modal>

      {/* MODAL: Horário da Turma */}
      <Modal
        isOpen={scheduleModalOpen}
        onClose={() => setScheduleModalOpen(false)}
        title={editingSchedule ? 'Editar Horário da Turma' : 'Novo Horário da Turma'}
        footer={
          <>
            <Button variant="ghost" onClick={() => setScheduleModalOpen(false)}>Cancelar</Button>
            <Button isLoading={savingSchedule} onClick={handleSaveSchedule}>Salvar Horário</Button>
          </>
        }
      >
        <form onSubmit={handleSaveSchedule} className="modal-form">
          <div className="form-row">
            <div className="input-group">
              <label className="input-label">Dia da Semana</label>
              <select className="input-field" value={schDayOfWeek} onChange={e => setSchDayOfWeek(Number(e.target.value))}>
                {DAYS_OF_WEEK.map((d, idx) => <option key={idx} value={idx}>{d}</option>)}
              </select>
            </div>
            <div className="input-group">
              <label className="input-label">Frequência</label>
              <select className="input-field" value={schFrequency} onChange={e => setSchFrequency(e.target.value)}>
                <option value="weekly">Semanal</option>
                <option value="biweekly">Quinzenal</option>
                <option value="monthly">Mensal</option>
              </select>
            </div>
          </div>
          <div className="form-row">
            <Input label="Início" type="time" value={schStartTime} onChange={e => setSchStartTime(e.target.value)} required />
            <Input label="Fim" type="time" value={schEndTime} onChange={e => setSchEndTime(e.target.value)} required />
          </div>
          <div className="form-row">
            <Input label="Válido a partir de" type="date" value={schValidFrom} onChange={e => setSchValidFrom(e.target.value)} required />
            <Input label="Válido até (opcional)" type="date" value={schValidUntil} onChange={e => setSchValidUntil(e.target.value)} />
          </div>
        </form>
      </Modal>

      {/* MODAL: Encerrar Horário */}
      <Modal
        isOpen={!!endScheduleTarget}
        onClose={() => setEndScheduleTarget(null)}
        title="Encerrar Horário da Turma"
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setEndScheduleTarget(null)}>Cancelar</Button>
            <Button isLoading={endingSchedule} onClick={handleEndSchedule}>Encerrar</Button>
          </>
        }
      >
        <div className="modal-form">
          <Input
            label="Data de encerramento"
            type="date"
            value={endScheduleDate}
            onChange={e => setEndScheduleDate(e.target.value)}
          />
        </div>
      </Modal>

      {/* MODAL: Atribuir Atividade Online */}
      <Modal
        isOpen={assignOnlineOpen}
        onClose={() => setAssignOnlineOpen(false)}
        title="Atribuir Atividade Online à Turma"
        footer={
          <>
            <Button variant="ghost" onClick={() => setAssignOnlineOpen(false)}>Cancelar</Button>
            <Button isLoading={assigningOnline} disabled={!selectedTemplateId} onClick={handleAssignOnline}>
              Enviar para Todos os Alunos
            </Button>
          </>
        }
      >
        <form onSubmit={handleAssignOnline} className="modal-form">
          <div className="input-group">
            <label className="input-label">Modelo de Atividade</label>
            <select
              className="input-field"
              value={selectedTemplateId}
              onChange={e => setSelectedTemplateId(e.target.value)}
              required
            >
              <option value="">Selecione um modelo...</option>
              {templates.map(t => (
                <option key={t.id} value={t.id}>
                  [{t.type === 'exam' ? 'Prova' : 'Exercício'}] {t.title} ({t.questions?.length || 0} questões)
                </option>
              ))}
            </select>
          </div>
        </form>
      </Modal>

      {/* MODAL: Lançamento Manual + Notas Individuais */}
      <Modal
        isOpen={manualModalOpen}
        onClose={() => setManualModalOpen(false)}
        title={editingManualBatch ? 'Editar Lançamento & Notas Individuais' : 'Novo Lançamento para a Turma'}
        size="md"
        footer={
          <>
            <Button variant="ghost" onClick={() => setManualModalOpen(false)}>Cancelar</Button>
            <Button isLoading={savingManual} onClick={handleSaveManual}>Salvar Notas</Button>
          </>
        }
      >
        <form onSubmit={handleSaveManual} className="modal-form">
          <div className="form-row">
            <div className="input-group">
              <label className="input-label">Tipo</label>
              <select
                className="input-field"
                value={manualType}
                onChange={e => setManualType(e.target.value as 'exam' | 'exercise')}
                disabled={!!editingManualBatch}
              >
                <option value="exam">Prova</option>
                <option value="exercise">Exercício</option>
              </select>
            </div>
            <Input
              label="Data"
              type="date"
              value={manualDate}
              onChange={e => setManualDate(e.target.value)}
              required
            />
          </div>

          <div className="form-row">
            <Input
              label="Título *"
              placeholder="Ex: Prova Bimestral"
              value={manualTitle}
              onChange={e => setManualTitle(e.target.value)}
              required
            />
            <Input
              label="Valor Máximo"
              type="number"
              step="0.5"
              value={manualMaxGrade}
              onChange={e => setManualMaxGrade(e.target.value)}
              required
            />
          </div>

          <TextArea
            label="Observações gerais (opcional)"
            value={manualNotes}
            onChange={e => setManualNotes(e.target.value)}
            rows={2}
          />

          <div className="class-manual-grades-box">
            <label className="input-label">Notas Individuais (deixe em branco se ainda não tiver nota)</label>
            <div className="class-manual-grades-list">
              {manualStudentsList.map(st => (
                <div key={st.id} className="class-manual-grade-row">
                  <div className="class-attendance-student">
                    <Avatar src={st.photoUrl || undefined} name={st.name} size="sm" shape="circle" />
                    <strong>{st.name}</strong>
                  </div>
                  <div className="class-manual-grade-input-wrap">
                    <input
                      type="number"
                      step="0.1"
                      min="0"
                      max={manualMaxGrade || 10}
                      placeholder="--"
                      className="input-field class-grade-number-input"
                      value={manualGradesMap[st.id] ?? ''}
                      onChange={e => setManualGradesMap(prev => ({ ...prev, [st.id]: e.target.value }))}
                    />
                    <span className="class-grade-max-suffix">/ {manualMaxGrade || 10}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </form>
      </Modal>
    </div>
  );
}
