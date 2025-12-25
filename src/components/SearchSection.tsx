import React, { useState, useEffect, useRef } from 'react';
import { searchStocks } from '@/lib/stock';

interface Props {
    onSearch: (code: string) => void;
    loading: boolean;
    placeholder?: string;
}

export default function SearchSection({ onSearch, loading, placeholder }: Props) {
    const [input, setInput] = useState('');
    const [suggestions, setSuggestions] = useState<Array<{ code: string, name: string }>>([]);
    const [showSuggestions, setShowSuggestions] = useState(false);
    const searchTimeout = useRef<NodeJS.Timeout | null>(null);
    const wrapperRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        // Click outside to close
        function handleClickOutside(event: MouseEvent) {
            if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
                setShowSuggestions(false);
            }
        }
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const handleSearch = (codeToSearch?: string) => {
        const target = codeToSearch || input.trim();
        if (target) {
            onSearch(target);
            setInput('');
            setSuggestions([]);
            setShowSuggestions(false);
        }
    };

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const val = e.target.value;
        setInput(val);

        if (searchTimeout.current) clearTimeout(searchTimeout.current);

        if (val.trim()) {
            searchTimeout.current = setTimeout(async () => {
                const results = await searchStocks(val.trim());
                setSuggestions(results.slice(0, 8)); // Limit to 8
                setShowSuggestions(true);
            }, 300);
        } else {
            setSuggestions([]);
            setShowSuggestions(false);
        }
    };

    return (
        <div ref={wrapperRef} className="search-section" style={{
            background: 'var(--bg-card)',
            backdropFilter: 'var(--glass)',
            padding: '12px 16px',
            borderRadius: '12px',
            boxShadow: 'var(--shadow)',
            border: '1px solid var(--border)',
            flexShrink: 0,
            margin: '8px 0',
            position: 'relative'
        }}>
            <div className="search-box" style={{ position: 'relative', maxWidth: '100%' }}>
                <input
                    type="text"
                    className="search-input"
                    placeholder={placeholder || "输入代码或名称 (如 茅台 / 600519)"}
                    value={input}
                    onChange={handleInputChange}
                    onFocus={() => { if (suggestions.length > 0) setShowSuggestions(true); }}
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
                    onClick={() => handleSearch()}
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

                {/* Suggestions Dropdown */}
                {showSuggestions && suggestions.length > 0 && (
                    <div className="suggestions-list" style={{
                        position: 'absolute',
                        top: '100%',
                        left: 0,
                        right: 0,
                        marginTop: '4px',
                        background: '#1e293b', // Dark background hardcoded for safety or var(--bg-card)
                        border: '1px solid var(--border)',
                        borderRadius: '8px',
                        boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.5)',
                        zIndex: 50,
                        maxHeight: '300px',
                        overflowY: 'auto'
                    }}>
                        {suggestions.map((s) => (
                            <div
                                key={s.code}
                                onClick={() => handleSearch(s.code)}
                                style={{
                                    padding: '8px 12px',
                                    cursor: 'pointer',
                                    borderBottom: '1px solid rgba(255,255,255,0.05)',
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'center',
                                    fontSize: '13px',
                                    color: 'var(--text-primary)'
                                }}
                                onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.1)'}
                                onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                            >
                                <span style={{ fontWeight: 500 }}>{s.name}</span>
                                <span style={{ color: 'var(--text-secondary)', fontSize: '12px', fontFamily: 'monospace' }}>{s.code}</span>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
