import React, { useMemo } from 'react';
import { StockData } from '@/lib/stock';
import { analyzeStock } from '@/lib/analysis';
import StockChart from './StockChart';

interface DetailPanelProps {
    stock: StockData | null;
}

export default function DetailPanel({ stock }: DetailPanelProps) {
    const [range, setRange] = React.useState<5 | 10 | 30 | 60>(30);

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
            { broker: '华泰证券', price: current * (1 + Math.random() * 0.2), date: '2025-11-02' },
            { broker: '中金公司', price: current * (1 + Math.random() * 0.15), date: '2025-11-27' },
            { broker: '广发证券', price: current * (1 + Math.random() * 0.25), date: '2025-11-27' },
        ].sort((a, b) => b.price - a.price);
    }, [stock]);

    if (!stock || !periodData) {
        return (
            <div className="detail-panel" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#94a3b8' }}>
                请在左侧选择一支股票查看详情
            </div>
        );
    }

    const isUp = periodData.change >= 0;
    const analysis = analyzeStock(stock);

    const avgTargetPrice = targetPrices.reduce((a, b) => a + b.price, 0) / targetPrices.length;
    const upside = ((avgTargetPrice - stock.price) / stock.price) * 100;

    return (
        <div className="detail-panel">
            {/* 头部信息 */}
            <div className="detail-header">
                <div className="detail-stock-info">
                    <div className="stock-main">
                        <h2>{stock.name} ({stock.code})</h2>
                        <p>所属行业：{stock.industry}</p>
                    </div>
                    <div className="price-main">
                        <div className={`price-large ${isUp ? 'price-up' : 'price-down'}`}>
                            {periodData.price.toFixed(2)}
                        </div>
                        <div className={`price-change-large ${isUp ? 'price-up' : 'price-down'}`}>
                            {isUp ? '+' : ''}{periodData.change.toFixed(2)} ({periodData.changePercent.toFixed(2)}%)
                            <span style={{ fontSize: '12px', color: '#94a3b8', marginLeft: '8px' }}>({range}日)</span>
                        </div>
                    </div>
                </div>

                <div className="stock-metrics">
                    <div className="metric-item">
                        <div className="metric-label">换手率</div>
                        <div className="metric-value">{stock.turnoverRate?.toFixed(2)}<span className="metric-unit">%</span></div>
                    </div>
                    <div className="metric-item">
                        <div className="metric-label">量比</div>
                        <div className="metric-value">{(Math.random() * 1.5 + 0.5).toFixed(2)}</div>
                    </div>
                    <div className="metric-item">
                        <div className="metric-label">市盈率</div>
                        <div className="metric-value">{stock.pe?.toFixed(1)}</div>
                    </div>
                    <div className="metric-item">
                        <div className="metric-label">市净率</div>
                        <div className="metric-value">{stock.pb?.toFixed(2)}</div>
                    </div>
                </div>
            </div>

            {/* 智能信号 */}
            <div className="signal-section">
                {analysis.patterns.length > 0 ? (
                    analysis.patterns.map((p, i) => (
                        <div key={i} className="signal-card" style={{ marginBottom: '8px', borderLeftColor: p.type === 'Bullish' ? '#4ade80' : p.type === 'Bearish' ? '#f87171' : '#fbbf24' }}>
                            <div className="signal-icon" style={{
                                color: p.type === 'Bullish' ? '#4ade80' : p.type === 'Bearish' ? '#f87171' : '#fbbf24',
                                background: p.type === 'Bullish' ? 'rgba(74, 222, 128, 0.15)' : p.type === 'Bearish' ? 'rgba(248, 113, 113, 0.15)' : 'rgba(251, 191, 36, 0.15)'
                            }}>
                                {p.type === 'Bullish' ? '🚀' : p.type === 'Bearish' ? '⚠️' : '👀'}
                            </div>
                            <div className="signal-content">
                                <h4 style={{ color: p.type === 'Bullish' ? '#4ade80' : p.type === 'Bearish' ? '#f87171' : '#fbbf24' }}>
                                    {p.type === 'Bullish' ? '多头信号' : p.type === 'Bearish' ? '空头信号' : '观察信号'}：{p.name}
                                </h4>
                                <p>{p.description}</p>
                            </div>
                        </div>
                    ))
                ) : (
                    <div className="signal-card" style={{ borderLeftColor: '#94a3b8' }}>
                        <div className="signal-icon" style={{ color: '#94a3b8', background: 'rgba(148, 163, 184, 0.15)' }}>ℹ️</div>
                        <div className="signal-content">
                            <h4 style={{ color: '#94a3b8' }}>暂无明显技术形态信号</h4>
                            <p>当前市场走势平稳，建议结合基本面分析。</p>
                        </div>
                    </div>
                )}
            </div>

            {/* 走势图 */}
            <div className="chart-section">
                <div className="chart-header">
                    <h3 className="chart-title">{stock.name} - 走势图</h3>
                    <div className="time-selector">
                        {[5, 10, 30, 60].map((d) => (
                            <button
                                key={d}
                                className={`time-btn ${range === d ? 'active' : ''}`}
                                onClick={() => setRange(d as any)}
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

            {/* 机构预测 */}
            <div className="prediction-section">
                <div className="prediction-header">
                    <h3 className="chart-title">机构投资评级</h3>
                    <div className="prediction-score">
                        <span style={{ fontSize: '14px', color: '#94a3b8' }}>收益预测</span>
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
                        {avgTargetPrice > stock.price ? '高于' : '低于'}当前价 <strong style={{ color: avgTargetPrice > stock.price ? '#4ade80' : '#f87171' }}>{Math.abs(upside).toFixed(2)}%</strong>
                    </p>
                </div>
            </div>
        </div>
    );
}
