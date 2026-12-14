import { useState } from 'react';
import {
  MdCalendarToday, MdSchool, MdMenuBook, MdExpandMore, MdExpandLess,
  MdEdit, MdDelete, MdPercent, MdAssignmentTurnedIn, MdHistory
} from 'react-icons/md';
import { format } from 'date-fns';
import Card from '../ui/Card';
import Badge from '../ui/Badge';
import Button from '../ui/Button';
import GradeCircle from '../ui/GradeCircle';
import type { StudentLevelHistoryItem } from '../../types';
import './LevelHistoryTimeline.css';

interface LevelHistoryTimelineProps {
  items: StudentLevelHistoryItem[];
  loading?: boolean;
  canEdit?: boolean;
  onEdit?: (item: StudentLevelHistoryItem) => void;
  onDelete?: (item: StudentLevelHistoryItem) => void;
}

function formatDuration(startedAtStr: string, endedAtStr?: string | null): string {
  const start = new Date(startedAtStr);
  const end = endedAtStr ? new Date(endedAtStr) : new Date();
  const diffDays = Math.max(1, Math.floor((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)));
  const years = Math.floor(diffDays / 365);
  const months = Math.floor((diffDays % 365) / 30);
  const remDays = diffDays % 30;

  if (years > 0) {
    return months > 0
      ? `${years} ${years === 1 ? 'ano' : 'anos'} e ${months} ${months === 1 ? 'mês' : 'meses'}`
      : `${years} ${years === 1 ? 'ano' : 'anos'}`;
  }
  if (months > 0) {
    return remDays > 0
      ? `${months} ${months === 1 ? 'mês' : 'meses'} e ${remDays}d`
      : `${months} ${months === 1 ? 'mês' : 'meses'}`;
  }
  return `${diffDays} ${diffDays === 1 ? 'dia' : 'dias'}`;
}

export default function LevelHistoryTimeline({
  items,
  loading = false,
  canEdit = false,
  onEdit,
  onDelete,
}: LevelHistoryTimelineProps) {
  const [expandedIds, setExpandedIds] = useState<string[]>([]);

  const toggleExpand = (id: string) => {
    setExpandedIds(prev => (prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]));
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: '40px' }}>
        <span className="loading-spinner" />
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <Card className="empty-state">
        <MdHistory className="empty-icon" />
        <p>Nenhum registro de histórico de níveis ainda.</p>
      </Card>
    );
  }

  return (
    <div className="level-history-timeline">
      {items.map(item => {
        const isExpanded = expandedIds.includes(item.id);
        const periodLabel = item.endedAt
          ? `${format(new Date(item.startedAt), 'dd/MM/yyyy')} → ${format(new Date(item.endedAt), 'dd/MM/yyyy')}`
          : `Desde ${format(new Date(item.startedAt), 'dd/MM/yyyy')} (Atual)`;
        const durationLabel = formatDuration(item.startedAt, item.endedAt);

        return (
          <div key={item.id} className={`level-history-node ${item.isCurrent ? 'is-current' : ''}`}>
            <div className="level-history-rail">
              <div className={`level-history-dot ${item.isCurrent ? 'current' : 'past'}`} />
              <div className="level-history-line" />
            </div>

            <Card variant="elevated" className="level-history-card">
              <div className="level-history-top">
                <div className="level-history-info">
                  <div className="level-history-heading">
                    <h4 className="level-history-level-name">{item.levelName}</h4>
                    <Badge variant={item.isCurrent ? 'success' : 'secondary'}>
                      {item.isCurrent ? 'Nível Atual' : 'Concluído'}
                    </Badge>
                  </div>

                  <div className="level-history-pills">
                    <span className="assessment-date-pill">
                      <MdCalendarToday size={12} /> {periodLabel}
                    </span>
                    <span className="level-history-duration-pill">{durationLabel}</span>
                    <Badge variant="primary">
                      <MdMenuBook style={{ marginRight: '4px', verticalAlign: 'text-bottom' }} />
                      {item.subjectName}
                    </Badge>
                  </div>

                  <div className="level-history-stats-row">
                    <span className="level-history-stat-chip">
                      <MdSchool size={14} /> {item.completedLessons} {item.completedLessons === 1 ? 'aula concluída' : 'aulas concluídas'}
                    </span>
                    <span className="level-history-stat-chip">
                      <MdPercent size={14} /> {item.attendanceRate}% presença
                    </span>
                    <span className="level-history-stat-chip">
                      <MdAssignmentTurnedIn size={14} /> {item.assessmentsCount} {item.assessmentsCount === 1 ? 'atividade' : 'atividades'}
                    </span>
                  </div>

                  {item.notes && (
                    <p className="level-history-notes">📝 {item.notes}</p>
                  )}
                </div>

                <div className="level-history-grade-col">
                  <GradeCircle grade={item.averageGrade ?? null} maxGrade={10} size="lg" />
                  <span className="level-history-grade-caption">Média</span>
                </div>
              </div>

              <div className="level-history-footer">
                <Button
                  size="sm"
                  variant="outline"
                  icon={isExpanded ? <MdExpandLess /> : <MdExpandMore />}
                  onClick={() => toggleExpand(item.id)}
                  disabled={item.assessments.length === 0}
                >
                  {item.assessments.length === 0
                    ? 'Sem atividades neste nível'
                    : isExpanded
                      ? 'Ocultar Atividades'
                      : `Ver Atividades (${item.assessments.length})`}
                </Button>

                {canEdit && (
                  <div className="level-history-edit-actions">
                    {onEdit && (
                      <button
                        type="button"
                        className="icon-btn"
                        title="Editar período / observação"
                        onClick={() => onEdit(item)}
                      >
                        <MdEdit />
                      </button>
                    )}
                    {onDelete && !item.isCurrent && (
                      <button
                        type="button"
                        className="icon-btn icon-btn-danger"
                        title="Excluir registro do histórico"
                        onClick={() => onDelete(item)}
                      >
                        <MdDelete />
                      </button>
                    )}
                  </div>
                )}
              </div>

              {isExpanded && item.assessments.length > 0 && (
                <div className="level-history-assessments animate-fadeIn">
                  {item.assessments.map(ass => (
                    <div key={`${ass.isOnline ? 'on' : 'man'}-${ass.id}`} className="level-history-assessment-row">
                      <div className="level-history-assessment-left">
                        <strong>{ass.title}</strong>
                        <div className="level-history-assessment-pills">
                          <span className="assessment-date-pill">
                            <MdCalendarToday size={11} /> {format(new Date(ass.scheduledAt), 'dd/MM/yyyy')}
                          </span>
                          <Badge variant={ass.type === 'exam' ? 'primary' : 'secondary'}>
                            {ass.type === 'exam' ? 'Prova' : 'Exercício'}
                          </Badge>
                          {ass.isOnline && <Badge variant="info">Online</Badge>}
                        </div>
                      </div>
                      <GradeCircle grade={ass.grade ?? null} maxGrade={ass.maxGrade} size="md" />
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        );
      })}
    </div>
  );
}
