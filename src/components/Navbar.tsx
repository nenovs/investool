import Link from 'next/link';
import { useTheme } from '@/hooks/useTheme';

interface Props {
    activeTab: 'portfolio' | 'market' | 'candidate' | 'long2026' | 'shortMid';
    onTabChange: (tab: 'portfolio' | 'market' | 'candidate' | 'long2026' | 'shortMid') => void;
}

export default function Navbar({ activeTab, onTabChange }: Props) {
    const { theme, colorMode, toggleTheme, toggleColorMode, mounted } = useTheme();

    if (!mounted) return null;

    return (
        <header className="header">
            <nav className="nav">
                <div className="logo-section" style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                    <div className="logo" style={{
                        fontSize: '18px',
                        fontWeight: 600,
                        background: 'linear-gradient(90deg, #38bdf8 0%, #22d3ee 100%)',
                        WebkitBackgroundClip: 'text',
                        backgroundClip: 'text',
                        color: 'transparent'
                    }}>
                        InvesTool投资助手
                    </div>
                    <div className="theme-controls" style={{ display: 'flex', gap: '8px' }}>
                        <button
                            onClick={toggleTheme}
                            className={`control-btn ${theme === 'light' ? 'active' : ''}`}
                            title={theme === 'dark' ? '切换到日间模式' : '切换到夜间模式'}
                            style={{
                                padding: '6px 12px',
                                border: '1px solid var(--border)',
                                background: theme === 'light' ? 'linear-gradient(90deg, #38bdf8 0%, #22d3ee 100%)' : 'var(--bg-card)',
                                borderRadius: '8px',
                                cursor: 'pointer',
                                fontSize: '12px',
                                color: theme === 'light' ? '#0f172a' : 'var(--text-secondary)',
                                transition: 'all 0.3s',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '4px'
                            }}
                        >
                            <span>{theme === 'dark' ? '🌙' : '☀️'}</span>
                            <span>{theme === 'dark' ? '夜间' : '白天'}</span>
                        </button>

                        <button
                            onClick={toggleColorMode}
                            className={`control-btn ${colorMode === 'red-up' ? 'active' : ''}`}
                            title={colorMode === 'red-up' ? '切换到绿涨红跌' : '切换到红涨绿跌'}
                            style={{
                                padding: '6px 12px',
                                border: '1px solid var(--border)',
                                background: colorMode === 'red-up' ? 'linear-gradient(90deg, #38bdf8 0%, #22d3ee 100%)' : 'var(--bg-card)',
                                borderRadius: '8px',
                                cursor: 'pointer',
                                fontSize: '12px',
                                color: colorMode === 'red-up' ? '#0f172a' : 'var(--text-secondary)',
                                transition: 'all 0.3s',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '4px'
                            }}
                        >
                            <span>{colorMode === 'red-up' ? '🔴' : '🟢'}</span>
                            <span>{colorMode === 'red-up' ? '红涨' : '绿涨'}</span>
                        </button>
                    </div>
                </div>

                <div className="nav-tabs" style={{ display: 'flex', gap: '8px' }}>
                    {[
                        { id: 'market', label: '行业板块' },
                        { id: 'portfolio', label: '我的自选' },
                        { id: 'long2026', label: '2026长' },
                        { id: 'shortMid', label: '短中仓' },
                        { id: 'candidate', label: '候选股池' }
                    ].map(tab => (
                        <div
                            key={tab.id}
                            className={`nav-tab ${activeTab === tab.id ? 'active' : ''}`}
                            onClick={() => onTabChange(tab.id as any)}
                            style={{
                                padding: '8px 12px',
                                cursor: 'pointer',
                                color: activeTab === tab.id ? '#38bdf8' : 'var(--text-secondary)',
                                borderBottom: activeTab === tab.id ? '2px solid #38bdf8' : '2px solid transparent',
                                fontSize: '14px',
                                fontWeight: activeTab === tab.id ? 500 : 400,
                                whiteSpace: 'nowrap'
                            }}
                        >
                            {tab.label}
                        </div>
                    ))}
                </div>
            </nav>
        </header>
    );
}
