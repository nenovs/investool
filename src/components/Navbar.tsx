import Link from 'next/link';
import { useTheme } from '@/hooks/useTheme';

interface Props {
    activeTab: 'portfolio' | 'market';
    onTabChange: (tab: 'portfolio' | 'market') => void;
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

                <div className="nav-tabs" style={{ display: 'flex', gap: '24px' }}>
                    <div className="nav-tab" style={{ padding: '8px 0', cursor: 'pointer', color: 'var(--text-secondary)', fontSize: '14px' }}>仪表盘</div>
                    <div
                        className={`nav-tab ${activeTab === 'market' ? 'active' : ''}`}
                        onClick={() => onTabChange('market')}
                        style={{
                            padding: '8px 0',
                            cursor: 'pointer',
                            color: activeTab === 'market' ? '#38bdf8' : 'var(--text-secondary)',
                            borderBottom: activeTab === 'market' ? '2px solid #38bdf8' : '2px solid transparent',
                            fontSize: '14px',
                            fontWeight: activeTab === 'market' ? 500 : 400
                        }}
                    >
                        市场行情
                    </div>
                    <div className="nav-tab" style={{ padding: '8px 0', cursor: 'pointer', color: 'var(--text-secondary)', fontSize: '14px' }}>智能分析</div>
                    <div
                        className={`nav-tab ${activeTab === 'portfolio' ? 'active' : ''}`}
                        onClick={() => onTabChange('portfolio')}
                        style={{
                            padding: '8px 0',
                            cursor: 'pointer',
                            color: activeTab === 'portfolio' ? '#38bdf8' : 'var(--text-secondary)',
                            borderBottom: activeTab === 'portfolio' ? '2px solid #38bdf8' : '2px solid transparent',
                            fontSize: '14px',
                            fontWeight: activeTab === 'portfolio' ? 500 : 400
                        }}
                    >
                        我的自选
                    </div>
                </div>
            </nav>
        </header>
    );
}
