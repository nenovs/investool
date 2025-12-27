'use client';

import React from 'react';
import { StockData, formatNumber } from '@/lib/stock';
import { UserStockConfig } from '@/hooks/usePortfolio';

interface MobileStockListProps {
    stocks: StockData[];
    configs: UserStockConfig[];
    onSelect: (code: string) => void;
    onPinTop: (code: string) => void;
    onPinBottom: (code: string) => void;
    onDelete: (code: string) => void;
    onRemoveTag: (code: string, tag: string) => void;
    onEditTags: (code: string) => void; // Used for "Manage" or "+"
}

export default function MobileStockList({
    stocks,
    configs,
    onSelect,
    onPinTop,
    onPinBottom,
    onDelete,
    onRemoveTag,
    onEditTags
}: MobileStockListProps) {

    if (stocks.length === 0) {
        return (
            <div style={{ flex: 1, display: 'flex', justifyContent: 'center', alignItems: 'center', color: 'var(--text-secondary)' }}>
                暂无股票
            </div>
        );
    }

    return (
        <div style={{ flex: 1, overflowY: 'auto', padding: '12px', display: 'flex', flexDirection: 'column', gap: '12px', paddingBottom: '100px' }}>
            {stocks.map(stock => {
                const config = configs.find(c => c.code === stock.code);
                return (
                    <StockCard
                        key={stock.code}
                        stock={stock}
                        config={config}
                        onSelect={() => onSelect(stock.code)}
                        onPinTop={() => onPinTop(stock.code)}
                        onPinBottom={() => onPinBottom(stock.code)}
                        onDelete={() => onDelete(stock.code)}
                        onRemoveTag={(tag: string) => onRemoveTag(stock.code, tag)}
                        onAddTag={() => onEditTags(stock.code)}
                    />
                );
            })}
        </div>
    );
}

function StockCard({ stock, config, onSelect, onPinTop, onPinBottom, onDelete, onRemoveTag, onAddTag }: any) {
    const isUp = stock.change >= 0;
    const color = isUp ? 'var(--color-up)' : 'var(--color-down)';

    return (
        <div
            onClick={onSelect}
            style={{
                background: 'var(--bg-card)',
                borderRadius: '12px',
                padding: '16px',
                border: config?.pinStatus === 'top' ? `2px solid ${color}` : config?.pinStatus === 'bottom' ? '1px solid var(--text-secondary)' : '1px solid var(--border)',
                display: 'flex',
                flexDirection: 'column',
                gap: '8px',
                boxShadow: 'var(--shadow)',
                position: 'relative'
            }}
        >
            {/* Top Badge */}
            {config?.pinStatus === 'top' && (
                <div style={{ position: 'absolute', top: 0, left: 0, background: color, color: '#fff', fontSize: '10px', padding: '2px 8px', borderTopLeftRadius: '10px', borderBottomRightRadius: '8px' }}>Top</div>
            )}
            {config?.pinStatus === 'bottom' && (
                <div style={{ position: 'absolute', top: 0, left: 0, background: 'var(--text-secondary)', color: '#fff', fontSize: '10px', padding: '2px 8px', borderTopLeftRadius: '10px', borderBottomRightRadius: '8px' }}>Bottom</div>
            )}

            {/* Top Row: Info & Price */}
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                {/* Left Info */}
                <div style={{ flex: 1 }}>
                    <div style={{ fontSize: '16px', fontWeight: 600, color: color }}>
                        {stock.name}
                    </div>
                    <div style={{ fontSize: '12px', color: 'var(--text-secondary)', display: 'flex', gap: '6px', alignItems: 'center', marginTop: '4px' }}>
                        <span>{stock.code}</span>
                        {config?.industry && (
                            <span style={{ background: 'var(--bg-hover)', padding: '1px 4px', borderRadius: '4px' }}>
                                {config.industry}
                            </span>
                        )}
                    </div>
                </div>

                {/* Right Price */}
                <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '18px', fontWeight: 700, color }}>
                        {formatNumber(stock.price)}
                    </div>
                    <div style={{ fontSize: '12px', color }}>
                        {isUp ? '+' : ''}{formatNumber(stock.change)} ({isUp ? '+' : ''}{formatNumber(stock.changePercent)}%)
                    </div>
                </div>
            </div>

            <div style={{ height: '1px', background: 'var(--border)', margin: '4px 0' }} />

            {/* Bottom Row: Tags & Actions */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>

                {/* Tag Area (Wrap) */}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', flex: 1 }}>
                    {config?.tags && config.tags.map((tag: string) => (
                        <div key={tag} style={{
                            fontSize: '10px',
                            padding: '2px 4px 2px 6px',
                            borderRadius: '4px',
                            background: 'var(--bg-hover)',
                            color: 'var(--text-secondary)',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '4px'
                        }}>
                            <span>{tag}</span>
                            <div style={{ width: '1px', height: '10px', background: 'var(--text-secondary)', opacity: 0.3 }}></div>
                            <span
                                onClick={(e) => { e.stopPropagation(); onRemoveTag(tag); }}
                                style={{ cursor: 'pointer', color: 'var(--text-secondary)', fontWeight: 'bold' }}
                            >
                                ✕
                            </span>
                        </div>
                    ))}
                    {/* Add Tag Button */}
                    <button
                        onClick={(e) => { e.stopPropagation(); onAddTag(); }}
                        style={{
                            fontSize: '14px', padding: '0 6px', borderRadius: '4px',
                            border: '1px solid var(--border)', background: 'transparent', color: 'var(--primary)',
                            display: 'flex', alignItems: 'center', lineHeight: 1
                        }}
                    >
                        +
                    </button>
                </div>

                {/* Quick Actions (Top/Bottom/Delete) */}
                <div style={{ display: 'flex', gap: '12px' }}>
                    <ActionButton
                        icon="↑" label="置顶"
                        active={config?.pinStatus === 'top'}
                        onClick={() => onPinTop()}
                        color="var(--color-up)"
                    />
                    <ActionButton
                        icon="↓" label="置底"
                        active={config?.pinStatus === 'bottom'}
                        onClick={() => onPinBottom()}
                        color="var(--text-secondary)"
                    />
                    <ActionButton
                        icon="✕" label="删除"
                        onClick={() => onDelete()}
                        color="var(--text-secondary)"
                        danger
                    />
                </div>

            </div>
        </div>
    );
}

function ActionButton({ icon, label, onClick, active, color, danger }: any) {
    return (
        <button
            onClick={(e) => { e.stopPropagation(); onClick(); }}
            style={{
                background: 'transparent',
                border: 'none',
                display: 'flex', flexDirection: 'column', alignItems: 'center',
                cursor: 'pointer',
                opacity: active ? 1 : 0.6
            }}
        >
            <span style={{
                fontSize: '18px', fontWeight: 700,
                color: danger ? 'var(--color-down)' : (active ? color : 'var(--text-secondary)')
            }}>
                {icon}
            </span>
            <span style={{ fontSize: '10px', color: 'var(--text-secondary)' }}>
                {label}
            </span>
        </button>
    )
}
