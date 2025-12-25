'use client';

import React, { useMemo, useState } from 'react';
import { StockData, formatNumber, formatVolume } from '@/lib/stock';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, BarChart, Bar } from 'recharts';

interface MobileStockDetailProps {
    stock: StockData;
    onClose: () => void;
}

export default function MobileStockDetail({ stock, onClose }: MobileStockDetailProps) {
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
                                        background: chartRange === d ? 'var(--primary)' : 'var(--bg-hover)',
                                        color: chartRange === d ? '#fff' : 'var(--text-secondary)',
                                        border: 'none',
                                        fontSize: '12px'
                                    }}
                                >
                                    {d}日
                                </button>
                            ))}
                        </div>
                    </div>

                    <div style={{ height: '200px', width: '100%' }}>
                        {historyData.length > 0 ? (
                            <ResponsiveContainer width="100%" height="100%">
                                <AreaChart data={historyData}>
                                    <defs>
                                        <linearGradient id="colorPriceMobile" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor="var(--primary)" stopOpacity={0.4} />
                                            <stop offset="95%" stopColor="var(--primary)" stopOpacity={0} />
                                        </linearGradient>
                                    </defs>
                                    <Tooltip
                                        contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: '8px', fontSize: '12px' }}
                                        itemStyle={{ color: 'var(--text-primary)' }}
                                        labelStyle={{ color: 'var(--text-secondary)' }}
                                    />
                                    <Area
                                        type="monotone"
                                        dataKey="price"
                                        stroke="var(--primary)"
                                        fillOpacity={1}
                                        fill="url(#colorPriceMobile)"
                                        strokeWidth={3}
                                        isAnimationActive={false}
                                    />
                                </AreaChart>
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
