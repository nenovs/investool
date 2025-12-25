'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { usePortfolio, UserStockConfig } from '@/hooks/usePortfolio';
import { fetchStockData, fetchQuotesBatch, fetchStockHistory, StockData } from '@/lib/stock';
import MobileTabBar from '@/components/mobile/MobileTabBar';
import MobileStockList from '@/components/mobile/MobileStockList';
import MobileStockDetail from '@/components/mobile/MobileStockDetail';
import MobileFilterBar from '@/components/mobile/MobileFilterBar';
import MobileTagEditModal from '@/components/mobile/MobileTagEditModal';

export default function MobilePage() {
    const {
        portfolio, candidates, sectors, isLoaded,
        togglePin, removeStock, updateStock, addStock,
        toggleCandidatePin, removeCandidate, updateCandidate, addCandidate,
        toggleSectorPin, removeSector, updateSector, addSector,
        long2026, addLong2026, removeLong2026, updateLong2026, toggleLong2026Pin,
        shortMid, addShortMid, removeShortMid, updateShortMid, toggleShortMidPin
    } = usePortfolio();

    const [activeTab, setActiveTab] = useState<'portfolio' | 'market' | 'candidate' | 'long2026' | 'shortMid'>('portfolio');
    const [selectedStockCode, setSelectedStockCode] = useState<string | null>(null);
    const [editingStockCode, setEditingStockCode] = useState<string | null>(null);

    // Filter State (Multi-select)
    const [selectedTags, setSelectedTags] = useState<string[]>(['All']);
    const [isTagExpanded, setIsTagExpanded] = useState(false);

    // Settings & Search State
    const [isDarkMode, setIsDarkMode] = useState(true); // Default Dark (based on user screenshot)
    const [isRedUp, setIsRedUp] = useState(true);       // Default Red=Up
    const [searchQuery, setSearchQuery] = useState('');

    // Apply Theme
    useEffect(() => {
        document.documentElement.setAttribute('data-theme', isDarkMode ? 'dark' : 'light');
    }, [isDarkMode]);

    useEffect(() => {
        document.documentElement.setAttribute('data-color-mode', isRedUp ? 'default' : 'green-up');
    }, [isRedUp]);

    // Handlers
    const handleAddStock = async () => {
        if (!searchQuery.trim()) return;
        if (activeTab === 'portfolio') await addStock(searchQuery.trim());
        else if (activeTab === 'candidate') await addCandidate(searchQuery.trim());
        else if (activeTab === 'long2026') await addLong2026(searchQuery.trim());
        else if (activeTab === 'shortMid') await addShortMid(searchQuery.trim());
        // Market usually manual setup or separate
        else await addSector(searchQuery.trim());

        setSearchQuery('');
    };

    // Data State
    const [stockData, setStockData] = useState<StockData[]>([]);
    const [sectorData, setSectorData] = useState<StockData[]>([]);
    const [candidateData, setCandidateData] = useState<StockData[]>([]);
    const [long2026Data, setLong2026Data] = useState<StockData[]>([]);
    const [shortMidData, setShortMidData] = useState<StockData[]>([]);

    // History Cache
    const historyCache = useRef<Record<string, any[]>>({});

    // --- Logic Reuse (Identical to Desktop) ---
    // --- Logic Reuse (Identical to Desktop) ---
    useEffect(() => {
        if (!isLoaded) return;
        const loadHistory = async (list: UserStockConfig[], setList: React.Dispatch<React.SetStateAction<StockData[]>>) => {
            const codesWithoutHistory = list.filter(p => !historyCache.current[p.code] || historyCache.current[p.code].length < 5);
            if (codesWithoutHistory.length === 0) return;
            for (const p of codesWithoutHistory) {
                fetchStockHistory(p.code).then(history => {
                    if (history.length > 0) {
                        historyCache.current[p.code] = history;
                        setList(prev => prev.map(s => s.code === p.code ? { ...s, history } : s));
                    }
                });
            }
        };
        if (activeTab === 'portfolio') loadHistory(portfolio, setStockData);
        else if (activeTab === 'market') loadHistory(sectors, setSectorData);
        else if (activeTab === 'long2026') loadHistory(long2026, setLong2026Data);
        else if (activeTab === 'shortMid') loadHistory(shortMid, setShortMidData);
        else loadHistory(candidates, setCandidateData);
    }, [portfolio, sectors, candidates, long2026, shortMid, isLoaded, activeTab]);

    useEffect(() => {
        if (!isLoaded) return;
        const fetchQuotes = async () => {
            const processQuotes = (quotes: StockData[], currentList: StockData[], configList: UserStockConfig[], isSector = false) => {
                const currentMap = new Map(currentList.map(s => [s.code, s]));
                const newData = quotes.map(quote => {
                    const existing = currentMap.get(quote.code);
                    const config = configList.find(c => c.code === quote.code);
                    let history = historyCache.current[quote.code] || existing?.history || [];
                    if (history.length > 0) {
                        const last = history[history.length - 1];
                        if (last.date !== quote.date && quote.date) {
                            history = [...history, { date: quote.date, price: quote.price, volume: quote.volume }];
                        } else if (last.date === quote.date) {
                            history = [...history];
                            history[history.length - 1] = { date: quote.date, price: quote.price, volume: quote.volume };
                        }
                        historyCache.current[quote.code] = history;
                    } else if (quote.date) {
                        history = [{ date: quote.date, price: quote.price, volume: quote.volume }];
                        historyCache.current[quote.code] = history;
                    }
                    return { ...quote, history, name: config?.nameOverride || quote.name, industry: isSector ? '行业板块' : quote.industry };
                });
                const newMap = new Map(newData.map(s => [s.code, s]));
                return configList.map(p => newMap.get(p.code) || currentMap.get(p.code) || null).filter((s): s is StockData => s !== null);
            };
            if (portfolio.length > 0) fetchQuotesBatch(portfolio.map(p => p.code)).then(q => setStockData(prev => processQuotes(q, prev, portfolio)));
            if (sectors.length > 0) fetchQuotesBatch(sectors.map(p => p.code)).then(q => setSectorData(prev => processQuotes(q, prev, sectors, true)));
            if (candidates.length > 0) fetchQuotesBatch(candidates.map(p => p.code)).then(q => setCandidateData(prev => processQuotes(q, prev, candidates)));
            if (long2026.length > 0) fetchQuotesBatch(long2026.map(p => p.code)).then(q => setLong2026Data(prev => processQuotes(q, prev, long2026)));
            if (shortMid.length > 0) fetchQuotesBatch(shortMid.map(p => p.code)).then(q => setShortMidData(prev => processQuotes(q, prev, shortMid)));
        };
        fetchQuotes();
        const interval = setInterval(fetchQuotes, 3000);
        return () => clearInterval(interval);
    }, [portfolio, sectors, candidates, long2026, shortMid, isLoaded]);

    // Current View Data
    const currentData =
        activeTab === 'portfolio' ? stockData :
            activeTab === 'market' ? sectorData :
                activeTab === 'long2026' ? long2026Data :
                    activeTab === 'shortMid' ? shortMidData :
                        candidateData;

    const currentConfigs =
        activeTab === 'portfolio' ? portfolio :
            activeTab === 'market' ? sectors :
                activeTab === 'long2026' ? long2026 :
                    activeTab === 'shortMid' ? shortMid :
                        candidates;

    // Derive Tags
    const allTags = useMemo(() => {
        const tags = new Set<string>();
        currentConfigs.forEach(c => c.tags?.forEach(t => tags.add(t)));
        return Array.from(tags).sort();
    }, [currentConfigs]);

    // Filter Logic
    const filteredData = useMemo(() => {
        let data = [...currentData]; // Clone

        // Sort: Pinned first, Bottom pinned last
        data.sort((a, b) => {
            const ca = currentConfigs.find(c => c.code === a.code);
            const cb = currentConfigs.find(c => c.code === b.code);

            const aTop = ca?.pinStatus === 'top';
            const bTop = cb?.pinStatus === 'top';
            const aBottom = ca?.pinStatus === 'bottom';
            const bBottom = cb?.pinStatus === 'bottom';

            if (aTop && !bTop) return -1;
            if (!aTop && bTop) return 1;
            if (aBottom && !bBottom) return 1;
            if (!aBottom && bBottom) return -1;

            return 0;
        });

        if (selectedTags.length === 0 || (selectedTags.length === 1 && selectedTags[0] === 'All')) {
            return data;
        }

        return data.filter(stock => {
            const config = currentConfigs.find(c => c.code === stock.code);
            if (!config) return false;

            // AND Logic: verification
            return selectedTags.every(tag => {
                if (tag === 'All') return true;
                const matchesTag = config.tags?.includes(tag);
                // Mobile doesn't always have industry/concept in config types fully populated? 
                // Wait, UserStockConfig has them.
                // Mobile typically filters by TAGS primarily but let's be consistent.
                const matchesConcept = config.hot_concepts?.includes(tag);
                // config.industry might strictly be what we used for 'market' view.
                return matchesTag || matchesConcept;
            });
        });

    }, [currentData, currentConfigs, selectedTags]);

    const selectedStock = useMemo(() =>
        currentData.find(s => s.code === selectedStockCode) || null,
        [selectedStockCode, currentData]);

    const handleUpdateTags = (code: string, newTags: string[]) => {
        if (activeTab === 'portfolio') updateStock(code, { tags: newTags });
        else if (activeTab === 'market') updateSector(code, { tags: newTags });
        else if (activeTab === 'long2026') updateLong2026(code, { tags: newTags });
        else if (activeTab === 'shortMid') updateShortMid(code, { tags: newTags });
        else updateCandidate(code, { tags: newTags });
    };

    const activeEditingConfig = editingStockCode ? currentConfigs.find(c => c.code === editingStockCode) : null;
    const activeEditingName = currentData.find(s => s.code === editingStockCode)?.name || editingStockCode;

    // Reset filter when switching tabs
    useEffect(() => {
        setSelectedTags([]);
    }, [activeTab]);

    return (
    // If a stock is selected, show Detail View AS A NEW PAGE (full screen, no tabs/list underneath)
    if (selectedStock) {
        return (
            <MobileStockDetail
                stock={selectedStock}
                onClose={() => setSelectedStockCode(null)}
            />
        );
    }

    return (
        <div style={{ display: 'flex', flexDirection: 'column', height: '100%', background: 'var(--bg-primary)' }}>

            {/* Top Area Container */}
            <div style={{ background: 'var(--bg-card)', borderBottom: '1px solid var(--border)', paddingBottom: '8px' }}>

                {/* 1. Header & Settings */}
                <div style={{ height: '50px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 16px' }}>
                    <div style={{ fontWeight: 700, fontSize: '18px', background: 'linear-gradient(90deg, #3b82f6, #06b6d4)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
                        InvesTool
                        <span style={{ fontSize: '12px', marginLeft: '4px', color: 'var(--text-secondary)', WebkitTextFillColor: 'var(--text-secondary)' }}>投资助手</span>
                    </div>
                    <div style={{ display: 'flex', gap: '12px' }}>
                        <button
                            onClick={() => setIsDarkMode(!isDarkMode)}
                            style={{
                                background: '#334155', border: 'none', borderRadius: '16px',
                                padding: '4px 12px', color: '#fbbf24', fontSize: '12px', display: 'flex', alignItems: 'center', gap: '4px'
                            }}
                        >
                            {isDarkMode ? '🌙 夜间' : '☀️ 日间'}
                        </button>
                        <button
                            onClick={() => setIsRedUp(!isRedUp)}
                            style={{
                                background: isRedUp ? '#ef4444' : '#22c55e', border: 'none', borderRadius: '16px',
                                padding: '4px 12px', color: '#fff', fontSize: '12px', display: 'flex', alignItems: 'center', gap: '4px'
                            }}
                        >
                            <div style={{ width: 8, height: 8, borderRadius: '50%', background: '#fff' }} />
                            {isRedUp ? '红涨' : '绿涨'}
                        </button>
                    </div>
                </div>

                {/* 2. Search Bar */}
                <div style={{ padding: '0 16px 8px 16px' }}>
                    <div style={{
                        display: 'flex', alignItems: 'center',
                        background: 'var(--bg-app)', border: '1px solid var(--border)', borderRadius: '8px', padding: '0 8px'
                    }}>
                        <input
                            value={searchQuery}
                            onChange={e => setSearchQuery(e.target.value)}
                            placeholder={activeTab === 'market' ? "输入ETF代码..." : "输入代码添加股票..."}
                            style={{
                                flex: 1, background: 'transparent', border: 'none', padding: '10px 4px',
                                color: 'var(--text-primary)', outline: 'none', fontSize: '14px'
                            }}
                        />
                        <button
                            onClick={handleAddStock}
                            style={{
                                background: 'var(--primary)', border: 'none', borderRadius: '6px',
                                width: '32px', height: '32px', display: 'flex', alignItems: 'center', justifyContent: 'center',
                                color: '#fff'
                            }}
                        >
                            🔍
                        </button>
                    </div>
                </div>

                {/* 3. Filter Bar (Expandable) */}
                <MobileFilterBar
                    tags={allTags}
                    selectedTags={selectedTags}
                    onConfirm={setSelectedTags}
                    isExpanded={isTagExpanded}
                    onToggleExpand={() => setIsTagExpanded(!isTagExpanded)}
                />

            </div>

            {/* List Content */}
            <MobileStockList
                stocks={filteredData}
                configs={currentConfigs}
                onSelect={setSelectedStockCode}
                onPinTop={(code) => {
                    const config = currentConfigs.find(c => c.code === code);
                    const newStatus = config?.pinStatus === 'top' ? null : 'top';
                    if (activeTab === 'portfolio') togglePin(code, newStatus);
                    else if (activeTab === 'market') toggleSectorPin(code, newStatus);
                    else if (activeTab === 'long2026') toggleLong2026Pin(code, newStatus);
                    else if (activeTab === 'shortMid') toggleShortMidPin(code, newStatus);
                    else toggleCandidatePin(code, newStatus);
                }}
                onPinBottom={(code) => {
                    const config = currentConfigs.find(c => c.code === code);
                    const newStatus = config?.pinStatus === 'bottom' ? null : 'bottom';
                    if (activeTab === 'portfolio') togglePin(code, newStatus);
                    else if (activeTab === 'market') toggleSectorPin(code, newStatus);
                    else if (activeTab === 'long2026') toggleLong2026Pin(code, newStatus);
                    else if (activeTab === 'shortMid') toggleShortMidPin(code, newStatus);
                    else toggleCandidatePin(code, newStatus);
                }}
                onDelete={(code) => {
                    if (activeTab === 'portfolio') removeStock(code);
                    else if (activeTab === 'market') removeSector(code);
                    else if (activeTab === 'long2026') removeLong2026(code);
                    else if (activeTab === 'shortMid') removeShortMid(code);
                    else removeCandidate(code);
                }}
                onEditTags={setEditingStockCode}
            />

            {/* Tag Edit Modal */}
            {editingStockCode && activeEditingConfig && (
                <MobileTagEditModal
                    stockName={activeEditingName || ''}
                    currentTags={activeEditingConfig.tags || []}
                    allAvailableTags={allTags}
                    onSave={(tags) => handleUpdateTags(editingStockCode, tags)}
                    onClose={() => setEditingStockCode(null)}
                />
            )}

            {/* Bottom Tabs */}
            <MobileTabBar activeTab={activeTab} onTabChange={setActiveTab} />
        </div>
    );
}
