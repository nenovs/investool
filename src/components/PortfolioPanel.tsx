import { useState, useMemo } from 'react';
import { StockData } from '@/lib/stock';
import { analyzeStock } from '@/lib/analysis';
import { UserStockConfig } from '@/hooks/usePortfolio';

interface Props {
    data: StockData[];
    configs: UserStockConfig[];
    onSelect: (stock: StockData) => void;
    selectedCode?: string;
    filterTag: string;
    setFilterTag: (tag: string) => void;
    onAddTag: (code: string, tag: string) => void;
    onRemoveTag: (code: string, tag: string) => void;
    onTogglePin: (code: string, status: 'top' | 'bottom' | null) => void;
    onRemoveStock: (code: string) => void;
}

export default function PortfolioPanel({ data, configs, onSelect, selectedCode, filterTag, setFilterTag, onAddTag, onRemoveTag, onTogglePin, onRemoveStock }: Props) {
    const [sortOrder, setSortOrder] = useState<'default' | 'asc' | 'desc'>('default');

    // Calculate dynamic tags (appear >= 2 times)
    const dynamicTags = useMemo(() => {
        const tagCounts: Record<string, number> = {};
        configs.forEach(c => {
            c.tags.forEach(t => {
                tagCounts[t] = (tagCounts[t] || 0) + 1;
            });
        });
        return Object.entries(tagCounts)
            .filter(([tag, count]) => count >= 2 && tag !== '待观察') // '待观察' is already default
            .map(([tag]) => tag);
    }, [configs]);


    // Get all unique tags for quick add
    const allTags = useMemo(() => {
        const tags = new Set<string>();
        configs.forEach(c => c.tags.forEach(t => tags.add(t)));
        return Array.from(tags);
    }, [configs]);

    const filteredData = useMemo(() => {
        let result = data.filter(stock => {
            const config = configs.find(c => c.code === stock.code);
            if (!config) return false;
            if (filterTag === 'All') return true;
            return config.tags.includes(filterTag);
        });

        // Sorting Logic: Pin Status -> Sort Order -> Default
        result.sort((a, b) => {
            const configA = configs.find(c => c.code === a.code);
            const configB = configs.find(c => c.code === b.code);

            const pinA = configA?.pinStatus;
            const pinB = configB?.pinStatus;

            // 1. Pin Priority
            if (pinA === 'top' && pinB !== 'top') return -1;
            if (pinB === 'top' && pinA !== 'top') return 1;
            if (pinA === 'bottom' && pinB !== 'bottom') return 1;
            if (pinB === 'bottom' && pinA !== 'bottom') return -1;

            // 2. Sort Order (Change %)
            if (sortOrder !== 'default') {
                const changeA = a.changePercent;
                const changeB = b.changePercent;
                return sortOrder === 'asc' ? changeA - changeB : changeB - changeA;
            }

            return 0; // Default order (as received)
        });

        return result;
    }, [data, configs, filterTag, sortOrder]);

    const handleAddTag = (e: React.MouseEvent, code: string) => {
        e.stopPropagation();
        const tag = prompt(`请输入新标签`);
        if (tag) onAddTag(code, tag);
    };

    const handleRemoveTag = (e: React.MouseEvent, code: string, tag: string) => {
        e.stopPropagation();
        onRemoveTag(code, tag);
    };

    const toggleSort = () => {
        setSortOrder(prev => prev === 'default' ? 'desc' : prev === 'desc' ? 'asc' : 'default');
    };

    return (
        <div className="portfolio-panel" style={{
            background: 'var(--bg-card)',
            backdropFilter: 'var(--glass)',
            borderRadius: '12px',
            boxShadow: 'var(--shadow)',
            border: '1px solid var(--border)',
            display: 'flex',
            flexDirection: 'column',
            minHeight: 0
        }}>
            {/* Panel Header */}
            <div className="panel-header" style={{
                padding: '12px 16px',
                background: 'var(--bg-card)',
                borderBottom: '1px solid var(--border)',
                flexShrink: 0
            }}>
                <h3 className="panel-title" style={{
                    fontSize: '14px',
                    fontWeight: 600,
                    color: 'var(--text-primary)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    marginBottom: '8px'
                }}>
                    <span>📊</span>
                    我的投资组合
                </h3>
                <div className="panel-controls" style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '8px'
                }}>
                    <div className="filter-tabs" style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                        {['All', '持有', '待观察', ...dynamicTags].map(tag => (
                            <div
                                key={tag}
                                className={`filter - tab ${filterTag === tag ? 'active' : ''} `}
                                onClick={() => setFilterTag(tag)}
                                style={{
                                    padding: '4px 10px',
                                    borderRadius: '12px',
                                    fontSize: '11px',
                                    cursor: 'pointer',
                                    transition: 'all 0.3s',
                                    background: filterTag === tag ? 'linear-gradient(90deg, #38bdf8 0%, #22d3ee 100%)' : 'var(--bg-card)',
                                    color: filterTag === tag ? '#0f172a' : 'var(--text-secondary)',
                                    border: filterTag === tag ? '1px solid transparent' : '1px solid var(--border)'
                                }}
                            >
                                {tag === 'All' ? '全部' : tag}
                            </div>
                        ))}
                    </div>
                    <button
                        onClick={toggleSort}
                        className="sort-btn"
                        style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '4px',
                            padding: '4px 8px',
                            border: '1px solid var(--border)',
                            background: sortOrder !== 'default' ? 'linear-gradient(90deg, #38bdf8 0%, #22d3ee 100%)' : 'var(--bg-card)',
                            borderRadius: '8px',
                            cursor: 'pointer',
                            fontSize: '11px',
                            color: sortOrder !== 'default' ? '#0f172a' : 'var(--text-secondary)',
                            transition: 'all 0.3s'
                        }}
                    >
                        <span>{sortOrder === 'asc' ? '📈' : '📉'}</span>
                        <span>{sortOrder === 'default' ? '排序' : sortOrder === 'desc' ? '跌幅' : '涨幅'}</span>
                    </button>
                </div>
            </div>

            {/* Tag Filter Section - Placeholder for now as we have tabs above, but keeping structure if needed */}
            {/* 
            <div className="tag-filter-section" style={{ padding: '8px 16px', background: 'var(--bg-card)', borderBottom: '1px solid var(--border)', flexShrink: 0 }}>
                <div className="tag-filter-title" style={{ fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '6px' }}>标签筛选</div>
                <div className="tag-filter-list" style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                    <div className="tag-filter-item" style={{ padding: '3px 8px', borderRadius: '10px', fontSize: '10px', background: 'rgba(56, 189, 248, 0.15)', color: '#38bdf8', cursor: 'pointer', border: '1px solid transparent' }}>机器人+</div>
                </div>
            </div> 
            */}

            {/* Stock List */}
            <div className="stock-list" style={{ flex: 1, overflowY: 'auto', overflowX: 'hidden', padding: '4px' }}>
                {filteredData.map(stock => {
                    const config = configs.find(c => c.code === stock.code);
                    const analysis = analyzeStock(stock);
                    const isUp = stock.change >= 0;
                    const pinStatus = config?.pinStatus;

                    return (
                        <div
                            key={stock.code}
                            className={`stock - item group ${selectedCode === stock.code ? 'active' : ''} `}
                            onClick={() => onSelect(stock)}
                            style={{
                                padding: '8px 12px',
                                borderBottom: '1px solid var(--border)',
                                cursor: 'pointer',
                                transition: 'all 0.3s',
                                position: 'relative',
                                borderRadius: '8px',
                                margin: '2px',
                                display: 'flex',
                                flexDirection: 'column',
                                gap: '6px',
                                background: selectedCode === stock.code ? 'var(--bg-active)' :
                                    pinStatus === 'top' ? 'var(--bg-pinned-top)' :
                                        pinStatus === 'bottom' ? 'var(--bg-pinned-bottom)' : 'transparent',
                                borderLeft: selectedCode === stock.code ? '3px solid #38bdf8' : '3px solid transparent'
                            }}
                        >
                            {/* Header: Name/Code & Price */}
                            <div className="stock-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <div className="stock-main-info" style={{ display: 'flex', alignItems: 'baseline', gap: '8px' }}>
                                    <div className="stock-name" style={{ fontSize: '13px', fontWeight: 500, color: 'var(--text-primary)' }}>{stock.name}</div>
                                    <div className="stock-code" style={{ fontSize: '11px', color: 'var(--text-secondary)', fontFamily: "'Courier New', monospace" }}>{stock.code}</div>
                                </div>

                                <div className="stock-pin-controls" style={{ display: 'flex', gap: '2px', marginLeft: 'auto', marginRight: '8px' }}>
                                    <button
                                        onClick={(e) => { e.stopPropagation(); onTogglePin(stock.code, 'top'); }}
                                        className={`pin-btn ${pinStatus === 'top' ? 'active' : ''}`}
                                        title="置顶"
                                        style={{
                                            width: '20px', height: '20px', border: '1px solid var(--color-neutral)', background: pinStatus === 'top' ? 'var(--color-neutral)' : 'transparent', cursor: 'pointer', fontSize: '12px',
                                            color: pinStatus === 'top' ? '#0f172a' : 'var(--color-neutral)',
                                            borderRadius: '4px', display: 'flex', alignItems: 'center', justifyContent: 'center',
                                            transition: 'all 0.2s'
                                        }}
                                    >
                                        ↑
                                    </button>
                                    <button
                                        onClick={(e) => { e.stopPropagation(); onTogglePin(stock.code, 'bottom'); }}
                                        className={`pin-btn ${pinStatus === 'bottom' ? 'active' : ''}`}
                                        title="置底"
                                        style={{
                                            width: '20px', height: '20px', border: '1px solid var(--color-neutral)', background: pinStatus === 'bottom' ? 'var(--color-neutral)' : 'transparent', cursor: 'pointer', fontSize: '12px',
                                            color: pinStatus === 'bottom' ? '#0f172a' : 'var(--color-neutral)',
                                            borderRadius: '4px', display: 'flex', alignItems: 'center', justifyContent: 'center',
                                            transition: 'all 0.2s'
                                        }}
                                    >
                                        ↓
                                    </button>
                                    <button
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            if (confirm('确定要删除吗?')) onRemoveStock(stock.code);
                                        }}
                                        className="pin-btn"
                                        title="删除"
                                        style={{
                                            width: '20px', height: '20px', border: '1px solid var(--color-neutral)', background: 'transparent', cursor: 'pointer', fontSize: '12px',
                                            color: 'var(--color-neutral)',
                                            borderRadius: '4px', display: 'flex', alignItems: 'center', justifyContent: 'center',
                                            transition: 'all 0.2s',
                                            marginLeft: '4px'
                                        }}
                                    >
                                        ×
                                    </button>
                                </div>

                                <div className="stock-price-compact" style={{ textAlign: 'right', display: 'flex', flexDirection: 'column', gap: '2px' }}>
                                    <div className="price-current-compact" style={{ fontSize: '15px', fontWeight: 600, color: isUp ? 'var(--color-up)' : 'var(--color-down)' }}>
                                        {stock.price.toFixed(2)}
                                    </div>
                                    <div className="price-change-compact" style={{ fontSize: '11px', color: isUp ? 'var(--color-up)' : 'var(--color-down)' }}>
                                        {isUp ? '+' : ''}{stock.changePercent.toFixed(2)}%
                                    </div>
                                </div>
                            </div>

                            {/* Tags */}
                            <div className="stock-tags-compact" style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                                {config?.tags.map(tag => (
                                    <span
                                        key={tag}
                                        className="tag-compact"
                                        onClick={(e) => { e.stopPropagation(); setFilterTag(tag); }}
                                        style={{
                                            padding: '2px 6px',
                                            borderRadius: '10px',
                                            fontSize: '10px',
                                            fontWeight: 500,
                                            background: tag === '待观察' ? 'rgba(251, 191, 36, 0.15)' : 'rgba(56, 189, 248, 0.15)',
                                            color: tag === '待观察' ? '#fbbf24' : '#38bdf8',
                                            cursor: 'pointer',
                                            border: '1px solid transparent',
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: '4px'
                                        }}
                                    >
                                        {tag}
                                        <span
                                            onClick={(e) => handleRemoveTag(e, stock.code, tag)}
                                            style={{ opacity: 0.6, fontSize: '10px' }}
                                        >
                                            ×
                                        </span>
                                    </span>
                                ))}
                                <span
                                    className="tag-compact"
                                    onClick={(e) => handleAddTag(e, stock.code)}
                                    style={{
                                        padding: '2px 6px',
                                        borderRadius: '10px',
                                        fontSize: '10px',
                                        fontWeight: 500,
                                        background: 'rgba(148, 163, 184, 0.1)',
                                        color: 'var(--text-secondary)',
                                        cursor: 'pointer',
                                        border: '1px solid transparent'
                                    }}
                                >
                                    +
                                </span>
                            </div>

                            {/* Analysis Bars */}
                            <div className="stock-analysis-compact" style={{ display: 'flex', gap: '16px' }}>
                                <CompactAnalysisBar label="短期" sentiment={analysis.shortTerm.sentiment} probability={analysis.shortTerm.probability} />
                                <CompactAnalysisBar label="中期" sentiment={analysis.mediumTerm.sentiment} probability={analysis.mediumTerm.probability} />
                                <CompactAnalysisBar label="长期" sentiment={analysis.longTerm.sentiment} probability={analysis.longTerm.probability} />
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}

function CompactAnalysisBar({ label, sentiment, probability }: { label: string, sentiment: 'Bullish' | 'Bearish' | 'Neutral', probability: number }) {
    let color = 'var(--color-neutral)'; // Neutral (Amber)
    let text = '看平';

    if (sentiment === 'Bullish') {
        color = 'var(--color-up)'; // Use variable
        text = '看涨';
    } else if (sentiment === 'Bearish') {
        color = 'var(--color-down)'; // Use variable
        text = '看跌';
    }

    return (
        <div className="analysis-item-compact" style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
            <div className="analysis-label-compact" style={{ fontSize: '10px', color: 'var(--text-secondary)' }}>{label}</div>
            <div className="analysis-value-compact" style={{ fontSize: '11px', fontWeight: 500, color }}>{text} {probability}%</div>
            <div className="probability-bar-compact" style={{ height: '2px', width: '40px', background: 'rgba(148, 163, 184, 0.2)', borderRadius: '1px', overflow: 'hidden' }}>
                <div
                    className="probability-fill-compact"
                    style={{ width: `${probability}% `, background: color, height: '100%', transition: 'width 0.5s ease' }}
                ></div>
            </div>
        </div>
    );
}

