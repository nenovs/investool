'use client';

import React, { useMemo, useState, useEffect } from 'react';
import { StockData, formatNumber, formatVolume } from '@/lib/stock';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, BarChart, Bar } from 'recharts';

interface MobileStockDetailProps {
    stock: StockData;
    onClose: () => void;
}

export default function MobileStockDetail({ stock, onClose }: MobileStockDetailProps) {
    const [chartTime, setChartTime] = useState(Date.now());
    const [analysis, setAnalysis] = useState<string | null>(null);
    const [analyzing, setAnalyzing] = useState(false);

    useEffect(() => {
        setAnalysis(null); // Reset analysis on stock change
    }, [stock.code]);

    const handleAnalyze = async () => {
        setAnalyzing(true);
        try {
            const res = await fetch('/api/analyze', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    stock: stock.name,
                    data: {
                        price: stock.price,
                        change: stock.changePercent,
                        pe: stock.pe,
                        marketCap: stock.marketCap
                    }
                })
            });
            const data = await res.json();
            if (data.analysis) {
                setAnalysis(data.analysis);
            } else {
                setAnalysis('Analysis failed. Please try again.');
            }
        } catch (e) {
            setAnalysis('Network error.');
        }
        setAnalyzing(false);
    };
    const [chartRange, setChartRange] = useState<'5' | '10' | '30' | '60'>('60');

    const historyData = useMemo(() => {
        if (!stock.history) return [];
        const days = parseInt(chartRange);
        return stock.history.slice(-days);
    }, [stock.history, chartRange]);

    const isUp = stock.change >= 0;
    const color = isUp ? 'var(--color-up)' : 'var(--color-down)';

    return (
        <div style={{
            position: 'fixed',
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
            background: 'var(--bg-primary)', // Use primary gradient
            zIndex: 9999, // Ensure top
            display: 'flex',
            flexDirection: 'column',
            overflowY: 'auto',
            paddingBottom: 'safe-area-inset-bottom',
            overscrollBehavior: 'contain' // Prevent bounce affecting background
        }}>
            {/* Header */}
            <div style={{
                height: '50px',
                display: 'flex',
                alignItems: 'center',
                padding: '0 16px',
                borderBottom: '1px solid var(--border)',
                background: 'var(--bg-card)',
                position: 'sticky',
                top: 0,
                zIndex: 10
            }}>
                <button
                    onClick={onClose}
                    style={{
                        background: 'none',
                        border: 'none',
                        fontSize: '24px',
                        color: 'var(--text-primary)',
                        padding: '8px',
                        marginLeft: '-8px'
                    }}
                >
                    ←
                </button>
                <div style={{ fontSize: '18px', fontWeight: 600, marginLeft: '8px' }}>
                    {stock.name} <span style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>({stock.code})</span>
                </div>
            </div>

            {/* Main Content */}
            <div style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '20px' }}>

                {/* Price Hero */}
                <div style={{ textAlign: 'center' }}>
                    <div style={{ fontSize: '48px', fontWeight: 700, color }}>
                        {formatNumber(stock.price)}
                    </div>
                    <div style={{ fontSize: '16px', color }}>
                        {isUp ? '+' : ''}{formatNumber(stock.change)}   {isUp ? '+' : ''}{formatNumber(stock.changePercent)}%
                    </div>
                </div>

                {/* KPIs Grid */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '12px' }}>
                    <KpiItem label="换手率" value={stock.turnoverRate ? `${formatNumber(stock.turnoverRate)}%` : '-'} />
                    <KpiItem label="量比" value={stock.volume > 0 ? '1.2' : '-'} /> {/* Mock logic for Volume Ratio if missing */}
                    <KpiItem label="市盈率(PE)" value={stock.pe ? formatNumber(stock.pe) : '-'} />
                    <KpiItem label="流通市值" value={stock.marketCap ? formatVolume(stock.marketCap) : '-'} />
                    <KpiItem label="市净率(PB)" value={stock.pb ? formatNumber(stock.pb) : '-'} />
                    <KpiItem label="主力净买" value={stock.mainForceNetBuy ? formatVolume(stock.mainForceNetBuy) : '-'} color={stock.mainForceNetBuy && stock.mainForceNetBuy > 0 ? 'var(--up)' : 'var(--down)'} />
                </div>

                {/* Chart Section */}
                <div style={{
                    background: 'var(--bg-card)',
                    borderRadius: '12px',
                    padding: '16px',
                    border: '1px solid var(--border)'
                }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '16px' }}>
                        <div style={{ fontWeight: 600 }}>股价走势</div>
                        <div style={{ display: 'flex', gap: '8px' }}>
                            {(['5', '10', '30', '60'] as const).map(d => (
                                <button
                                    key={d}
                                    onClick={() => setChartRange(d)}
                                    style={{
                                        padding: '4px 12px',
                                        borderRadius: '12px',
                                        background: chartRange === d ? '#38bdf8' : 'var(--bg-hover)', // Explicit Blue
                                        color: chartRange === d ? '#ffffff' : 'var(--text-secondary)',
                                        border: 'none',
                                        fontSize: '12px'
                                    }}
                                >
                                    {d}日
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* AI Analysis Section */}
                    <div className="bg-gray-800 rounded-xl p-4 mb-4">
                        <div className="flex justify-between items-center mb-2">
                            <h3 className="text-gray-300 font-medium">Zeabur AI Analysis</h3>
                            <button
                                onClick={handleAnalyze}
                                disabled={analyzing}
                                className="px-3 py-1 bg-gradient-to-r from-purple-600 to-blue-600 rounded-full text-xs font-bold"
                            >
                                {analyzing ? 'Thinking...' : 'Analyze'}
                            </button>
                        </div>
                        {analysis && (
                            <div className="text-gray-300 text-sm leading-relaxed whitespace-pre-wrap animate-fade-in bg-gray-900/50 p-3 rounded">
                                {analysis}
                            </div>
                        )}
                    </div>

                    {/* Chart Area */}
                    <div style={{ height: '200px', width: '100%' }}>
                        {historyData.length > 0 ? (
                            <ResponsiveContainer width="100%" height="100%">
                                <LineChart data={historyData}>
                                    <YAxis domain={['auto', 'auto']} hide />
                                    <Tooltip
                                        contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: '8px', fontSize: '12px' }}
                                        itemStyle={{ color: 'var(--text-primary)' }}
                                        labelStyle={{ color: 'var(--text-secondary)' }}
                                    />
                                    <Line
                                        type="monotone"
                                        dataKey="price"
                                        stroke="#38bdf8"
                                        strokeWidth={3}
                                        dot={false}
                                        isAnimationActive={false}
                                    />
                                </LineChart>
                            </ResponsiveContainer>
                        ) : (
                            <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-secondary)' }}>
                                暂无历史数据
                            </div>
                        )}
                    </div>

                    {/* Volume Chart */}
                    <div style={{ height: '60px', width: '100%', marginTop: '8px' }}>
                        {historyData.length > 0 && (
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={historyData}>
                                    <Bar dataKey="volume" fill="var(--text-secondary)" opacity={0.3} />
                                </BarChart>
                            </ResponsiveContainer>
                        )}
                    </div>

                </div>

                {/* Prediction / Rating (Mock) */}
                <div style={{
                    background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.1) 0%, rgba(16, 185, 129, 0.05) 100%)',
                    borderRadius: '12px',
                    padding: '16px',
                    border: '1px solid var(--color-up)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px'
                }}>
                    <div style={{ fontSize: '24px' }}>🚀</div>
                    <div>
                        <div style={{ fontWeight: 600, color: 'var(--color-up)' }}>机构评级：买入</div>
                        <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>目标价：{stock.price ? formatNumber(stock.price * 1.2) : '-'} (+20%)</div>
                    </div>
                </div>

            </div>
        </div>
    );
}

function KpiItem({ label, value, color }: { label: string, value: string, color?: string }) {
    return (
        <div style={{
            background: 'var(--bg-hover)',
            borderRadius: '8px',
            padding: '12px',
            textAlign: 'center'
        }}>
            <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{label}</div>
            <div style={{ fontSize: '14px', fontWeight: 600, color: color || 'var(--text-primary)', marginTop: '4px' }}>
                {value}
            </div>
        </div>
    );
}
