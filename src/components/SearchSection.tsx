import React, { useState } from 'react';

interface SearchSectionProps {
    onSearch: (code: string) => void;
    loading?: boolean;
}

export default function SearchSection({ onSearch, loading }: SearchSectionProps) {
    const [input, setInput] = useState('');

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (input.trim()) {
            onSearch(input.trim());
            setInput('');
        }
    };

    return (
        <div className="search-section">
            <form onSubmit={handleSubmit} className="search-box">
                <input
                    type="text"
                    className="search-input"
                    placeholder="代码 (e.g. sh600519)"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    disabled={loading}
                />
                <button type="submit" className="search-btn" disabled={loading}>
                    {loading ? '...' : '🔍'}
                </button>
            </form>
        </div>
    );
}
