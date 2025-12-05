import React, { useMemo, useState } from 'react';
import { StockData } from '@/lib/stock';
import { analyzeStock } from '@/lib/analysis';
import StockChart from './StockChart';
import { useTheme } from '@/hooks/useTheme';

interface Props {
    stock: StockData | null;
    onClose: () => void;
}

export default function DetailPanel({ stock, onClose }: Props) {
    const [range, setRange] = useState<5 | 10 | 30 | 60>(30);
    const { colorMode } = useTheme();

    // Calculate change based on range
    const periodData = useMemo(() => {
        if (!stock || !stock.history || stock.history.length === 0) {
            return stock ? { price: stock.price, change: stock.change, changePercent: stock.changePercent } : null;
        }

        const history = stock.history;
        const endIndex = history.length - 1;
        const startIndex = Math.max(0, endIndex - range + 1); // +1 because range includes today

        const startPrice = history[startIndex].price;
        const endPrice = history[endIndex].price;

        const change = endPrice - startPrice;
        const changePercent = startPrice === 0 ? 0 : (change / startPrice) * 100;

        return { price: endPrice, change, changePercent };
    }, [stock, range]);

    // Mock Institutional Data
    const targetPrices = useMemo(() => {
        if (!stock) return [];
        const current = stock.price;
        return [
            { broker: '华泰证券', price: current * (1 + Math.random() * 0.2), date: '2025-11-27' },
            { broker: '中金公司', price: current * (1 + Math.random() * 0.15), date: '2025-11-02' },
            { broker: '广发证券', price: current * (1 + Math.random() * 0.25), date: '2025-11-27' },
        ].sort((a, b) => b.price - a.price);
    }, [stock]);

    if (!stock || !periodData) {
        return (
            <div className="detail-panel" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
                请选择一支股票查看详情
            </div>
        );
    }

    const analysis = analyzeStock(stock);
    const isUp = periodData.change >= 0;
    const avgTargetPrice = targetPrices.reduce((acc, curr) => acc + curr.price, 0) / targetPrices.length;
    const upside = ((avgTargetPrice - stock.price) / stock.price) * 100;

    // Mock Volume Ratio (量比)
    const volumeRatio = (Math.random() * 1.5 + 0.8).toFixed(2);

    return (
        <div className="detail-panel">
            {/* Header */}
            <div className="detail-header">
                <div className="detail-stock-info">
                    <div className="stock-main">
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                            <h2>{stock.name} ({stock.code})</h2>
                            <button onClick={onClose} style={{ background: 'transparent', border: 'none', color: 'var(--text-secondary)', fontSize: '20px', cursor: 'pointer' }}>×</button>
                        </div>
                        <p>所属行业: {stock.industry || 'Finance'}</p>
                    </div>
                    <div className="price-main">
                        <div className="price-large" style={{ color: isUp ? 'var(--color-up)' : 'var(--color-down)' }}>
                            {periodData.price.toFixed(2)}
                        </div>
                        <div className="price-change-large" style={{ color: isUp ? 'var(--color-up)' : 'var(--color-down)' }}>
                            {periodData.change.toFixed(2)} ({periodData.changePercent.toFixed(2)}%) ({range}日)
                        </div>
                    </div>
                </div>

                <div className="stock-metrics">
                    <MetricItem label="换手率" value={`${stock.turnoverRate?.toFixed(2)}%`} />
                    <MetricItem label="量比" value={volumeRatio} />
                    <MetricItem label="市盈率" value={stock.pe?.toFixed(1) || '-'} />
                    <MetricItem label="市净率" value={stock.pb?.toFixed(2) || '-'} />
                </div>
            </div>

            {/* Signals */}
            <div className="signal-section">
                {[analysis.shortTerm, analysis.mediumTerm].map((signal, i) => (
                    <div key={i} className="signal-card" style={{ marginBottom: '12px', borderLeftColor: signal.sentiment === 'Bullish' ? 'var(--color-up)' : signal.sentiment === 'Bearish' ? 'var(--color-down)' : 'var(--color-neutral)' }}>
                        <div className="signal-icon" style={{
                            color: signal.sentiment === 'Bullish' ? 'var(--color-up)' : signal.sentiment === 'Bearish' ? 'var(--color-down)' : 'var(--color-neutral)',
                            background: signal.sentiment === 'Bullish' ? 'rgba(74, 222, 128, 0.15)' : signal.sentiment === 'Bearish' ? 'rgba(248, 113, 113, 0.15)' : 'rgba(251, 191, 36, 0.15)'
                        }}>
                            {signal.sentiment === 'Bullish' ? '🚀' : signal.sentiment === 'Bearish' ? '⚠️' : '⚖️'}
                        </div>
                        <div className="signal-content">
                            <h4 style={{ color: signal.sentiment === 'Bullish' ? 'var(--color-up)' : signal.sentiment === 'Bearish' ? 'var(--color-down)' : 'var(--color-neutral)' }}>
                                {signal.sentiment === 'Bullish' ? '多头信号' : signal.sentiment === 'Bearish' ? '空头信号' : '震荡信号'}: {signal.reason.split('，')[0]}
                            </h4>
                            <p>{signal.reason}</p>
                        </div>
                    </div>
                ))}
            </div>

            {/* Chart */}
            <div className="chart-section">
                <div className="chart-header">
                    <h3 className="chart-title">{stock.name} - 走势图</h3>
                    <div className="time-selector">
                        {([5, 10, 30, 60] as const).map((d) => (
                            <button
                                key={d}
                                className={`time-btn ${range === d ? 'active' : ''}`}
                                onClick={() => setRange(d)}
                            >
                                {d}日
                            </button>
                        ))}
                    </div>
                </div>
                <div className="chart-container" style={{ display: 'block' }}>
                    {stock.history ? (
                        <StockChart history={stock.history} name={stock.name} range={range} setRange={setRange} />
                    ) : (
                        <div className="chart-placeholder" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }}>
                            <p>加载图表数据中...</p>
                        </div>
                    )}
                </div>
            </div>

            {/* Prediction */}
            <div className="prediction-section">
                <div className="prediction-header">
                    <h3 className="chart-title">机构投资评级</h3>
                    <div className="prediction-score">
                        <span style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>收益预测</span>
                        <div className="score-circle">
                            <span className="score-text">10</span>
                        </div>
                    </div>
                </div>

                <div className="institution-list">
                    {targetPrices.map((tp, i) => (
                        <div key={i} className="institution-item">
                            <div className="institution-name">{tp.broker}</div>
                            <div className="institution-target">
                                <div className="target-price">{tp.price.toFixed(2)}元</div>
                                <div className="target-date">{tp.date}</div>
                            </div>
                        </div>
                    ))}
                </div>

                <div className="prediction-summary">
                    <p>
                        共有 <strong>{targetPrices.length}家</strong> 机构发布了预测，机构对该股的综合目标价为 <strong>{avgTargetPrice.toFixed(2)}元</strong>，
                        {avgTargetPrice > stock.price ? '高于' : '低于'}当前价 <strong style={{ color: avgTargetPrice > stock.price ? 'var(--color-up)' : 'var(--color-down)' }}>{Math.abs(upside).toFixed(2)}%</strong>
                    </p>
                </div>
            </div>
        </div>
    );
}

function MetricItem({ label, value }: { label: string, value: string }) {
    return (
        <div className="metric-item">
            <div className="metric-label">{label}</div>
            <div className="metric-value">{value}</div>
        </div>
    );
}
