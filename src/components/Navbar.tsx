import Link from 'next/link';

export default function Navbar() {
    return (
        <header className="header">
            <nav className="nav">
                <div className="logo">InvesTool投资助手</div>
                <div className="nav-tabs">
                    <div className="nav-tab">仪表盘</div>
                    <div className="nav-tab">市场行情</div>
                    <div className="nav-tab">智能分析</div>
                    <div className="nav-tab active">我的自选</div>
                </div>
            </nav>
        </header>
    );
}
