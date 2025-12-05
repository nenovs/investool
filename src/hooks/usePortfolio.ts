import { useState, useEffect } from 'react';

export interface UserStockConfig {
    code: string;
    tags: string[];
    cost?: number;
    shares?: number;
    notes?: string;
    pinStatus?: 'top' | 'bottom' | null;
}

export function usePortfolio() {
    const [portfolio, setPortfolio] = useState<UserStockConfig[]>([]);
    const [isLoaded, setIsLoaded] = useState(false);

    useEffect(() => {
        const saved = localStorage.getItem('investool_portfolio');
        if (saved) {
            try {
                setPortfolio(JSON.parse(saved));
            } catch (e) {
                console.error('Failed to parse portfolio', e);
            }
        }
        setIsLoaded(true);
    }, []);

    useEffect(() => {
        if (isLoaded) {
            localStorage.setItem('investool_portfolio', JSON.stringify(portfolio));
        }
    }, [portfolio, isLoaded]);

    const addStock = (code: string) => {
        if (portfolio.find(p => p.code === code)) return;
        setPortfolio([...portfolio, { code, tags: ['待观察'] }]);
    };

    const removeStock = (code: string) => {
        setPortfolio(portfolio.filter(p => p.code !== code));
    };

    const updateStock = (code: string, updates: Partial<UserStockConfig>) => {
        setPortfolio(portfolio.map(p => p.code === code ? { ...p, ...updates } : p));
    };

    const togglePin = (code: string, status: 'top' | 'bottom' | null) => {
        setPortfolio(portfolio.map(p => {
            if (p.code === code) {
                // If clicking the same status, toggle off (set to null)
                const newStatus = p.pinStatus === status ? null : status;
                return { ...p, pinStatus: newStatus };
            }
            return p;
        }));
    };

    const addTag = (code: string, tag: string) => {
        setPortfolio(prev => prev.map(p => {
            if (p.code === code && !p.tags.includes(tag)) {
                return { ...p, tags: [...p.tags, tag] };
            }
            return p;
        }));
    };

    const removeTag = (code: string, tag: string) => {
        setPortfolio(prev => prev.map(p => {
            if (p.code === code) {
                return { ...p, tags: p.tags.filter(t => t !== tag) };
            }
            return p;
        }));
    };

    return { portfolio, addStock, removeStock, updateStock, togglePin, addTag, removeTag, isLoaded };
}
