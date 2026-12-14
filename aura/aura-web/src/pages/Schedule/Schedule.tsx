import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { startOfWeek, addDays, format, isSameDay, addWeeks, subWeeks } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import {
  MdChevronLeft, MdChevronRight, MdSchedule, MdCheckCircle,
  MdCancel, MdSchool, MdGroups, MdOpenInNew
} from 'react-icons/md';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import Input from '../../components/ui/Input';
import { lessonService } from '../../services/dataServices';
import { classGroupService } from '../../services/classGroupService';
import type { Lesson } from '../../types';
import toast from 'react-hot-toast';
import './Schedule.css';

const HOURS = Array.from({ length: 16 }, (_, i) => i + 7); // 07:00 to 22:00

interface ScheduleDisplayItem {
  key: string;
  isGroup: boolean;
  representative: Lesson;
  groupLessons: Lesson[];
  displayName: string;
  derivedStatus: 'scheduled' | 'completed' | 'cancelled' | 'holiday';
}

export default function SchedulePage() {
  const navigate = useNavigate();
  const [viewMode, setViewMode] = useState<'week' | 'day'>('week');
  const [densityMode, setDensityMode] = useState<'normal' | 'compact'>('compact');
  const [currentWeek, setCurrentWeek] = useState(new Date());
  const [selectedDay, setSelectedDay] = useState(new Date());
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [loading, setLoading] = useState(true);

  const [selectedItem, setSelectedItem] = useState<ScheduleDisplayItem | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [lessonStatus, setLessonStatus] = useState<'scheduled' | 'completed' | 'cancelled' | 'holiday'>('scheduled');
  const [lessonNotes, setLessonNotes] = useState('');
  const [lessonDate, setLessonDate] = useState('');
  const [lessonStartTime, setLessonStartTime] = useState('');
  const [lessonEndTime, setLessonEndTime] = useState('');
  // Para aulas de turma: todos presentes por padrão, desmarca quem faltou
  const [presentMap, setPresentMap] = useState<Record<string, boolean>>({});
  const [saving, setSaving] = useState(false);

  const startOfSelectedWeek = startOfWeek(viewMode === 'week' ? currentWeek : selectedDay, { weekStartsOn: 1 }); // Monday

  const loadLessons = async () => {
    setLoading(true);
    try {
      const dateStr = format(startOfSelectedWeek, 'yyyy-MM-dd');
      const res = await lessonService.getByWeek(dateStr);
      setLessons(res.data);
    } catch {
      toast.error('Erro ao carregar as aulas.');
    }
    setLoading(false);
  };

  useEffect(() => {
    loadLessons();
  }, [currentWeek, selectedDay, viewMode]);

  // Agrupa aulas da mesma turma (mesmo groupLessonId) em UMA ÚNICA pílula na agenda
  const displayItems = useMemo<ScheduleDisplayItem[]>(() => {
    const grouped = new Map<string, Lesson[]>();
    const result: ScheduleDisplayItem[] = [];

    for (const lesson of lessons) {
      if (lesson.classGroupId && lesson.groupLessonId) {
        const key = `group_${lesson.groupLessonId}`;
        if (!grouped.has(key)) grouped.set(key, []);
        grouped.get(key)!.push(lesson);
      } else {
        result.push({
          key: lesson.id,
          isGroup: false,
          representative: lesson,
          groupLessons: [lesson],
          displayName: lesson.studentName || 'Aluno',
          derivedStatus: lesson.status,
        });
      }
    }

    grouped.forEach((groupList, key) => {
      const sorted = [...groupList].sort((a, b) => (a.studentName || '').localeCompare(b.studentName || ''));
      const rep = sorted[0];
      const hasHoliday = sorted.some(l => l.status === 'holiday');
      const hasCompleted = sorted.some(l => l.status === 'completed');
      const allCancelled = sorted.every(l => l.status === 'cancelled');
      const derivedStatus: 'scheduled' | 'completed' | 'cancelled' | 'holiday' = hasHoliday
        ? 'holiday'
        : hasCompleted
          ? 'completed'
          : allCancelled
            ? 'cancelled'
            : 'scheduled';

      result.push({
        key,
        isGroup: true,
        representative: rep,
        groupLessons: sorted,
        displayName: rep.classGroupName || rep.title || 'Turma',
        derivedStatus,
      });
    });

    return result.sort(
      (a, b) => new Date(a.representative.scheduledAt).getTime() - new Date(b.representative.scheduledAt).getTime()
    );
  }, [lessons]);

  const handlePrev = () => {
    if (viewMode === 'week') setCurrentWeek(subWeeks(currentWeek, 1));
    else setSelectedDay(addDays(selectedDay, -1));
  };

  const handleNext = () => {
    if (viewMode === 'week') setCurrentWeek(addWeeks(currentWeek, 1));
    else setSelectedDay(addDays(selectedDay, 1));
  };

  const handleToday = () => {
    if (viewMode === 'week') setCurrentWeek(new Date());
    else setSelectedDay(new Date());
  };

  const getInitials = (name?: string) => {
    if (!name) return 'AL';
    const parts = name.trim().split(/\s+/);
    if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  };

  const handleItemClick = (item: ScheduleDisplayItem) => {
    setSelectedItem(item);
    setLessonStatus(item.derivedStatus);
    setLessonNotes(item.representative.notes || '');

    const sTime = new Date(item.representative.scheduledAt);
    const eTime = new Date(sTime.getTime() + (item.representative.durationMinutes || 60) * 60000);

    setLessonDate(format(sTime, 'yyyy-MM-dd'));
    setLessonStartTime(format(sTime, 'HH:mm'));
    setLessonEndTime(format(eTime, 'HH:mm'));

    if (item.isGroup) {
      // Todos presentes por padrão; se já foi concluída antes, preserva quem faltou
      const map: Record<string, boolean> = {};
      item.groupLessons.forEach(l => {
        map[l.studentId] = item.derivedStatus === 'completed' ? l.status === 'completed' : true;
      });
      setPresentMap(map);
    } else {
      setPresentMap({});
    }

    setModalOpen(true);
  };

  const handleSaveLesson = async (forceStatus?: 'scheduled' | 'completed' | 'cancelled' | 'holiday') => {
    if (!selectedItem) return;
    setSaving(true);

    const effectiveStatus = forceStatus || lessonStatus;
    const [startH, startM] = lessonStartTime.split(':').map(Number);
    const [endH, endM] = lessonEndTime.split(':').map(Number);
    let diffMinutes = (endH * 60 + endM) - (startH * 60 + startM);
    if (diffMinutes <= 0) diffMinutes = 60;

    const newScheduledAt = `${lessonDate}T${lessonStartTime}:00`;

    try {
      if (selectedItem.isGroup && selectedItem.representative.classGroupId && selectedItem.representative.groupLessonId) {
        const attendances = effectiveStatus === 'completed'
          ? selectedItem.groupLessons.map(l => ({
              studentId: l.studentId,
              status: presentMap[l.studentId] === false ? 'cancelled' : 'completed',
            }))
          : selectedItem.groupLessons.map(l => ({
              studentId: l.studentId,
              status: effectiveStatus,
            }));

        await classGroupService.updateLesson(
          selectedItem.representative.classGroupId,
          selectedItem.representative.groupLessonId,
          {
            status: effectiveStatus,
            notes: lessonNotes,
            scheduledAt: newScheduledAt,
            durationMinutes: diffMinutes,
            attendances,
          }
        );
        toast.success('Aula da turma e chamada atualizadas!');
      } else {
        await lessonService.update(selectedItem.representative.id, {
          status: effectiveStatus,
          notes: lessonNotes,
          scheduledAt: newScheduledAt,
          durationMinutes: diffMinutes,
        });
        toast.success('Aula atualizada!');
      }
      setModalOpen(false);
      loadLessons();
    } catch {
      toast.error('Erro ao atualizar a aula.');
    }
    setSaving(false);
  };

  // Items for selected day in Day View
  const dayItemsList = displayItems.filter(item =>
    isSameDay(new Date(item.representative.scheduledAt), selectedDay)
  );

  return (
    <div className="schedule-page animate-fadeIn">
      <div className="page-toolbar flex-header">
        {/* Navigation Controls */}
        <div className="week-navigation">
          <Button variant="outline" size="sm" onClick={handlePrev} icon={<MdChevronLeft />} />
          <Button variant="outline" size="sm" onClick={handleToday}>Hoje</Button>
          <Button variant="outline" size="sm" onClick={handleNext} icon={<MdChevronRight />} />

          <span className="week-range-text">
            {viewMode === 'week' ? (
              `${format(startOfSelectedWeek, "dd 'de' MMM", { locale: ptBR })} - ${format(addDays(startOfSelectedWeek, 6), "dd 'de' MMM 'de' yyyy", { locale: ptBR })}`
            ) : (
              format(selectedDay, "EEEE, dd 'de' MMMM 'de' yyyy", { locale: ptBR })
            )}
          </span>
        </div>

        {/* View Mode Switcher Toggle */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <div className="view-mode-toggle">
            <button
              className={`view-mode-btn ${viewMode === 'day' ? 'active' : ''}`}
              onClick={() => setViewMode('day')}
            >
              Dia
            </button>
            <button
              className={`view-mode-btn ${viewMode === 'week' ? 'active' : ''}`}
              onClick={() => setViewMode('week')}
            >
              Semana
            </button>
          </div>

          {viewMode === 'week' && (
            <div className="view-mode-toggle">
              <button
                className={`view-mode-btn ${densityMode === 'normal' ? 'active' : ''}`}
                onClick={() => setDensityMode('normal')}
              >
                Normal
              </button>
              <button
                className={`view-mode-btn ${densityMode === 'compact' ? 'active' : ''}`}
                onClick={() => setDensityMode('compact')}
              >
                Compacto
              </button>
            </div>
          )}
        </div>
      </div>

      {viewMode === 'week' ? (
        <div className={`calendar-container ${densityMode === 'compact' ? 'compact-mode' : ''}`}>
          {/* Days Header */}
          <div className="calendar-header-grid">
            <div className="time-col-header">Horário</div>
            {Array.from({ length: 7 }).map((_, idx) => {
              const dayDate = addDays(startOfSelectedWeek, idx);
              const isToday = isSameDay(dayDate, new Date());
              return (
                <div key={idx} className={`day-header ${isToday ? 'today-highlight' : ''}`}>
                  <span className="day-name">{format(dayDate, 'ccc', { locale: ptBR })}</span>
                  <span className="day-number">{format(dayDate, 'dd')}</span>
                </div>
              );
            })}
          </div>

          {/* Time Grid */}
          <div className="calendar-grid">
            {loading ? (
              <div className="grid-loading"><span className="loading-spinner" /></div>
            ) : (
              <>
                {HOURS.map(hour => (
                  <div key={hour} className="grid-row">
                    <div className="time-label">{String(hour).padStart(2, '0')}:00</div>
                    {Array.from({ length: 7 }).map((_, dayIdx) => {
                      const dayDate = addDays(startOfSelectedWeek, dayIdx);
                      const cellItems = displayItems.filter(item => {
                        const lDate = new Date(item.representative.scheduledAt);
                        return isSameDay(lDate, dayDate) && lDate.getHours() === hour;
                      });

                      return (
                        <div key={dayIdx} className="grid-cell">
                          {cellItems.map(item => {
                            const lesson = item.representative;
                            const startTime = new Date(lesson.scheduledAt);
                            const endTime = new Date(startTime.getTime() + (lesson.durationMinutes || 60) * 60000);
                            const rangeStr = `${format(startTime, 'HH:mm')} - ${format(endTime, 'HH:mm')}`;

                            const tooltipText = [
                              item.isGroup
                                ? `Turma: ${item.displayName} (${item.groupLessons.length} alunos)`
                                : `Aluno: ${item.displayName}`,
                              lesson.subjectName ? `Matéria: ${lesson.subjectName} ${lesson.levelName ? `(${lesson.levelName})` : ''}` : '',
                              `Horário: ${rangeStr}`,
                              `Status: ${item.derivedStatus === 'completed' ? 'Concluída' : item.derivedStatus === 'cancelled' ? 'Cancelada' : item.derivedStatus === 'holiday' ? 'Feriado' : 'Agendada'}`,
                              lesson.notes ? `Observações: ${lesson.notes}` : ''
                            ].filter(Boolean).join('\n');

                            return (
                              <div
                                key={item.key}
                                className={`lesson-card-item status-${item.derivedStatus} ${item.isGroup ? 'is-class-group-pill' : ''}`}
                                onClick={() => handleItemClick(item)}
                                title={tooltipText}
                              >
                                <div className="lesson-time">{rangeStr}</div>
                                <div className="lesson-student-name desktop-only">
                                  {item.isGroup && <MdGroups className="schedule-group-icon" />}
                                  <span>{item.displayName}</span>
                                </div>
                                <div className="lesson-student-initials mobile-only">
                                  {item.isGroup ? `👥${getInitials(item.displayName)}` : getInitials(item.displayName)}
                                </div>
                                <div className="compact-student-initials">
                                  {item.isGroup ? `T${item.groupLessons.length}` : getInitials(item.displayName)}
                                </div>
                                {lesson.notes && <div className="lesson-has-notes">📝</div>}
                              </div>
                            );
                          })}
                        </div>
                      );
                    })}
                  </div>
                ))}
              </>
            )}
          </div>
        </div>
      ) : (
        /* Day View Container */
        <div className="day-view-container">
          {loading ? (
            <div className="grid-loading"><span className="loading-spinner" /></div>
          ) : dayItemsList.length === 0 ? (
            <div className="empty-day-message">
              <MdSchool style={{ fontSize: '32px', color: 'var(--text-muted)' }} />
              <p>Nenhuma aula agendada para {format(selectedDay, "dd 'de' MMMM", { locale: ptBR })}.</p>
            </div>
          ) : (
            <div className="day-lessons-list">
              {dayItemsList.map(item => {
                const lesson = item.representative;
                const startTime = new Date(lesson.scheduledAt);
                const endTime = new Date(startTime.getTime() + (lesson.durationMinutes || 60) * 60000);
                return (
                  <div
                    key={item.key}
                    className={`day-lesson-card status-${item.derivedStatus} ${item.isGroup ? 'is-class-group-card' : ''}`}
                    onClick={() => handleItemClick(item)}
                  >
                    <div className="day-lesson-time">
                      <strong>{format(startTime, 'HH:mm')} - {format(endTime, 'HH:mm')}</strong>
                    </div>
                    <div className="day-lesson-info">
                      <div className={`day-lesson-avatar ${item.isGroup ? 'group-avatar' : ''}`}>
                        {item.isGroup ? <MdGroups size={20} /> : getInitials(item.displayName)}
                      </div>
                      <div>
                        <h4 className="day-lesson-student">
                          {item.displayName}
                          {item.isGroup && (
                            <span className="day-lesson-group-count"> • {item.groupLessons.length} alunos</span>
                          )}
                        </h4>
                        {lesson.notes && <p className="day-lesson-notes">📝 {lesson.notes}</p>}
                      </div>
                    </div>
                    <div className="day-lesson-badge-wrap">
                      <span className={`status-pill pill-${item.derivedStatus}`}>
                        {item.derivedStatus === 'completed' ? 'Concluída' : item.derivedStatus === 'cancelled' ? 'Cancelada' : item.derivedStatus === 'holiday' ? 'Feriado' : 'Agendada'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Edit Lesson / Group Lesson Modal */}
      {selectedItem && (
        <Modal
          isOpen={modalOpen}
          onClose={() => setModalOpen(false)}
          title={selectedItem.isGroup ? 'Aula da Turma & Chamada' : 'Editar Detalhes da Aula'}
          size="md"
          footer={
            <>
              <Button variant="ghost" onClick={() => setModalOpen(false)}>Cancelar</Button>
              {selectedItem.isGroup && lessonStatus === 'scheduled' && (
                <Button
                  variant="outline"
                  isLoading={saving}
                  icon={<MdCheckCircle />}
                  onClick={() => handleSaveLesson('completed')}
                >
                  Concluir & Salvar Chamada
                </Button>
              )}
              <Button isLoading={saving} onClick={() => handleSaveLesson()}>
                {selectedItem.isGroup ? 'Salvar' : 'Salvar Alterações'}
              </Button>
            </>
          }
        >
          <div className="lesson-details-form">
            <div className="detail-row" style={{ justifyContent: 'space-between' }}>
              <div>
                <span className="detail-label">{selectedItem.isGroup ? 'Turma: ' : 'Aluno: '}</span>
                <strong className="detail-value">{selectedItem.displayName}</strong>
              </div>
              {selectedItem.isGroup && selectedItem.representative.classGroupId && (
                <Button
                  size="sm"
                  variant="outline"
                  icon={<MdOpenInNew />}
                  onClick={() => {
                    setModalOpen(false);
                    navigate(`/classes/${selectedItem.representative.classGroupId}`);
                  }}
                >
                  Abrir Turma
                </Button>
              )}
            </div>

            <div className="form-row" style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr 1fr', gap: '12px', marginBottom: '16px' }}>
              <Input
                label="Data *"
                type="date"
                value={lessonDate}
                onChange={e => setLessonDate(e.target.value)}
                required
              />
              <Input
                label="Início *"
                type="time"
                value={lessonStartTime}
                onChange={e => setLessonStartTime(e.target.value)}
                required
              />
              <Input
                label="Fim *"
                type="time"
                value={lessonEndTime}
                onChange={e => setLessonEndTime(e.target.value)}
                required
              />
            </div>

            <div className="input-group">
              <label className="input-label">Status da Aula</label>
              <div className="status-selector">
                <button
                  type="button"
                  className={`status-opt opt-scheduled ${lessonStatus === 'scheduled' ? 'active' : ''}`}
                  onClick={() => setLessonStatus('scheduled')}
                >
                  <MdSchedule /> Agendada
                </button>
                <button
                  type="button"
                  className={`status-opt opt-completed ${lessonStatus === 'completed' ? 'active' : ''}`}
                  onClick={() => setLessonStatus('completed')}
                >
                  <MdCheckCircle /> Concluída
                </button>
                <button
                  type="button"
                  className={`status-opt opt-cancelled ${lessonStatus === 'cancelled' ? 'active' : ''}`}
                  onClick={() => setLessonStatus('cancelled')}
                >
                  <MdCancel /> Cancelada
                </button>
                <button
                  type="button"
                  className={`status-opt opt-holiday ${lessonStatus === 'holiday' ? 'active' : ''}`}
                  onClick={() => setLessonStatus('holiday')}
                >
                  <MdSchool /> Feriado
                </button>
              </div>
            </div>

            {selectedItem.isGroup && lessonStatus !== 'holiday' && lessonStatus !== 'cancelled' && (
              <div className="schedule-attendance-box">
                <div className="schedule-attendance-header">
                  <label className="input-label" style={{ margin: 0 }}>
                    Lista de Chamada (desmarque quem faltou)
                  </label>
                  <span className="schedule-attendance-count">
                    {selectedItem.groupLessons.filter(l => presentMap[l.studentId] !== false).length}/{selectedItem.groupLessons.length} presentes
                  </span>
                </div>
                <div className="schedule-attendance-list">
                  {selectedItem.groupLessons.map(gl => {
                    const isPresent = presentMap[gl.studentId] !== false;
                    return (
                      <div
                        key={gl.studentId}
                        className={`schedule-attendance-item ${isPresent ? 'present' : 'absent'}`}
                        onClick={() => {
                          setPresentMap(prev => ({ ...prev, [gl.studentId]: !isPresent }));
                          if (lessonStatus === 'scheduled') {
                            setLessonStatus('completed');
                          }
                        }}
                      >
                        <strong>{gl.studentName || 'Aluno'}</strong>
                        <span className={`schedule-att-pill ${isPresent ? 'present' : 'absent'}`}>
                          {isPresent ? <><MdCheckCircle size={15} /> Presente</> : <><MdCancel size={15} /> Faltou</>}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="input-group">
              <label className="input-label">
                {selectedItem.isGroup ? 'Anotações da Aula (replicadas para todos da turma)' : 'Anotações da Aula'}
              </label>
              <textarea
                className="input-field textarea-field"
                placeholder="Ex: Conteúdo ministrado, páginas do livro, tarefa de casa..."
                value={lessonNotes}
                onChange={e => setLessonNotes(e.target.value)}
                rows={4}
              />
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
