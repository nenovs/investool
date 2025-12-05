import { StockData } from '@/lib/stock';
import { analyzeStock } from '@/lib/analysis';
import { useTheme } from '@/hooks/useTheme';

interface Props {
    stock: StockData | null;
    onClose: () => void;
}

export default function DetailPanel({ stock, onClose }: Props) {
    const { colorMode } = useTheme();

    if (!stock) {
        return (
            <div className="detail-panel" style={{
                background: 'var(--bg-card)',
                backdropFilter: 'var(--glass)',
                borderRadius: '12px',
                boxShadow: 'var(--shadow)',
                border: '1px solid var(--border)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                height: '100%',
                color: 'var(--text-muted)',
                fontSize: '14px'
            }}>
                请选择一支股票查看详情
            </div>
        );
    }

    const analysis = analyzeStock(stock);
    const isUp = stock.change >= 0;

    return (
        <div className="detail-panel" style={{
            background: 'var(--bg-card)',
            backdropFilter: 'var(--glass)',
            borderRadius: '12px',
            boxShadow: 'var(--shadow)',
            border: '1px solid var(--border)',
            display: 'flex',
            flexDirection: 'column',
            height: '100%',
            overflowY: 'auto'
        }}>
            {/* Header */}
            <div className="detail-header" style={{
                padding: '16px',
                borderBottom: '1px solid var(--border)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start'
            }}>
                <div>
                    <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px' }}>
                        <h2 style={{ fontSize: '20px', fontWeight: 600, color: 'var(--text-primary)' }}>{stock.name}</h2>
                        <span style={{ fontSize: '14px', color: 'var(--text-secondary)', fontFamily: "'Courier New', monospace" }}>{stock.code}</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'baseline', gap: '12px', marginTop: '4px' }}>
                        <span style={{ fontSize: '24px', fontWeight: 700, color: isUp ? 'var(--color-up)' : 'var(--color-down)' }}>
                            {stock.price.toFixed(2)}
                        </span>
                        <span style={{ fontSize: '14px', fontWeight: 500, color: isUp ? 'var(--color-up)' : 'var(--color-down)' }}>
                            {isUp ? '+' : ''}{stock.changePercent.toFixed(2)}%
                        </span>
                    </div>
                </div>
                <button
                    onClick={onClose}
                    style={{
                        background: 'transparent',
                        border: 'none',
                        color: 'var(--text-secondary)',
                        fontSize: '20px',
                        cursor: 'pointer',
                        padding: '4px'
                    }}
                >
                    ×
                </button>
            </div>

            <div className="detail-content" style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
                {/* Key Metrics Grid */}
                <div className="metrics-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '12px' }}>
                    <MetricItem label="今开" value={stock.open.toFixed(2)} />
                    <MetricItem label="昨收" value={stock.prevClose.toFixed(2)} />
                    <MetricItem label="最高" value={stock.high.toFixed(2)} valueColor="var(--color-up)" />
                    <MetricItem label="最低" value={stock.low.toFixed(2)} valueColor="var(--color-down)" />
                    <MetricItem label="成交量" value={(stock.volume / 10000).toFixed(2) + '万'} />
                    <MetricItem label="成交额" value={(stock.amount / 100000000).toFixed(2) + '亿'} />
                </div>

                {/* AI Analysis Section */}
                <div className="analysis-section">
                    <h3 style={{ fontSize: '15px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <span>🤖</span> 智能分析
                    </h3>

                    <div className="signals-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px', marginBottom: '16px' }}>
                        <SignalCard label="短期趋势" sentiment={analysis.shortTerm.sentiment} probability={analysis.shortTerm.probability} />
                        <SignalCard label="中期趋势" sentiment={analysis.mediumTerm.sentiment} probability={analysis.mediumTerm.probability} />
                        <SignalCard label="长期趋势" sentiment={analysis.longTerm.sentiment} probability={analysis.longTerm.probability} />
                    </div>

                    <div className="analysis-reasons" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                        <ReasonCard title="主要逻辑" content={analysis.shortTerm.reason} />
                        <ReasonCard title="风险提示" content={analysis.mediumTerm.reason} type="warning" />
                    </div>
                </div>

                {/* Chart Placeholder */}
                <div className="chart-section">
                    <h3 style={{ fontSize: '15px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '12px' }}>走势图表</h3>
                    <div className="chart-container" style={{
                        height: '200px',
                        background: 'var(--bg-tertiary)',
                        borderRadius: '8px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: 'var(--text-muted)',
                        fontSize: '13px',
                        border: '1px dashed var(--border)'
                    }}>
                        Chart Component Placeholder
                    </div>
                </div>
            </div>
        </div>
    );
}

function MetricItem({ label, value, valueColor }: { label: string, value: string, valueColor?: string }) {
    return (
        <div className="metric-item" style={{
            background: 'var(--bg-tertiary)',
            padding: '10px',
            borderRadius: '8px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center'
        }}>
            <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{label}</span>
            <span style={{ fontSize: '13px', fontWeight: 500, color: valueColor || 'var(--text-primary)' }}>{value}</span>
        </div>
    );
}

function SignalCard({ label, sentiment, probability }: { label: string, sentiment: 'Bullish' | 'Bearish' | 'Neutral', probability: number }) {
    let color = 'var(--color-neutral)';
    let bg = 'rgba(251, 191, 36, 0.1)';
    let text = '看平';
    let icon = '➡️';

    if (sentiment === 'Bullish') {
        color = 'var(--color-up)';
        // Fallback for hex with opacity if RGB vars not set, or use tertiary
        bg = 'var(--bg-tertiary)';
        text = '看涨';
        icon = '↗️';
    } else if (sentiment === 'Bearish') {
        color = 'var(--color-down)';
        bg = 'var(--bg-tertiary)';
        text = '看跌';
        icon = '↘️';
    }

    return (
        <div className="signal-card" style={{
            background: bg,
            padding: '12px',
            borderRadius: '8px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '4px',
            border: `1px solid ${color}`
        }}>
            <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>{label}</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                <span style={{ fontSize: '14px' }}>{icon}</span>
                <span style={{ fontSize: '13px', fontWeight: 600, color: color }}>{text}</span>
            </div>
            <span style={{ fontSize: '10px', color: 'var(--text-muted)' }}>概率 {probability}%</span>
        </div>
    );
}

function ReasonCard({ title, content, type = 'info' }: { title: string, content: string, type?: 'info' | 'warning' }) {
    return (
        <div className="reason-card" style={{
            background: 'var(--bg-tertiary)',
            padding: '12px',
            borderRadius: '8px',
            borderLeft: `3px solid ${type === 'warning' ? '#fbbf24' : '#38bdf8'}`
        }}>
            <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '4px' }}>{title}</div>
            <div style={{ fontSize: '12px', color: 'var(--text-secondary)', lineHeight: '1.5' }}>{content}</div>
        </div>
    );
}
