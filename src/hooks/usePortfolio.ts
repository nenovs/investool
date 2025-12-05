import { useState, useEffect } from 'react';

export interface UserStockConfig {
    code: string;
    tags: string[];
    cost?: number;
    shares?: number;
    notes?: string;
    pinStatus?: 'top' | 'bottom' | null;
    nameOverride?: string; // Allow overriding name (e.g. for Sector ETFs)
}

// Default Sectors (mapped to ETFs)
const DEFAULT_SECTORS: UserStockConfig[] = [
    { code: 'sz159732', tags: ['消费电子'], nameOverride: '消费电子ETF' },
    { code: 'sz159755', tags: ['电池'], nameOverride: '电池ETF' },
    { code: 'sh512480', tags: ['半导体'], nameOverride: '半导体ETF' },
    { code: 'sh516870', tags: ['汽车零部件'], nameOverride: '智能汽车ETF' },
    { code: 'sz159869', tags: ['游戏传媒'], nameOverride: '游戏ETF' },
    { code: 'sh512660', tags: ['军工'], nameOverride: '军工ETF' },
    { code: 'sh512690', tags: ['酒类'], nameOverride: '酒ETF' },
];

export function usePortfolio() {
    const [portfolio, setPortfolio] = useState<UserStockConfig[]>([]);
    const [sectors, setSectors] = useState<UserStockConfig[]>([]);
    const [isLoaded, setIsLoaded] = useState(false);

    useEffect(() => {
        const savedPortfolio = localStorage.getItem('investool_portfolio');
        const savedSectors = localStorage.getItem('investool_sectors');

        if (savedPortfolio) {
            try {
                setPortfolio(JSON.parse(savedPortfolio));
            } catch (e) {
                console.error('Failed to parse portfolio', e);
            }
        }

        if (savedSectors) {
            try {
                setSectors(JSON.parse(savedSectors));
            } catch (e) {
                console.error('Failed to parse sectors', e);
            }
        } else {
            // Initialize with defaults if empty
            setSectors(DEFAULT_SECTORS);
        }

        setIsLoaded(true);
    }, []);

    useEffect(() => {
        if (isLoaded) {
            localStorage.setItem('investool_portfolio', JSON.stringify(portfolio));
            localStorage.setItem('investool_sectors', JSON.stringify(sectors));
        }
    }, [portfolio, sectors, isLoaded]);

    // Generic helper to update a list
    const updateList = (
        list: UserStockConfig[],
        setList: (l: UserStockConfig[]) => void,
        action: 'add' | 'remove' | 'update' | 'pin' | 'tag_add' | 'tag_remove',
        payload: any
    ) => {
        switch (action) {
            case 'add':
                if (list.find(p => p.code === payload.code)) return;
                setList([...list, { code: payload.code, tags: payload.tags || ['待观察'] }]);
                break;
            case 'remove':
                setList(list.filter(p => p.code !== payload.code));
                break;
            case 'update':
                setList(list.map(p => p.code === payload.code ? { ...p, ...payload.updates } : p));
                break;
            case 'pin':
                setList(list.map(p => {
                    if (p.code === payload.code) {
                        const newStatus = p.pinStatus === payload.status ? null : payload.status;
                        return { ...p, pinStatus: newStatus };
                    }
                    return p;
                }));
                break;
            case 'tag_add':
                setList(list.map(p => {
                    if (p.code === payload.code && !p.tags.includes(payload.tag)) {
                        return { ...p, tags: [...p.tags, payload.tag] };
                    }
                    return p;
                }));
                break;
            case 'tag_remove':
                setList(list.map(p => {
                    if (p.code === payload.code) {
                        return { ...p, tags: p.tags.filter(t => t !== payload.tag) };
                    }
                    return p;
                }));
                break;
        }
    };

    // Portfolio Methods
    const addStock = (code: string) => updateList(portfolio, setPortfolio, 'add', { code });
    const removeStock = (code: string) => updateList(portfolio, setPortfolio, 'remove', { code });
    const updateStock = (code: string, updates: Partial<UserStockConfig>) => updateList(portfolio, setPortfolio, 'update', { code, updates });
    const togglePin = (code: string, status: 'top' | 'bottom' | null) => updateList(portfolio, setPortfolio, 'pin', { code, status });
    const addTag = (code: string, tag: string) => updateList(portfolio, setPortfolio, 'tag_add', { code, tag });
    const removeTag = (code: string, tag: string) => updateList(portfolio, setPortfolio, 'tag_remove', { code, tag });

    // Sector Methods
    const addSector = (code: string) => updateList(sectors, setSectors, 'add', { code, tags: ['板块'] });
    const removeSector = (code: string) => updateList(sectors, setSectors, 'remove', { code });
    const updateSector = (code: string, updates: Partial<UserStockConfig>) => updateList(sectors, setSectors, 'update', { code, updates });
    const toggleSectorPin = (code: string, status: 'top' | 'bottom' | null) => updateList(sectors, setSectors, 'pin', { code, status });
    const addSectorTag = (code: string, tag: string) => updateList(sectors, setSectors, 'tag_add', { code, tag });
    const removeSectorTag = (code: string, tag: string) => updateList(sectors, setSectors, 'tag_remove', { code, tag });

    return {
        portfolio, addStock, removeStock, updateStock, togglePin, addTag, removeTag,
        sectors, addSector, removeSector, updateSector, toggleSectorPin, addSectorTag, removeSectorTag,
        isLoaded
    };
}
