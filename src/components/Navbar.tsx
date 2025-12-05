import Link from 'next/link';
import { useTheme } from '@/hooks/useTheme';

export default function Navbar() {
    const { theme, colorMode, toggleTheme, toggleColorMode, mounted } = useTheme();

    if (!mounted) return null;

    return (
        <header className="header">
            <div className="flex items-center gap-8">
                <div className="logo">InvesTool投资助手</div>
                <nav className="nav">
                    <div className="nav-item">仪表盘</div>
                    <div className="nav-item">市场行情</div>
                    <div className="nav-item">智能分析</div>
                    <div className="nav-item active">我的自选</div>
                </nav>
            </div>

            <div className="flex items-center gap-4">
                <button
                    onClick={toggleTheme}
                    className="p-2 rounded-lg bg-[var(--bg-tertiary)] hover:bg-[var(--bg-secondary)] transition-colors text-sm"
                    title={theme === 'dark' ? '切换到日间模式' : '切换到夜间模式'}
                >
                    {theme === 'dark' ? '☀️ 日间' : '🌙 夜间'}
                </button>

                <button
                    onClick={toggleColorMode}
                    className="p-2 rounded-lg bg-[var(--bg-tertiary)] hover:bg-[var(--bg-secondary)] transition-colors text-sm flex items-center gap-2"
                    title={colorMode === 'red-up' ? '切换到绿涨红跌' : '切换到红涨绿跌'}
                >
                    <span className="w-3 h-3 rounded-full" style={{ background: 'var(--color-up)' }}></span>
                    {colorMode === 'red-up' ? '红涨绿跌' : '绿涨红跌'}
                </button>
            </div>
        </header>
    );
}
