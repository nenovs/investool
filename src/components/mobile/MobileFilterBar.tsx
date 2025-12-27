'use client';

import React from 'react';

interface MobileFilterBarProps {
    tags: string[];
    selectedTags: string[];
    onConfirm: (tags: string[]) => void; // CHANGED from onToggleTag
    isExpanded: boolean;
    onToggleExpand: () => void;
}

export default function MobileFilterBar({ tags, selectedTags, onConfirm, isExpanded, onToggleExpand }: MobileFilterBarProps) {
    const [tempTags, setTempTags] = React.useState<string[]>(selectedTags);

    // Sync state when props change
    React.useEffect(() => {
        setTempTags(selectedTags);
    }, [selectedTags]);

    const handleToggle = (tag: string) => {
        if (tag === 'All') {
            setTempTags(['All']);
            return;
        }

        let newTags = [...tempTags];
        if (newTags.includes('All')) newTags = []; // Clear All

        if (newTags.includes(tag)) {
            newTags = newTags.filter(t => t !== tag);
        } else {
            newTags.push(tag);
        }

        if (newTags.length === 0) newTags = ['All'];
        setTempTags(newTags);
    };

    return (
        <div style={{ position: 'relative', background: 'var(--bg-card)', paddingBottom: '8px' }}>
            <div style={{
                display: 'flex',
                flexWrap: isExpanded ? 'wrap' : 'nowrap',
                gap: '8px',
                padding: '0 16px', // Matches parent padding
                overflowX: isExpanded ? 'visible' : 'auto',
                scrollbarWidth: 'none',
                msOverflowStyle: 'none',
                transition: 'height 0.3s ease',
                alignItems: 'center'
            }}>
                <style jsx>{`
          div::-webkit-scrollbar { display: none; }
        `}</style>

                {/* "All" Button */}
                <FilterChip
                    label="全部"
                    active={tempTags.length === 0 || (tempTags.length === 1 && tempTags[0] === 'All')}
                    onClick={() => handleToggle('All')}
                />

                {tags.map(tag => (
                    <FilterChip
                        key={tag}
                        label={tag}
                        active={tempTags.includes(tag)}
                        onClick={() => handleToggle(tag)}
                    />
                ))}

            </div>

            {/* Controls Row: Expand & OK */}
            <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '8px 16px 0 16px',
                borderTop: isExpanded ? '1px dashed var(--border)' : 'none',
                marginTop: isExpanded ? '8px' : '4px'
            }}>
                <div
                    onClick={onToggleExpand}
                    style={{
                        fontSize: '12px',
                        color: 'var(--text-secondary)',
                        cursor: 'pointer',
                        display: 'flex', alignItems: 'center', gap: '4px'
                    }}
                >
                    {isExpanded ? '▲ 收起' : '▼ 展开'}
                </div>

                <button
                    onClick={() => onConfirm(tempTags)}
                    style={{
                        padding: '4px 16px',
                        background: '#38bdf8', // Explicit Bright Blue
                        color: '#ffffff',
                        border: 'none',
                        borderRadius: '12px',
                        fontSize: '12px',
                        fontWeight: 600,
                        cursor: 'pointer'
                    }}
                >
                    OK
                </button>
            </div>
        </div>
    );
}

function FilterChip({ label, active, onClick }: { label: string, active: boolean, onClick: () => void }) {
    return (
        <button
            onClick={onClick}
            style={{
                padding: '6px 12px',
                borderRadius: '16px', // Pill shape
                border: active ? '1px solid var(--primary)' : '1px solid var(--border)',
                background: active ? 'rgba(59, 130, 246, 0.15)' : 'var(--bg-app)', // Slightly darker
                color: active ? 'var(--primary)' : 'var(--text-secondary)',
                fontSize: '12px',
                fontWeight: active ? 600 : 400,
                whiteSpace: 'nowrap',
                flexShrink: 0,
                transition: 'all 0.1s'
            }}
        >
            {label}
        </button>
    );
}
