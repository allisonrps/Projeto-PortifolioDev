import { useNavigate, useLocation } from 'react-router-dom';
import { MdMenu, MdLightMode, MdDarkMode, MdArrowBack } from 'react-icons/md';
import { useTheme } from '../../contexts/ThemeContext';
import './Header.css';

interface HeaderProps { title: string; onMenuClick: () => void; }

export default function Header({ title, onMenuClick }: HeaderProps) {
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();

  const isStudentSubPage = location.pathname.startsWith('/students/') && location.pathname !== '/students';
  const isClassSubPage = location.pathname.startsWith('/classes/') && location.pathname !== '/classes';
  const isSubPage = isStudentSubPage || isClassSubPage;
  const backTarget = isClassSubPage ? '/classes' : '/students';
  const backTitle = isClassSubPage ? 'Voltar para Turmas' : 'Voltar para Alunos';
  const subPageTitle = isClassSubPage ? 'Detalhes da Turma' : 'Detalhes do Aluno';

  return (
    <header className="header">
      {isSubPage ? (
        <button 
          className="header-back-btn" 
          onClick={() => navigate(backTarget)} 
          title={backTitle} 
          style={{ 
            background: 'none', 
            border: 'none', 
            color: 'var(--text-primary)', 
            fontSize: '22px', 
            cursor: 'pointer', 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'center', 
            padding: '8px', 
            marginRight: '8px',
            borderRadius: 'var(--radius-sm)'
          }}
        >
          <MdArrowBack />
        </button>
      ) : (
        <button className="header-menu" onClick={onMenuClick}><MdMenu /></button>
      )}
      <h1 className="header-title">{isSubPage ? subPageTitle : title}</h1>
      <div className="header-actions">
        <button className="theme-toggle" onClick={toggleTheme} title={theme === 'dark' ? 'Modo claro' : 'Modo escuro'}>
          {theme === 'dark' ? <MdLightMode /> : <MdDarkMode />}
        </button>
      </div>
    </header>
  );
}
