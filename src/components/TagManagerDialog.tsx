
import React, { useState, useEffect } from 'react';

interface Props {
    isOpen: boolean;
    onClose: () => void;
    stockName: string;
    currentTags: string[];
    allTags: string[]; // "Library" of all available tags
    onToggleTag: (tag: string) => void;
    onAddCustomTag: (tag: string) => void;
    onDeleteFromLibrary: (tag: string) => void;
}

export default function TagManagerDialog({
    isOpen, onClose, stockName, currentTags, allTags, onToggleTag, onAddCustomTag, onDeleteFromLibrary
}: Props) {
    const [inputValue, setInputValue] = useState('');

    useEffect(() => {
        if (isOpen) setInputValue('');
    }, [isOpen]);

    if (!isOpen) return null;

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (inputValue.trim()) {
            onAddCustomTag(inputValue.trim());
            setInputValue('');
        }
    };

    const handleBackdropClick = (e: React.MouseEvent) => {
        if (e.target === e.currentTarget) {
            onClose();
        }
    };

    return (
        <div style={{
            position: 'fixed',
            top: 0, left: 0, right: 0, bottom: 0,
            background: 'rgba(0,0,0,0.6)',
            backdropFilter: 'blur(4px)',
            zIndex: 1000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            animation: 'fadeIn 0.2s ease'
        }} onClick={handleBackdropClick}>
            <div style={{
                background: '#1e293b', // Fallback
                backgroundColor: 'var(--bg-card, #1e293b)',
                border: '1px solid var(--border, #334155)',
                borderRadius: '12px',
                padding: '24px',
                width: '900px',
                maxWidth: '90vw',
                boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
                color: 'var(--text-primary, #f8fafc)',
                animation: 'scaleIn 0.2s ease'
            }} onClick={e => e.stopPropagation()}>

                <style>
                    {`
                        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
                        @keyframes scaleIn { from { transform: scale(0.95); opacity: 0; } to { transform: scale(1); opacity: 1; } }
                    `}
                </style>

                <div style={{ marginBottom: '20px' }}>
                    <h3 style={{ fontSize: '18px', fontWeight: 600, marginBottom: '4px' }}>标签管理</h3>
                    <p style={{ fontSize: '13px', color: 'var(--text-secondary, #94a3b8)' }}>{stockName}</p>
                </div>

                {/* Section 1: Quick Select */}
                <div style={{ marginBottom: '24px' }}>
                    <div style={{
                        fontSize: '14px',
                        marginBottom: '12px',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center'
                    }}>
                        <span>请直接点击选用标签:</span>
                        <span style={{ fontSize: '11px', color: '#94a3b8' }}>可多选</span>
                    </div>

                    <div style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        gap: '10px',
                        maxHeight: '200px',
                        overflowY: 'auto',
                        padding: '4px'
                    }}>
                        {allTags.filter(t => t !== '待观察').map(tag => {
                            const isSelected = currentTags.includes(tag);
                            return (
                                <div
                                    key={tag}
                                    className="group"
                                    onClick={() => onToggleTag(tag)}
                                    style={{
                                        position: 'relative',
                                        padding: '6px 12px',
                                        border: isSelected ? '1px solid #ef4444' : '1px solid #475569',
                                        borderRadius: '4px',
                                        background: 'transparent',
                                        color: isSelected ? '#ef4444' : '#94a3b8',
                                        fontSize: '13px',
                                        cursor: 'pointer',
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '6px',
                                        transition: 'all 0.2s'
                                    }}
                                >
                                    {tag}
                                    {/* Delete from library button (appears on hover or always, let's enable it always for clarity or maybe just small 'x') */}
                                    <span
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            if (confirm(`确定要从标签库中删除 "${tag}" 吗？这将移除所有股票的该标签。`)) {
                                                onDeleteFromLibrary(tag);
                                            }
                                        }}
                                        title="从标签库删除"
                                        style={{
                                            fontSize: '14px',
                                            marginLeft: '4px',
                                            opacity: 0.5,
                                            cursor: 'pointer'
                                        }}
                                        onMouseEnter={e => e.currentTarget.style.opacity = '1'}
                                        onMouseLeave={e => e.currentTarget.style.opacity = '0.5'}
                                    >
                                        ×
                                    </span>
                                </div>
                            );
                        })}
                        {allTags.filter(t => t !== '待观察').length === 0 && (
                            <div style={{ fontSize: '12px', color: '#64748b', fontStyle: 'italic' }}>
                                暂无常用标签
                            </div>
                        )}
                    </div>
                </div>

                {/* Section 2: Add New */}
                <div>
                    <div style={{ fontSize: '14px', marginBottom: '8px' }}>新增标签:</div>
                    <form onSubmit={handleSubmit} style={{ display: 'flex', gap: '8px' }}>
                        <input
                            type="text"
                            value={inputValue}
                            onChange={e => setInputValue(e.target.value)}
                            placeholder="输入标签名称..."
                            style={{
                                flex: 1,
                                background: '#0f172a',
                                border: '1px solid #ef4444', // Red border as per design
                                borderRadius: '4px',
                                padding: '8px 12px',
                                color: '#fff',
                                fontSize: '14px',
                                outline: 'none'
                            }}
                            autoFocus
                        />
                        <button
                            type="submit"
                            style={{
                                background: '#ef4444',
                                color: 'white',
                                border: 'none',
                                borderRadius: '4px',
                                padding: '0 16px',
                                cursor: 'pointer',
                                fontWeight: 500
                            }}
                        >
                            确定
                        </button>
                    </form>
                </div>

                <div style={{ marginTop: '24px', display: 'flex', justifyContent: 'flex-end' }}>
                    <button
                        onClick={onClose}
                        style={{
                            background: 'transparent',
                            color: '#94a3b8',
                            border: '1px solid #475569',
                            borderRadius: '4px',
                            padding: '6px 16px',
                            fontSize: '13px',
                            cursor: 'pointer'
                        }}
                    >
                        关闭
                    </button>
                </div>
            </div>
        </div>
    );
}
