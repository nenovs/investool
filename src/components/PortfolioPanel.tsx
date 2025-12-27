import { useState, useMemo } from 'react';
import { StockData } from '@/lib/stock';
import { analyzeStock } from '@/lib/analysis';
import { UserStockConfig } from '@/hooks/usePortfolio';
import TagManagerDialog from './TagManagerDialog';

interface Props {
    title: string; // Added title prop
    data: StockData[];
    configs: UserStockConfig[];
    onSelect: (stock: StockData) => void;
    selectedCode?: string;
    filterTags: string[]; // CHANGED
    onFilterChange: (tags: string[]) => void; // CHANGED
    onAddTag: (code: string, tag: string) => void;
    onRemoveTag: (code: string, tag: string) => void;
    onRemoveTagGlobally?: (tag: string) => void;
    onTogglePin: (code: string, status: 'top' | 'bottom' | null) => void;
    onRemoveStock: (code: string) => void;
}

export default function PortfolioPanel({ title, data, configs, onSelect, selectedCode, filterTags, onFilterChange, onAddTag, onRemoveTag, onRemoveTagGlobally, onTogglePin, onRemoveStock }: Props) {
    const [sortOrder, setSortOrder] = useState<'default' | 'asc' | 'desc'>('default');
    const [activeTagDialogStock, setActiveTagDialogStock] = useState<string | null>(null);
    const [timeMode, setTimeMode] = useState<'realtime' | 't-1'>('realtime');

    // Local state for Multi-select confirmation
    const [tempTags, setTempTags] = useState<string[]>(filterTags);

    // Sync tempTags when prop changes (e.g. switching tabs calls parent state change)
    useMemo(() => {
        setTempTags(filterTags);
    }, [filterTags]);

    // Calculate dynamic tags (appear >= 2 times)
    const dynamicTags = useMemo(() => {
        const tagCounts: Record<string, number> = {};
        configs.forEach(c => {
            c.tags.forEach(t => {
                tagCounts[t] = (tagCounts[t] || 0) + 1;
            });
        });
        return Object.entries(tagCounts)
            .filter(([tag, count]) => count >= 1 && !['All', '持有', '待观察'].includes(tag))
            .map(([tag]) => tag);
    }, [configs]);

    // Get all unique tags for quick add
    const allTags = useMemo(() => {
        const tags = new Set<string>();
        configs.forEach(c => c.tags.forEach(t => tags.add(t)));
        return Array.from(tags).sort();
    }, [configs]);

    const filteredData = useMemo(() => {
        let result = data.filter(stock => {
            const config = configs.find(c => c.code === stock.code);
            if (!config) return false;

            // If All is selected or list empty, show all
            if (filterTags.includes('All') || filterTags.length === 0) return true;

            // Check if ALL selected tags match (Intersection / AND logic)
            // The stock must satisfy EVERY selected tag in the filter list.
            // A "match" means the tag exists in the stock's tags, hot_concepts, or matches its industry.
            return filterTags.every(tag => {
                if (tag === 'All') return true;
                const matchesTag = config.tags?.includes(tag);
                const matchesConcept = config.hot_concepts?.includes(tag);
                const matchesIndustry = config.industry === tag;
                const result = matchesTag || matchesConcept || matchesIndustry;

                return result;
            });
        });

        // Sorting Logic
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

            return 0; // Default order
        });

        return result;
    }, [data, configs, filterTags, sortOrder]);

    const handleTagClick = (tag: string) => {
        if (tag === 'All') {
            setTempTags(['All']);
            return;
        }

        let newTags = [...tempTags];
        if (newTags.includes('All')) {
            newTags = []; // Clear All if selecting specific
        }

        if (newTags.includes(tag)) {
            newTags = newTags.filter(t => t !== tag);
        } else {
            newTags.push(tag);
        }

        if (newTags.length === 0) {
            newTags = ['All'];
        }
        setTempTags(newTags);
    };

    const handleAddTag = (e: React.MouseEvent, code: string) => {
        e.stopPropagation();
        setActiveTagDialogStock(code);
    };

    const handleRemoveTag = (e: React.MouseEvent, code: string, tag: string) => {
        e.stopPropagation();
        onRemoveTag(code, tag);
    };

    const toggleSort = () => {
        setSortOrder(prev => prev === 'default' ? 'desc' : prev === 'desc' ? 'asc' : 'default');
    };

    // Helper to get display data based on time mode
    const getDisplayData = (stock: StockData) => {
        if (timeMode === 'realtime') {
            return {
                price: stock.price,
                change: stock.change,
                changePercent: stock.changePercent,
                isUp: stock.change >= 0
            };
        } else {
            // T-1 Logic with Time Check
            const now = new Date();
            // Beijing Time is UTC+8. System time assumed correct.
            const isAfterClose = now.getHours() > 15 || (now.getHours() === 15 && now.getMinutes() >= 30);

            // 1. After 15:30: T-1 View shows Today's Closing Data (Latest)
            if (isAfterClose) {
                return {
                    price: stock.price,
                    change: stock.change,
                    changePercent: stock.changePercent,
                    isUp: stock.change >= 0
                };
            }

            // 2. Before 15:30: T-1 View shows Yesterday's Closing Data
            // Try to find correct history item
            if (stock.history && stock.history.length > 0) {
                let lastIdx = stock.history.length - 1;

                // If the last history item is Today (same date as current quote), step back
                // Because "T-1" before close means "The day before Today" (Yesterday)
                if (stock.history[lastIdx].date === stock.date) {
                    lastIdx--;
                }

                if (lastIdx >= 0) {
                    const t1_data = stock.history[lastIdx];
                    const t2_data = lastIdx > 0 ? stock.history[lastIdx - 1] : null;

                    const price = t1_data.price;
                    // Calculate change vs T-2
                    const prePrice = t2_data ? t2_data.price : t1_data.price; // If no T-2, 0 change
                    const change = price - prePrice;
                    const changePercent = prePrice === 0 ? 0 : (change / prePrice) * 100;

                    return {
                        price,
                        change,
                        changePercent,
                        isUp: change >= 0
                    };
                }
            }

            // Fallback: If no history, use prevClose as "Yesterday's Price"
            // We cannot know yesterday's change without T-2, so set to 0
            return {
                price: stock.prevClose,
                change: 0,
                changePercent: 0,
                isUp: false
            };
        }
    };

    // Dialog Data
    const dialogStock = activeTagDialogStock ? data.find(s => s.code === activeTagDialogStock) : null;
    const dialogConfig = activeTagDialogStock ? configs.find(c => c.code === activeTagDialogStock) : null;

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
                <div className="header-top" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <h3 className="panel-title" style={{
                            fontSize: '14px',
                            fontWeight: 600,
                            color: 'var(--text-primary)',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px',
                            margin: 0
                        }}>
                            <span>📊</span>
                            {title}
                        </h3>

                        {/* Time Mode Toggle */}
                        <div className="time-toggle" style={{
                            display: 'flex',
                            background: 'var(--bg-subtle)',
                            padding: '3px',
                            borderRadius: '8px',
                            border: '1px solid var(--border)',
                            gap: '2px'
                        }}>
                            <button
                                onClick={() => setTimeMode('realtime')}
                                style={{
                                    padding: '6px 12px',
                                    fontSize: '12px',
                                    fontWeight: timeMode === 'realtime' ? 600 : 500,
                                    borderRadius: '6px',
                                    border: 'none',
                                    background: timeMode === 'realtime' ? '#2563eb' : 'transparent',
                                    color: timeMode === 'realtime' ? '#fff' : 'var(--text-secondary)',
                                    cursor: 'pointer',
                                    transition: 'all 0.2s',
                                    flex: 1
                                }}
                            >
                                实时
                            </button>
                            <button
                                onClick={() => setTimeMode('t-1')}
                                style={{
                                    padding: '6px 12px',
                                    fontSize: '12px',
                                    fontWeight: timeMode === 't-1' ? 600 : 500,
                                    borderRadius: '6px',
                                    border: 'none',
                                    background: timeMode === 't-1' ? '#2563eb' : 'transparent',
                                    color: timeMode === 't-1' ? '#fff' : 'var(--text-secondary)',
                                    cursor: 'pointer',
                                    transition: 'all 0.2s',
                                    flex: 1
                                }}
                            >
                                T-1
                            </button>
                        </div>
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

                <div className="panel-controls" style={{
                    display: 'flex',
                    flexDirection: 'column', // Changed to column to accommodate button row
                    gap: '8px'
                }}>
                    <div className="filter-tabs" style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                        {['All', '持有', '待观察', ...dynamicTags].map(tag => (
                            <div
                                key={tag}
                                className={`filter-tab ${tempTags.includes(tag) ? 'active' : ''}`}
                                onClick={() => handleTagClick(tag)}
                                style={{
                                    padding: '4px 10px',
                                    borderRadius: '12px',
                                    fontSize: '11px',
                                    cursor: 'pointer',
                                    transition: 'all 0.3s',
                                    background: tempTags.includes(tag) ? 'linear-gradient(90deg, #38bdf8 0%, #22d3ee 100%)' : 'var(--bg-card)',
                                    color: tempTags.includes(tag) ? '#0f172a' : 'var(--text-secondary)',
                                    border: tempTags.includes(tag) ? '1px solid transparent' : '1px solid var(--border)'
                                }}
                            >
                                {tag === 'All' ? '全部' : tag}
                            </div>
                        ))}
                    </div>

                    {/* OK Button Row - Only show if selection differs from props? Or always? Image has button inside red box area. */}
                    {/* We'll show it distinct row for clarity or floating? Image adds it inline or near tags. */}
                    <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                        <button
                            onClick={() => {
                                console.log('Applying filter tags:', tempTags);
                                onFilterChange(tempTags);
                            }}
                            style={{
                                padding: '4px 16px',
                                background: '#38bdf8',
                                color: '#0f172a',
                                border: 'none',
                                borderRadius: '4px',
                                fontSize: '12px',
                                fontWeight: 600,
                                cursor: 'pointer'
                            }}
                        >
                            确认
                        </button>
                    </div>
                </div>
            </div>

            {/* Stock List */}
            <div className="stock-list" style={{ flex: 1, overflowY: 'auto', overflowX: 'hidden', padding: '4px' }}>
                {filteredData.map(stock => {
                    const config = configs.find(c => c.code === stock.code);
                    const analysis = analyzeStock(stock);
                    const pinStatus = config?.pinStatus;

                    const { price, change, changePercent, isUp } = getDisplayData(stock);

                    return (
                        <div
                            key={stock.code}
                            className={`stock-item group ${selectedCode === stock.code ? 'active' : ''}`}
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

                                    {/* Industry & Concept Info */}
                                    {(config?.industry || (config?.hot_concepts && config.hot_concepts.length > 0)) && (
                                        <div className="stock-extra-info" style={{ fontSize: '13px', color: '#94a3b8', marginLeft: '12px', display: 'flex', alignItems: 'center' }}>
                                            {config?.industry && <span style={{ marginRight: '8px' }}>行业: {config.industry}</span>}
                                            {config?.hot_concepts && config.hot_concepts.length > 0 && (
                                                <span>
                                                    {config.industry ? '; ' : ''}概念: {config.hot_concepts.slice(0, 2).join(', ')}
                                                </span>
                                            )}
                                        </div>
                                    )}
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
                                        {price.toFixed(2)}
                                    </div>
                                    <div className="price-change-compact" style={{ fontSize: '11px', color: isUp ? 'var(--color-up)' : 'var(--color-down)' }}>
                                        {isUp ? '+' : ''}{changePercent.toFixed(2)}%
                                    </div>
                                </div>
                            </div>

                            {/* Tags */}
                            <div className="stock-tags-compact" style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                                {config?.tags.map(tag => (
                                    <span
                                        key={tag}
                                        className="tag-compact"
                                        onClick={(e) => { e.stopPropagation(); onFilterChange([tag]); }}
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

            {/* Tag Manager Dialog */}
            <TagManagerDialog
                isOpen={!!activeTagDialogStock}
                onClose={() => setActiveTagDialogStock(null)}
                stockName={dialogStock ? `${dialogStock.name} (${dialogStock.code})` : ''}
                currentTags={dialogConfig?.tags || []}
                allTags={allTags}
                onToggleTag={(tag) => {
                    if (activeTagDialogStock) {
                        const current = dialogConfig?.tags || [];
                        if (current.includes(tag)) {
                            onRemoveTag(activeTagDialogStock, tag);
                        } else {
                            onAddTag(activeTagDialogStock, tag);
                        }
                    }
                }}
                onAddCustomTag={(tag) => {
                    if (activeTagDialogStock) {
                        onAddTag(activeTagDialogStock, tag);
                    }
                }}
                onDeleteFromLibrary={(tag) => {
                    if (onRemoveTagGlobally) {
                        onRemoveTagGlobally(tag);
                    }
                }}
            />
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
                    style={{ width: `${probability}%`, background: color, height: '100%', transition: 'width 0.5s ease' }}
                ></div>
            </div>
        </div>
    );
}
