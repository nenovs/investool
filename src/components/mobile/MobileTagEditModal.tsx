'use client';

import React, { useState } from 'react';

interface MobileTagEditModalProps {
    stockName: string;
    currentTags: string[];
    allAvailableTags: string[]; // Global tags to choose from
    onSave: (tags: string[]) => void;
    onClose: () => void;
}

export default function MobileTagEditModal({ stockName, currentTags, allAvailableTags, onSave, onClose }: MobileTagEditModalProps) {
    const [tags, setTags] = useState<string[]>(currentTags);
    const [newTagInput, setNewTagInput] = useState('');

    const toggleTag = (tag: string) => {
        if (tags.includes(tag)) {
            setTags(tags.filter(t => t !== tag));
        } else {
            setTags([...tags, tag]);
        }
    };

    const handleAddNew = () => {
        if (newTagInput.trim() && !tags.includes(newTagInput.trim())) {
            setTags([...tags, newTagInput.trim()]);
        }
        setNewTagInput('');
    };

    return (
        <div style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(0,0,0,0.6)',
            zIndex: 300,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px'
        }} onClick={onClose}>
            <div style={{
                background: 'var(--bg-card)',
                width: '100%',
                maxWidth: '320px',
                borderRadius: '16px',
                padding: '20px',
                boxShadow: 'var(--shadow)',
                display: 'flex',
                flexDirection: 'column',
                gap: '16px'
            }} onClick={e => e.stopPropagation()}>

                <div style={{ fontSize: '18px', fontWeight: 600 }}>管理标签: {stockName}</div>

                {/* Existing Tags selection */}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', maxHeight: '150px', overflowY: 'auto' }}>
                    {allAvailableTags.filter(t => t !== 'All').map(tag => (
                        <button
                            key={tag}
                            onClick={() => toggleTag(tag)}
                            style={{
                                padding: '4px 10px',
                                borderRadius: '8px',
                                border: tags.includes(tag) ? '1px solid var(--primary)' : '1px solid var(--border)',
                                background: tags.includes(tag) ? 'var(--primary)' : 'transparent',
                                color: tags.includes(tag) ? '#fff' : 'var(--text-secondary)',
                                fontSize: '12px'
                            }}
                        >
                            {tag}
                        </button>
                    ))}
                </div>

                {/* Add New Section */}
                <div style={{ display: 'flex', gap: '8px' }}>
                    <input
                        value={newTagInput}
                        onChange={e => setNewTagInput(e.target.value)}
                        placeholder="新建标签..."
                        style={{
                            flex: 1,
                            background: 'var(--bg-app)',
                            border: '1px solid var(--border)',
                            borderRadius: '8px',
                            padding: '8px',
                            color: 'var(--text-primary)',
                            fontSize: '14px'
                        }}
                    />
                    <button
                        onClick={handleAddNew}
                        disabled={!newTagInput.trim()}
                        style={{
                            background: 'var(--bg-hover)',
                            border: 'none',
                            borderRadius: '8px',
                            padding: '0 12px',
                            color: 'var(--text-primary)'
                        }}
                    >
                        +
                    </button>
                </div>

                {/* Actions */}
                <div style={{ display: 'flex', gap: '12px', marginTop: '8px' }}>
                    <button
                        onClick={onClose}
                        style={{ flex: 1, padding: '10px', borderRadius: '8px', border: '1px solid var(--border)', background: 'transparent', color: 'var(--text-secondary)' }}
                    >
                        取消
                    </button>
                    <button
                        onClick={() => { onSave(tags); onClose(); }}
                        style={{ flex: 1, padding: '10px', borderRadius: '8px', border: 'none', background: 'var(--primary)', color: '#fff', fontWeight: 600 }}
                    >
                        保存
                    </button>
                </div>

            </div>
        </div>
    );
}
