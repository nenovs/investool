'use client';

import React from 'react';

type Tab = 'portfolio' | 'market' | 'candidate' | 'long2026' | 'shortMid';

interface MobileTabBarProps {
    activeTab: Tab;
    onTabChange: (tab: Tab) => void;
}

export default function MobileTabBar({ activeTab, onTabChange }: MobileTabBarProps) {
    const tabs: { id: Tab; label: string; icon: string }[] = [
        { id: 'market', label: '行业ETF', icon: '🏢' },
        { id: 'portfolio', label: '我的自选', icon: '📈' },
        { id: 'long2026', label: '2026长', icon: '🗓️' },
        { id: 'shortMid', label: '短中仓', icon: '⚡' },
        { id: 'candidate', label: '候选池', icon: '📝' },
    ];

    return (
        <div style={{
            display: 'flex',
            height: '60px',
            borderTop: '1px solid var(--border)',
            background: 'var(--bg-card)',
            backdropFilter: 'var(--glass)',
            flexShrink: 0,
            paddingBottom: 'env(safe-area-inset-bottom)', // Safe area for iPhone X+
            zIndex: 100
        }}>
            {tabs.map(tab => (
                <button
                    key={tab.id}
                    onClick={() => onTabChange(tab.id)}
                    style={{
                        flex: 1,
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        border: 'none',
                        background: 'transparent',
                        color: activeTab === tab.id ? 'var(--primary)' : 'var(--text-secondary)',
                        gap: '4px',
                        fontSize: '12px',
                        fontWeight: activeTab === tab.id ? 600 : 400,
                        cursor: 'pointer',
                        transition: 'all 0.2s',
                        textShadow: activeTab === tab.id ? '0 0 15px currentColor' : 'none',
                        transform: activeTab === tab.id ? 'translateY(-2px)' : 'none'
                    }}
                >
                    <span style={{ fontSize: '20px' }}>{tab.icon}</span>
                    <span>{tab.label}</span>
                </button>
            ))}
        </div>
    );
}
