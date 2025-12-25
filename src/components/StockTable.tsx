import { StockData, formatNumber, formatVolume } from '@/lib/stock';
import { UserStockConfig } from '@/hooks/usePortfolio';
import { useState } from 'react';

interface Props {
    data: StockData[];
    configs: UserStockConfig[];
    onUpdateConfig: (code: string, config: Partial<UserStockConfig>) => void;
    onRemove: (code: string) => void;
    onSelect: (stock: StockData) => void;
    selectedCode?: string;
}

type SortField = 'changePercent' | 'price' | 'volume';
type SortOrder = 'asc' | 'desc';

export default function StockTable({ data, configs, onUpdateConfig, onRemove, onSelect, selectedCode }: Props) {
    const [sortField, setSortField] = useState<SortField>('changePercent');
    const [sortOrder, setSortOrder] = useState<SortOrder>('desc');

    const handleSort = (field: SortField) => {
        if (sortField === field) {
            setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
        } else {
            setSortField(field);
            setSortOrder('desc');
        }
    };

    const sortedData = [...data].sort((a, b) => {
        const valA = a[sortField] || 0;
        const valB = b[sortField] || 0;
        return sortOrder === 'asc' ? valA - valB : valB - valA;
    });

    return (
        <div className="overflow-x-auto h-full">
            <table className="w-full text-left border-collapse text-sm">
                <thead className="sticky top-0 bg-[var(--bg-secondary)] z-10">
                    <tr className="text-[var(--text-secondary)] border-b border-[var(--border-color)]">
                        <th className="p-2">代码</th>
                        <th className="p-2">名称</th>
                        <th className="p-2">行业/概念</th>
                        <th className="p-2 cursor-pointer hover:text-[var(--text-primary)]" onClick={() => handleSort('price')}>现价</th>
                        <th className="p-2 cursor-pointer hover:text-[var(--text-primary)]" onClick={() => handleSort('changePercent')}>涨跌幅</th>
                        <th className="p-2">标签</th>
                        <th className="p-2">操作</th>
                    </tr>
                </thead>
                <tbody>
                    {sortedData.map(stock => {
                        const config = configs.find(c => c.code === stock.code);
                        const isUp = stock.change >= 0;
                        const colorClass = isUp ? 'text-up' : 'text-down';
                        const isSelected = selectedCode === stock.code;

                        return (
                            <tr
                                key={stock.code}
                                className={`border-b border-[var(--border-color)] hover:bg-[var(--bg-tertiary)] cursor-pointer ${isSelected ? 'bg-[var(--bg-tertiary)] border-l-2 border-l-[var(--color-accent)]' : ''}`}
                                onClick={() => onSelect(stock)}
                            >
                                <td className="p-2 font-mono text-xs">{stock.code}</td>
                                <td className="p-2 font-medium">{stock.name}</td>
                                <td className="p-2 text-xs text-[var(--text-secondary)]">
                                    <div className="flex flex-col gap-0.5">
                                        {stock.industry && <span className="text-[var(--text-primary)]">{stock.industry}</span>}
                                        {stock.hot_concepts?.map(c => (
                                            <span key={c} className="text-[10px] text-[var(--color-accent)]">{c}</span>
                                        ))}
                                    </div>
                                </td>
                                <td className={`p-2 font-bold ${colorClass}`}>{formatNumber(stock.price)}</td>
                                <td className={`p-2 font-bold ${colorClass}`}>
                                    {stock.change > 0 ? '+' : ''}{formatNumber(stock.changePercent)}%
                                </td>
                                <td className="p-2">
                                    <div className="flex flex-wrap gap-1">
                                        {config?.tags.map(tag => (
                                            <span key={tag} className="px-1 py-0.5 text-[10px] rounded bg-[var(--bg-primary)] border border-[var(--border-color)]">
                                                {tag}
                                            </span>
                                        ))}
                                        {stock.tags?.map(tag => ( // Show tags from DB as well
                                            <span key={tag} className="px-1 py-0.5 text-[10px] rounded bg-[var(--bg-primary)] border border-[var(--border-color)] opacity-75">
                                                {tag}
                                            </span>
                                        ))}
                                        <button
                                            className="px-1 py-0.5 text-[10px] rounded border border-dashed border-[var(--text-muted)] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                const newTag = prompt('添加标签 (Add Tag):');
                                                if (newTag && config) {
                                                    onUpdateConfig(stock.code, { tags: [...config.tags, newTag] });
                                                }
                                            }}
                                        >
                                            +
                                        </button>
                                    </div>
                                </td>
                                <td className="p-2">
                                    <button
                                        className="text-xs text-[var(--text-muted)] hover:text-red-500"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            if (confirm('确定删除吗?')) onRemove(stock.code);
                                        }}
                                    >
                                        删除
                                    </button>
                                </td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </div>
    );
}
