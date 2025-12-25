
import React from 'react';

interface Props {
    concepts: string[];
    industries: string[];
    selectedTag: string;
    onSelectTag: (tag: string) => void;
}

export default function SectorSlicer({ concepts, industries, selectedTag, onSelectTag }: Props) {

    // Determine which dropdown is active based on selectedTag
    const activeConcept = concepts.includes(selectedTag) ? selectedTag : 'All';
    const activeIndustry = industries.includes(selectedTag) ? selectedTag : 'All';

    const handleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        onSelectTag(e.target.value);
    };

    const selectStyle = {
        background: 'var(--bg-card)',
        color: 'var(--text-primary)',
        border: '1px solid var(--border)',
        borderRadius: '8px',
        padding: '6px 10px',
        fontSize: '13px',
        outline: 'none',
        minWidth: '120px',
        cursor: 'pointer'
    };

    return (
        <div className="sector-slicer mb-4 p-4 bg-[var(--bg-secondary)] rounded-lg border border-[var(--border-color)]">
            <div className="flex gap-4 items-center flex-wrap">

                {/* Concept Dropdown */}
                <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-[var(--text-secondary)] whitespace-nowrap">概念板块:</span>
                    <select
                        value={activeConcept}
                        onChange={handleChange}
                        className="sector-select"
                        style={selectStyle}
                    >
                        <option value="All">全部概念</option>
                        {concepts.map(c => (
                            <option key={c} value={c}>{c}</option>
                        ))}
                    </select>
                </div>

                {/* Industry Dropdown */}
                <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-[var(--text-secondary)] whitespace-nowrap">行业板块:</span>
                    <select
                        value={activeIndustry}
                        onChange={handleChange}
                        className="sector-select"
                        style={selectStyle}
                    >
                        <option value="All">全部行业</option>
                        {industries.map(i => (
                            <option key={i} value={i}>{i}</option>
                        ))}
                    </select>
                </div>

                {/* Reset Button (Optional but helpful) */}
                {selectedTag !== 'All' && (
                    <button
                        onClick={() => onSelectTag('All')}
                        style={{
                            fontSize: '12px',
                            color: 'var(--text-secondary)',
                            textDecoration: 'underline',
                            cursor: 'pointer',
                            background: 'none',
                            border: 'none'
                        }}
                    >
                        重置筛选
                    </button>
                )}
            </div>
        </div>
    );
}
