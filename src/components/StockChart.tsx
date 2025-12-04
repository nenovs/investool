import { StockHistory } from '@/lib/stock';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts';

interface Props {
    history: StockHistory[];
    name: string;
    range: number;
    setRange: (range: 5 | 10 | 30 | 60) => void;
}

export default function StockChart({ history, range }: Props) {
    const data = history.slice(-range);

    return (
        <div style={{ display: 'flex', flexDirection: 'column', height: '100%', padding: '10px' }}>
            {/* Price Chart */}
            <div style={{ flex: 2, minHeight: 0, marginBottom: '10px' }}>
                <p style={{ fontSize: '12px', color: '#94a3b8', marginBottom: '4px' }}>股价 (Price)</p>
                <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={data}>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(148, 163, 184, 0.1)" />
                        <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#94a3b8' }} stroke="rgba(148, 163, 184, 0.2)" />
                        <YAxis domain={['auto', 'auto']} tick={{ fontSize: 10, fill: '#94a3b8' }} stroke="rgba(148, 163, 184, 0.2)" />
                        <Tooltip
                            contentStyle={{ backgroundColor: 'rgba(15, 23, 42, 0.9)', borderColor: 'rgba(148, 163, 184, 0.2)', color: '#e2e8f0' }}
                            itemStyle={{ color: '#e2e8f0' }}
                            labelStyle={{ color: '#94a3b8' }}
                        />
                        <Line type="monotone" dataKey="price" stroke="#38bdf8" dot={false} strokeWidth={2} isAnimationActive={false} />
                    </LineChart>
                </ResponsiveContainer>
            </div>

            {/* Volume Chart */}
            <div style={{ flex: 1, minHeight: 0 }}>
                <p style={{ fontSize: '12px', color: '#94a3b8', marginBottom: '4px' }}>交易量 (Volume)</p>
                <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data}>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(148, 163, 184, 0.1)" />
                        <XAxis dataKey="date" tick={{ fontSize: 10 }} stroke="rgba(148, 163, 184, 0.2)" hide />
                        <YAxis tick={{ fontSize: 10, fill: '#94a3b8' }} stroke="rgba(148, 163, 184, 0.2)" />
                        <Tooltip
                            cursor={{ fill: 'rgba(255,255,255,0.05)' }}
                            contentStyle={{ backgroundColor: 'rgba(15, 23, 42, 0.9)', borderColor: 'rgba(148, 163, 184, 0.2)', color: '#e2e8f0' }}
                            labelStyle={{ color: '#94a3b8' }}
                        />
                        <Bar dataKey="volume" fill="#64748b" isAnimationActive={false} />
                    </BarChart>
                </ResponsiveContainer>
            </div>
        </div>
    );
}
