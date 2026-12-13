import './GradeCircle.css';

interface GradeCircleProps {
  grade?: number | null;
  maxGrade?: number;
  size?: 'md' | 'lg';
}

function formatNumber(num: number): string {
  return Number.isInteger(num) ? num.toString() : num.toFixed(1);
}

export function getGradeCircleTier(grade?: number | null, maxGrade = 10): string {
  if (grade === null || grade === undefined) return 'grade-circle-none';
  const normalized = maxGrade > 0 ? (grade / maxGrade) * 10 : grade;
  if (normalized >= 8) return 'grade-circle-green';
  if (normalized >= 6) return 'grade-circle-yellow';
  if (normalized >= 4) return 'grade-circle-orange';
  return 'grade-circle-red';
}

export default function GradeCircle({ grade, maxGrade = 10, size = 'lg' }: GradeCircleProps) {
  const hasGrade = grade !== null && grade !== undefined;
  const tierClass = getGradeCircleTier(grade, maxGrade);
  const safeMax = maxGrade > 0 ? maxGrade : 10;

  return (
    <div
      className={`grade-circle ${tierClass} grade-circle-${size}`}
      title={hasGrade ? `Nota ${formatNumber(grade)} de ${formatNumber(safeMax)}` : `Sem nota (vale ${formatNumber(safeMax)})`}
    >
      <span className="grade-circle-value">
        {hasGrade ? formatNumber(grade) : '—'}
      </span>
      <span className="grade-circle-divider" aria-hidden="true" />
      <span className="grade-circle-max">
        de {formatNumber(safeMax)}
      </span>
    </div>
  );
}
