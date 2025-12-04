import React from 'react';
import { StockData } from '@/lib/stock';
import { analyzeStock } from '@/lib/analysis';

interface PortfolioPanelProps {
    data: StockData[];
    configs: { code: string; tags: string[] }[];
    onSelect: (stock: StockData) => void;
    selectedCode?: string;
    filterTag: string;
    setFilterTag: (tag: string) => void;
    onAddTag: (code: string, tag: string) => void;
    onRemoveTag: (code: string, tag: string) => void;
}

export default function PortfolioPanel({ data, configs, onSelect, selectedCode, filterTag, setFilterTag, onAddTag, onRemoveTag }: PortfolioPanelProps) {

    const filteredData = data.filter(s => {
        if (filterTag === 'All') return true;
        const config = configs.find(c => c.code === s.code);
        return config?.tags.includes(filterTag);
    });

    const handleAddTag = (e: React.MouseEvent, code: string) => {
        e.stopPropagation();
        const tag = prompt('请输入新标签:');
        if (tag) {
            onAddTag(code, tag);
        }
    };

    const handleRemoveTag = (e: React.MouseEvent, code: string, tag: string) => {
        e.stopPropagation();
        if (confirm(`确定删除标签 "${tag}" 吗?`)) {
            onRemoveTag(code, tag);
        }
    };

    return (
        <div className="portfolio-panel">
            {/* Panel Header */}
            <div className="panel-header">
                <h3 className="panel-title">
                    <span>📊</span>
                    我的投资组合
                </h3>
                <div className="filter-tabs">
                    {['All', '持有', '待观察'].map(tag => (
                        <div
                            key={tag}
                            className={`filter-tab ${filterTag === tag ? 'active' : ''}`}
                            onClick={() => setFilterTag(tag)}
                        >
                            {tag === 'All' ? '全部' : tag}
                        </div>
                    ))}
                </div>
            </div>

            {/* Stock List */}
            <div className="stock-list">
                {filteredData.map(stock => {
                    const config = configs.find(c => c.code === stock.code);
                    const analysis = analyzeStock(stock);
                    const isUp = stock.change >= 0;

                    return (
                        <div
                            key={stock.code}
                            className={`stock-item ${selectedCode === stock.code ? 'active' : ''}`}
                            onClick={() => onSelect(stock)}
                        >
                            {/* Header: Name/Code & Price */}
                            <div className="stock-header">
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
                                        {/* Simple remove button for functionality, though not in original HTML design, keeping it subtle */}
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
        color = '#4ade80'; // Green
        text = '看涨';
    } else if (sentiment === 'Bearish') {
        color = '#f87171'; // Red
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
