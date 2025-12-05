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
}

export default function PortfolioPanel({ data, configs, onSelect, selectedCode, filterTag, setFilterTag, onAddTag, onRemoveTag, onTogglePin }: Props) {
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
        const tag = prompt(`请输入新标签 (现有标签: ${allTags.join(', ')})`);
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
        <div className="portfolio-panel">
            {/* Panel Header */}
            <div className="panel-header">
                <h3 className="panel-title">
                    <span>📊</span>
                    我的投资组合
                </h3>
                <div className="flex items-center gap-2">
                    <button
                        onClick={toggleSort}
                        className="text-xs px-2 py-1 rounded bg-[var(--bg-tertiary)] hover:bg-[var(--bg-secondary)] transition-colors"
                        style={{ color: sortOrder !== 'default' ? 'var(--color-accent)' : 'var(--text-secondary)' }}
                    >
                        {sortOrder === 'default' ? '排序' : sortOrder === 'desc' ? '跌幅 ↓' : '涨幅 ↑'}
                    </button>
                </div>
            </div>

            {/* Filter Tabs */}
            <div className="filter-tabs" style={{ flexWrap: 'wrap' }}>
                {['All', '持有', '待观察', ...dynamicTags].map(tag => (
                    <div
                        key={tag}
                        className={`filter-tab ${filterTag === tag ? 'active' : ''}`}
                        onClick={() => setFilterTag(tag)}
                    >
                        {tag === 'All' ? '全部' : tag}
                    </div>
                ))}
            </div>

            {/* Stock List */}
            <div className="stock-list">
                {filteredData.map(stock => {
                    const config = configs.find(c => c.code === stock.code);
                    const analysis = analyzeStock(stock);
                    const isUp = stock.change >= 0;
                    const pinStatus = config?.pinStatus;

                    return (
                        <div
                            key={stock.code}
                            className={`stock-item ${selectedCode === stock.code ? 'active' : ''}`}
                            onClick={() => onSelect(stock)}
                            style={{
                                background: pinStatus === 'top' ? 'rgba(255, 255, 255, 0.05)' :
                                    pinStatus === 'bottom' ? 'rgba(0, 0, 0, 0.2)' : undefined,
                                borderLeft: pinStatus === 'top' ? '2px solid var(--color-accent)' : undefined
                            }}
                        >
                            {/* Pin Controls (Hover to show?) - Let's make them visible but subtle */}
                            <div className="absolute right-2 top-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity" style={{ zIndex: 10 }}>
                                <button
                                    onClick={(e) => { e.stopPropagation(); onTogglePin(stock.code, 'top'); }}
                                    className={`p-1 rounded hover:bg-[var(--bg-tertiary)] ${pinStatus === 'top' ? 'text-[var(--color-accent)]' : 'text-[var(--text-muted)]'}`}
                                    title="置顶"
                                >
                                    ↑
                                </button>
                                <button
                                    onClick={(e) => { e.stopPropagation(); onTogglePin(stock.code, 'bottom'); }}
                                    className={`p-1 rounded hover:bg-[var(--bg-tertiary)] ${pinStatus === 'bottom' ? 'text-[var(--color-accent)]' : 'text-[var(--text-muted)]'}`}
                                    title="置底"
                                >
                                    ↓
                                </button>
                            </div>

                            {/* Header: Name/Code & Price */}
                            <div className="stock-header group relative"> {/* Added group for hover effect */}
                                <div className="stock-main-info">
                                    <div className="stock-name">{stock.name}</div>
                                    <div className="stock-code">{stock.code}</div>
                                </div>
                                <div className="stock-price-compact">
                                    <div className={`price-current-compact ${isUp ? 'price-up' : 'price-down'}`}>
                                        {stock.price.toFixed(2)}
                                    </div>
                                    <div className={`price-change-compact ${isUp ? 'price-up' : 'price-down'}`}>
                                        {isUp ? '+' : ''}{stock.changePercent.toFixed(2)}%
                                    </div>
                                </div>
                            </div>

                            {/* Tags */}
                            <div className="stock-tags-compact">
                                {config?.tags.map(tag => (
                                    <span
                                        key={tag}
                                        className={`tag-compact ${tag === '待观察' ? 'tag-warning' : ''}`}
                                        onClick={(e) => { e.stopPropagation(); setFilterTag(tag); }}
                                        style={{ cursor: 'pointer' }}
                                    >
                                        {tag}
                                        <span
                                            onClick={(e) => handleRemoveTag(e, stock.code, tag)}
                                            style={{ marginLeft: '4px', opacity: 0.6 }}
                                        >
                                            ×
                                        </span>
                                    </span>
                                ))}
                                <span
                                    className="tag-compact"
                                    onClick={(e) => handleAddTag(e, stock.code)}
                                    style={{ cursor: 'pointer', opacity: 0.7 }}
                                >
                                    +
                                </span>
                            </div>

                            {/* Analysis Bars */}
                            <div className="stock-analysis-compact">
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
    let color = '#fbbf24'; // Neutral (Amber)
    let text = '看平';

    if (sentiment === 'Bullish') {
        color = 'var(--color-up)'; // Use variable
        text = '看涨';
    } else if (sentiment === 'Bearish') {
        color = 'var(--color-down)'; // Use variable
        text = '看跌';
    }

    return (
        <div className="analysis-item-compact">
            <div className="analysis-label-compact">{label}</div>
            <div className="analysis-value-compact" style={{ color }}>{text} {probability}%</div>
            <div className="probability-bar-compact">
                <div
                    className="probability-fill-compact"
                    style={{ width: `${probability}%`, background: color }}
                ></div>
            </div>
        </div>
    );
}
