import { useEffect, useState, type FormEvent } from 'react';
import {
  MdAdd, MdSearch, MdDelete, MdEdit, MdSchool, MdLayers, MdGroups,
  MdPercent, MdEmojiEvents, MdCheck
} from 'react-icons/md';
import { useNavigate } from 'react-router-dom';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Input, { TextArea } from '../../components/ui/Input';
import Modal from '../../components/ui/Modal';
import Avatar from '../../components/ui/Avatar';
import Badge from '../../components/ui/Badge';
import { classGroupService } from '../../services/classGroupService';
import { studentService } from '../../services/studentService';
import { subjectService, levelService } from '../../services/dataServices';
import type { ClassGroup, Student, Subject, Level } from '../../types';
import toast from 'react-hot-toast';
import './Classes.css';

export default function ClassesPage() {
  const [classes, setClasses] = useState<ClassGroup[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const [statusFilter, setStatusFilter] = useState<'active' | 'archived' | 'all'>('active');
  const [subjectFilter, setSubjectFilter] = useState<string>('all');
  const [levelFilter, setLevelFilter] = useState<string>('all');
  const [filterLevelsOptions, setFilterLevelsOptions] = useState<Level[]>([]);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingClass, setEditingClass] = useState<ClassGroup | null>(null);
  const [saving, setSaving] = useState(false);
  const [formLevels, setFormLevels] = useState<Level[]>([]);
  const [studentSearch, setStudentSearch] = useState('');
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([]);
  const [form, setForm] = useState({
    name: '',
    subjectId: '',
    levelId: '',
    description: '',
    isActive: 'true',
  });

  const navigate = useNavigate();

  const loadData = async () => {
    try {
      const [cRes, sRes, subRes] = await Promise.all([
        classGroupService.getAll(),
        studentService.getAll(),
        subjectService.getAll(),
      ]);
      setClasses(cRes.data);
      setStudents(sRes.data);
      setSubjects(subRes.data);
    } catch {
      toast.error('Erro ao carregar turmas.');
    }
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (subjectFilter === 'all') {
      setFilterLevelsOptions([]);
    } else {
      levelService.getBySubject(subjectFilter)
        .then(r => setFilterLevelsOptions(r.data || []))
        .catch(() => setFilterLevelsOptions([]));
    }
  }, [subjectFilter]);

  const handleFormSubjectChange = async (subjectId: string) => {
    setForm(prev => ({ ...prev, subjectId, levelId: '' }));
    if (subjectId) {
      try {
        const res = await levelService.getBySubject(subjectId);
        setFormLevels(res.data || []);
      } catch {
        setFormLevels([]);
      }
    } else {
      setFormLevels([]);
    }
  };

  const openCreate = () => {
    setEditingClass(null);
    setForm({ name: '', subjectId: '', levelId: '', description: '', isActive: 'true' });
    setFormLevels([]);
    setSelectedStudentIds([]);
    setStudentSearch('');
    setIsModalOpen(true);
  };

  const openEdit = async (cls: ClassGroup) => {
    setEditingClass(cls);
    setForm({
      name: cls.name,
      subjectId: cls.subjectId || '',
      levelId: cls.levelId || '',
      description: cls.description || '',
      isActive: String(cls.isActive),
    });
    if (cls.subjectId) {
      try {
        const res = await levelService.getBySubject(cls.subjectId);
        setFormLevels(res.data || []);
      } catch {
        setFormLevels([]);
      }
    } else {
      setFormLevels([]);
    }
    setIsModalOpen(true);
  };

  const toggleStudentSelection = (studentId: string) => {
    setSelectedStudentIds(prev =>
      prev.includes(studentId) ? prev.filter(id => id !== studentId) : [...prev, studentId]
    );
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) {
      toast.error('Informe o nome da turma.');
      return;
    }

    setSaving(true);
    try {
      if (editingClass) {
        await classGroupService.update(editingClass.id, {
          name: form.name.trim(),
          subjectId: form.subjectId || undefined,
          levelId: form.levelId || undefined,
          description: form.description,
          isActive: form.isActive === 'true',
        });
        toast.success('Turma atualizada!');
      } else {
        await classGroupService.create({
          name: form.name.trim(),
          subjectId: form.subjectId || '00000000-0000-0000-0000-000000000000',
          levelId: form.levelId || '00000000-0000-0000-0000-000000000000',
          description: form.description,
          isActive: form.isActive === 'true',
          studentIds: selectedStudentIds,
        });
        toast.success('Turma criada!');
      }
      setIsModalOpen(false);
      loadData();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Erro ao salvar turma.');
    }
    setSaving(false);
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Deseja realmente excluir esta turma? O histórico passado dos alunos será preservado, mas os horários futuros vinculados à turma serão removidos.')) return;
    try {
      await classGroupService.delete(id);
      toast.success('Turma excluída.');
      loadData();
    } catch {
      toast.error('Erro ao excluir turma.');
    }
  };

  const baseForCount = classes.filter(c => {
    const matchesSearch = !search.trim() || c.name.toLowerCase().includes(search.toLowerCase());
    const matchesSubject = subjectFilter === 'all' || c.subjectId === subjectFilter;
    const matchesLevel = levelFilter === 'all' || c.levelId === levelFilter;
    return matchesSearch && matchesSubject && matchesLevel;
  });

  const totalCount = baseForCount.length;
  const activeCount = baseForCount.filter(c => c.isActive).length;
  const archivedCount = baseForCount.filter(c => !c.isActive).length;

  const filtered = baseForCount.filter(c => {
    if (statusFilter === 'active') return c.isActive;
    if (statusFilter === 'archived') return !c.isActive;
    return true;
  });

  const activeStudentsForPicker = students
    .filter(s => s.isActive && (!studentSearch.trim() || s.name.toLowerCase().includes(studentSearch.toLowerCase())))
    .sort((a, b) => a.name.localeCompare(b.name));

  return (
    <div className="classes-page animate-fadeIn">
      <div className="page-toolbar">
        <div className="search-wrap">
          <MdSearch className="search-icon" />
          <input
            className="search-input"
            placeholder="Buscar turma..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <Button icon={<MdAdd />} onClick={openCreate}>Nova Turma</Button>
      </div>

      <div className="filters-bar animate-fadeIn">
        <div className="filter-group-status">
          <button
            type="button"
            className={`filter-btn ${statusFilter === 'all' ? 'active' : ''}`}
            onClick={() => setStatusFilter('all')}
          >
            <span>Todas</span>
            <span className="filter-badge">{totalCount}</span>
          </button>
          <button
            type="button"
            className={`filter-btn ${statusFilter === 'active' ? 'active' : ''}`}
            onClick={() => setStatusFilter('active')}
          >
            <span>Ativas</span>
            <span className="filter-badge">{activeCount}</span>
          </button>
          <button
            type="button"
            className={`filter-btn ${statusFilter === 'archived' ? 'active' : ''}`}
            onClick={() => setStatusFilter('archived')}
          >
            <span>Arquivadas</span>
            <span className="filter-badge">{archivedCount}</span>
          </button>
        </div>

        <div className="filters-dropdowns">
          <div className="filter-select-wrap">
            <MdSchool className="select-icon" />
            <select
              className="filter-select"
              value={subjectFilter}
              onChange={e => { setSubjectFilter(e.target.value); setLevelFilter('all'); }}
            >
              <option value="all">Todas as Matérias</option>
              {subjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>

          <div className="filter-select-wrap">
            <MdLayers className="select-icon" />
            <select
              className="filter-select"
              value={levelFilter}
              onChange={e => setLevelFilter(e.target.value)}
              disabled={subjectFilter === 'all'}
            >
              <option value="all">Todos os Níveis</option>
              {filterLevelsOptions.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
            </select>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="page-loading" style={{ display: 'flex', justifyContent: 'center', padding: '40px' }}>
          <span className="loading-spinner" />
        </div>
      ) : filtered.length === 0 ? (
        <Card variant="elevated" className="empty-state">
          <MdGroups className="empty-icon" />
          <p>Nenhuma turma encontrada</p>
          <Button onClick={openCreate} icon={<MdAdd />}>Criar Turma</Button>
        </Card>
      ) : (
        <div className="classes-list">
          {filtered.map((cls, i) => {
            const attTier = cls.attendanceRate >= 80 ? 'metric-green' : cls.attendanceRate >= 60 ? 'metric-yellow' : 'metric-red';
            const hasAvg = cls.averageGrade !== null && cls.averageGrade !== undefined;
            const gradeTier = !hasAvg
              ? 'metric-none'
              : cls.averageGrade! >= 8
                ? 'metric-green'
                : cls.averageGrade! >= 6
                  ? 'metric-yellow'
                  : cls.averageGrade! >= 4
                    ? 'metric-orange'
                    : 'metric-red';

            return (
              <Card
                key={cls.id}
                variant="elevated"
                hoverable
                className={`class-row-card animate-slideUp stagger-${Math.min(i + 1, 6)} ${!cls.isActive ? 'is-archived' : ''}`}
                onClick={() => navigate(`/classes/${cls.id}`)}
              >
                <div className="class-row-content">
                  <div className="class-row-badge-circle">
                    <MdGroups />
                  </div>

                  <div className="class-row-main">
                    <div className="class-row-top-line">
                      <div className="class-row-title-block">
                        <h3 className="class-row-name">{cls.name}</h3>
                        {cls.description && <p className="class-row-desc">{cls.description}</p>}
                      </div>
                      <div className="class-row-metrics">
                        <span className="student-metric-chip class-members-chip" title={`${cls.membersCount} alunos na turma`}>
                          <MdGroups className="student-metric-icon" />
                          <span>{cls.membersCount}</span>
                        </span>
                        <span className={`student-metric-chip ${attTier}`} title={`Presença média: ${cls.attendanceRate}%`}>
                          <MdPercent className="student-metric-icon" />
                          <span>{cls.attendanceRate}</span>
                        </span>
                        <span
                          className={`student-metric-chip ${gradeTier}`}
                          title={hasAvg ? `Média geral da turma: ${cls.averageGrade!.toFixed(1)} / 10` : 'Sem notas lançadas ainda'}
                        >
                          <MdEmojiEvents className="student-metric-icon" />
                          <span>{hasAvg ? cls.averageGrade!.toFixed(1) : '--'}</span>
                        </span>
                      </div>
                    </div>

                    <div className="class-row-bottom-line">
                      <div className="class-row-tags-and-avatars">
                        <div className="student-tags">
                          {cls.subjectName && <Badge variant="primary">{cls.subjectName}</Badge>}
                          {cls.levelName && <Badge variant="secondary">{cls.levelName}</Badge>}
                          <Badge variant={cls.isActive ? 'success' : 'danger'}>{cls.isActive ? 'Ativa' : 'Arquivada'}</Badge>
                        </div>

                        {cls.membersPreview && cls.membersPreview.length > 0 && (
                          <div className="class-avatars-stack" title={cls.membersPreview.map(m => m.name).join(', ')}>
                            {cls.membersPreview.slice(0, 4).map(m => (
                              <div key={m.studentId} className="class-avatar-mini">
                                <Avatar src={m.photoUrl || undefined} name={m.name} size="sm" shape="circle" />
                              </div>
                            ))}
                            {cls.membersCount > 4 && (
                              <span className="class-avatar-extra">+{cls.membersCount - 4}</span>
                            )}
                          </div>
                        )}
                      </div>

                      <div className="class-row-actions" onClick={e => e.stopPropagation()}>
                        <button className="icon-btn" onClick={() => openEdit(cls)} title="Editar Turma"><MdEdit /></button>
                        <button className="icon-btn icon-btn-danger" onClick={() => handleDelete(cls.id)} title="Excluir Turma"><MdDelete /></button>
                      </div>
                    </div>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingClass ? 'Editar Turma' : 'Nova Turma'}
        size="md"
        footer={
          <>
            <Button variant="ghost" onClick={() => setIsModalOpen(false)}>Cancelar</Button>
            <Button isLoading={saving} onClick={handleSubmit}>{editingClass ? 'Salvar' : 'Criar Turma'}</Button>
          </>
        }
      >
        <form onSubmit={handleSubmit} className="modal-form">
          <Input
            label="Nome da Turma *"
            placeholder="Ex: Inglês Kids - Terça 18h"
            value={form.name}
            onChange={e => setForm({ ...form, name: e.target.value })}
            required
          />

          <div className="form-row">
            <div className="input-group">
              <label className="input-label">Matéria</label>
              <select
                className="input-field"
                value={form.subjectId}
                onChange={e => handleFormSubjectChange(e.target.value)}
              >
                <option value="">{subjects.length > 0 ? 'Selecione...' : 'Geral Automática'}</option>
                {subjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
            <div className="input-group">
              <label className="input-label">Nível</label>
              <select
                className="input-field"
                value={form.levelId}
                onChange={e => setForm({ ...form, levelId: e.target.value })}
              >
                <option value="">{formLevels.length > 0 ? 'Selecione...' : 'Geral Automático'}</option>
                {formLevels.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
              </select>
            </div>
          </div>

          <TextArea
            label="Descrição (opcional)"
            placeholder="Detalhes sobre o grupo, objetivo ou livro utilizado..."
            value={form.description}
            onChange={e => setForm({ ...form, description: e.target.value })}
            rows={2}
          />

          {editingClass && (
            <div className="input-group">
              <label className="input-label">Status</label>
              <select
                className="input-field"
                value={form.isActive}
                onChange={e => setForm({ ...form, isActive: e.target.value })}
              >
                <option value="true">Ativa</option>
                <option value="false">Arquivada</option>
              </select>
            </div>
          )}

          {!editingClass && (
            <div className="class-student-picker">
              <label className="input-label">
                Alunos da Turma ({selectedStudentIds.length} selecionados)
              </label>
              <input
                type="text"
                className="input-field"
                placeholder="Filtrar alunos cadastrados..."
                value={studentSearch}
                onChange={e => setStudentSearch(e.target.value)}
                style={{ marginBottom: '8px' }}
              />
              <div className="class-student-picker-list">
                {activeStudentsForPicker.length === 0 ? (
                  <p className="empty-text" style={{ padding: '12px', textAlign: 'center', margin: 0 }}>
                    Nenhum aluno ativo encontrado.
                  </p>
                ) : (
                  activeStudentsForPicker.map(st => {
                    const checked = selectedStudentIds.includes(st.id);
                    return (
                      <div
                        key={st.id}
                        className={`class-student-picker-item ${checked ? 'selected' : ''}`}
                        onClick={() => toggleStudentSelection(st.id)}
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
          )}
        </form>
      </Modal>
    </div>
  );
}
