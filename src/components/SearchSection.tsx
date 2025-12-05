import React, { useState } from 'react';

interface Props {
    onSearch: (code: string) => void;
    loading: boolean;
    placeholder?: string;
}

export default function SearchSection({ onSearch, loading, placeholder }: Props) {
    const [input, setInput] = useState('');

    const handleSearch = () => {
        if (input.trim()) {
            onSearch(input.trim());
            setInput('');
        }
    };

    return (
        <div className="search-section" style={{
            background: 'var(--bg-card)',
            backdropFilter: 'var(--glass)',
            padding: '12px 16px',
            borderRadius: '12px',
            boxShadow: 'var(--shadow)',
            border: '1px solid var(--border)',
            flexShrink: 0,
            margin: '8px 0'
        }}>
            <div className="search-box" style={{ position: 'relative', maxWidth: '100%' }}>
                <input
                    type="text"
                    className="search-input"
                    placeholder={placeholder || "代码 (e.g. sh600519)"}
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                    disabled={loading}
                    style={{
                        width: '100%',
                        padding: '10px 36px 10px 12px',
                        border: '1px solid var(--border)',
                        borderRadius: '8px',
                        fontSize: '13px',
                        transition: 'all 0.3s',
                        background: 'var(--bg-card)',
                        color: 'var(--text-primary)',
                        outline: 'none'
                    }}
                />
                <button
                    className="search-btn"
                    onClick={handleSearch}
                    disabled={loading}
                    style={{
                        position: 'absolute',
                        right: '4px',
                        top: '50%',
                        transform: 'translateY(-50%)',
                        background: 'linear-gradient(90deg, #38bdf8 0%, #22d3ee 100%)',
                        border: 'none',
                        width: '28px',
                        height: '28px',
                        borderRadius: '6px',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: '#0f172a',
                        fontSize: '12px'
                    }}
                >
                    {loading ? '...' : '🔍'}
                </button>
            </div>
        </div>
    );
}
