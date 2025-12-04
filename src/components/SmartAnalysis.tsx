import { StockData, formatNumber } from '@/lib/stock';
import { analyzeStock, AnalysisResult } from '@/lib/analysis';
import { useMemo } from 'react';

interface Props {
    stock: StockData;
}

export default function SmartAnalysis({ stock }: Props) {
    const analysis = useMemo(() => analyzeStock(stock), [stock]);

    // Mock Institutional Data
    const targetPrices = useMemo(() => {
        const current = stock.price;
        return [
            { broker: 'CICC', price: current * (1 + Math.random() * 0.2), date: '2025-11-27' },
            { broker: 'Guangfa', price: current * (1 + Math.random() * 0.15), date: '2025-11-27' },
            { broker: 'Huatai', price: current * (1 + Math.random() * 0.25), date: '2025-11-02' },
        ].sort((a, b) => b.price - a.price);
    }, [stock]);

    const renderTerm = (title: string, data: AnalysisResult['shortTerm']) => {
        const color = data.sentiment === 'Bullish' ? 'text-red-500' : data.sentiment === 'Bearish' ? 'text-green-500' : 'text-gray-500';
        const bg = data.sentiment === 'Bullish' ? 'bg-red-50' : data.sentiment === 'Bearish' ? 'bg-green-50' : 'bg-gray-50';

        return (
            <div className="mb-4">
                <div className="flex items-baseline gap-2 mb-1">
                    <span className="font-bold w-12">{title}:</span>
                    <span className={`font-bold ${color}`}>
                        {data.sentiment === 'Bullish' ? '看涨' : data.sentiment === 'Bearish' ? '看跌' : '看平'}
                    </span>
                    <span className="text-sm text-gray-600">买入增值概率 {data.probability}%</span>
                </div>
                <div className={`text-xs p-2 rounded ${bg} text-gray-700 leading-relaxed`}>
                    <span className="font-bold">原因: </span>
                    {data.reason}
                </div>
            </div>
        );
    };

    return (
        <div className="h-full flex flex-col gap-6 overflow-y-auto pr-2">
            {/* Header / Score */}
            <div>
                <h3 className="text-lg font-bold text-red-800 border-b-2 border-red-800 inline-block mb-4">
                    投资价值智能评估
                </h3>

                {/* Patterns Alert */}
                {analysis.patterns.length > 0 && (
                    <div className="mb-4 space-y-2">
                        {analysis.patterns.map((p, i) => (
                            <div key={i} className={`text-xs p-2 border-l-4 ${p.type === 'Bullish' ? 'border-red-500 bg-red-50' : p.type === 'Bearish' ? 'border-green-500 bg-green-50' : 'border-yellow-500 bg-yellow-50'}`}>
                                <span className="font-bold block mb-1">
                                    {p.type === 'Bullish' ? '多头信号' : p.type === 'Bearish' ? '空头信号' : '观察信号'}: {p.name}
                                </span>
                                {p.description}
                            </div>
                        ))}
                    </div>
                )}

                {renderTerm('短期', analysis.shortTerm)}
                {renderTerm('中期', analysis.mediumTerm)}
                {renderTerm('长期', analysis.longTerm)}
            </div>

            {/* Institutional Valuation */}
            <div className="border-t border-gray-200 pt-4">
                <h3 className="text-lg font-bold text-red-800 mb-4">
                    机构估价
                </h3>

                <div className="mb-4">
                    <div className="flex justify-between items-center mb-2">
                        <span className="font-bold text-sm">收益预测 10分</span>
                        <span className="text-xs text-gray-500">共有{targetPrices.length}家机构发布了预测</span>
                    </div>
                    <p className="text-xs text-gray-500 leading-relaxed">
                        机构对该股的综合目标价为{formatNumber(targetPrices.reduce((a, b) => a + b.price, 0) / targetPrices.length)}元，
                        {targetPrices[0].price > stock.price ? '高于' : '低于'}当前价
                        {formatNumber(Math.abs((targetPrices[0].price - stock.price) / stock.price) * 100)}%。
                    </p>
                </div>

                <div className="space-y-3">
                    <h4 className="font-bold text-sm mb-2">目标价预测</h4>
                    {targetPrices.map((tp, i) => (
                        <div key={i} className="flex items-center text-xs gap-2">
                            <div className="w-16 text-gray-600">{tp.broker}</div>
                            <div className="flex-1">
                                <div className="h-2 bg-gray-100 rounded-full overflow-hidden relative">
                                    <div
                                        className="h-full bg-blue-500 rounded-full"
                                        style={{ width: `${Math.min(100, (tp.price / (stock.price * 1.5)) * 100)}%` }}
                                    ></div>
                                </div>
                            </div>
                            <div className="w-12 text-right font-mono">{formatNumber(tp.price)}</div>
                            <div className="w-20 text-right text-gray-400">{tp.date}</div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}
