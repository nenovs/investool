
import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';

export interface UserStockConfig {
    code: string;
    tags: string[];
    cost?: number;
    shares?: number;
    notes?: string;
    pinStatus?: 'top' | 'bottom' | null;
    nameOverride?: string;
    // New fields from DB
    id?: number;
    hot_concepts?: string[];
    industry?: string;
}

const DEFAULT_SECTORS: UserStockConfig[] = [
    { code: 'sz159732', tags: ['消费电子'], nameOverride: '消费电子ETF' },
    { code: 'sz159755', tags: ['电池'], nameOverride: '电池ETF' },
    { code: 'sh512480', tags: ['半导体'], nameOverride: '半导体ETF' },
    { code: 'sh516870', tags: ['汽车零部件'], nameOverride: '智能汽车ETF' },
    { code: 'sz159869', tags: ['游戏传媒'], nameOverride: '游戏ETF' },
    { code: 'sh512660', tags: ['军工'], nameOverride: '军工ETF' },
    { code: 'sh512690', tags: ['酒类'], nameOverride: '酒ETF' },
];


type TableName = 'selfservice' | 'candidatelist' | 'sectorperform' | 'long_term_2026' | 'short_mid_term';

export function usePortfolio() {
    const [portfolio, setPortfolio] = useState<UserStockConfig[]>([]);
    const [sectors, setSectors] = useState<UserStockConfig[]>([]);
    const [candidates, setCandidates] = useState<UserStockConfig[]>([]);
    const [long2026, setLong2026] = useState<UserStockConfig[]>([]);
    const [shortMid, setShortMid] = useState<UserStockConfig[]>([]);
    const [isLoaded, setIsLoaded] = useState(false);

    // Fetch data from Supabase
    const fetchData = async () => {
        try {
            const [pfRes, scRes, cdRes, l26Res, smRes] = await Promise.all([
                supabase.from('selfservice').select('*'),
                supabase.from('sectorperform').select('*'),
                supabase.from('candidatelist').select('*'),
                supabase.from('long_term_2026').select('*'),
                supabase.from('short_mid_term').select('*')
            ]);

            if (pfRes.data) mapAndSet(pfRes.data, setPortfolio);
            if (scRes.data) mapAndSet(scRes.data, setSectors);
            if (cdRes.data) mapAndSet(cdRes.data, setCandidates);
            if (l26Res.data) mapAndSet(l26Res.data, setLong2026);
            if (smRes.data) mapAndSet(smRes.data, setShortMid);

            setIsLoaded(true);
        } catch (e) {
            console.error('Error fetching data:', e);
        }
    };

    const mapAndSet = (data: any[], setter: (val: UserStockConfig[]) => void) => {
        const mapped = data.map((item: any) => ({
            code: item.stock_code,
            tags: item.tags || [],
            pinStatus: (item.is_pinned_top ? 'top' : item.is_pinned_bottom ? 'bottom' : null) as 'top' | 'bottom' | null,
            nameOverride: item.stock_name, // Use stored name
            id: item.id,
            hot_concepts: item.hot_concepts,
            industry: item.industry,
            notes: item.notes
        }));
        setter(mapped);
    };

    useEffect(() => {
        fetchData();
        // Optional: Subscribe to changes (Realtime)
    }, []);

    // Helper to sync changes to Supabase
    const dbUpdate = async (table: TableName, action: string, payload: any, list: UserStockConfig[], setList: (l: UserStockConfig[]) => void) => {
        // Optimistic Update
        const oldList = [...list];
        let newList: UserStockConfig[] = [];

        // Apply local change first
        switch (action) {
            case 'add':
                // check if exists
                if (list.find(p => p.code === payload.code)) return;
                const newItem: UserStockConfig = { code: payload.code, tags: payload.tags || ['待观察'], nameOverride: payload.name || payload.code };
                newList = [...list, newItem];
                break;
            case 'remove':
                newList = list.filter(p => p.code !== payload.code);
                break;
            case 'update': // updates notes, cost, shares etc
                newList = list.map(p => p.code === payload.code ? { ...p, ...payload.updates } : p);
                break;
            case 'pin':
                newList = list.map(p => {
                    if (p.code === payload.code) {
                        const newStatus = p.pinStatus === payload.status ? null : payload.status;
                        return { ...p, pinStatus: newStatus };
                    }
                    return p;
                });
                break;
            case 'tag_update': // Unified tag update
                newList = list.map(p => p.code === payload.code ? { ...p, tags: payload.tags } : p);
                break;
        }

        if (newList.length === 0 && action !== 'remove') newList = oldList; // Safety
        setList(newList);

        // Async DB Call
        try {
            if (action === 'add') {
                const { error } = await supabase.from(table).insert({
                    stock_code: payload.code,
                    stock_name: payload.name || payload.code, // Should fetch name ideally
                    tags: payload.tags || ['待观察']
                });
                if (error) throw error;
            } else if (action === 'remove') {
                const { error } = await supabase.from(table).delete().eq('stock_code', payload.code);
                if (error) throw error;
            } else if (action === 'update') {
                const dbPayload: any = {};
                // Map frontend fields to DB columns
                if (payload.updates.tags) dbPayload.tags = payload.updates.tags;
                if (payload.updates.notes !== undefined) dbPayload.notes = payload.updates.notes;
                if (payload.updates.nameOverride) dbPayload.stock_name = payload.updates.nameOverride;
                if (payload.updates.hot_concepts) dbPayload.hot_concepts = payload.updates.hot_concepts;
                if (payload.updates.industry) dbPayload.industry = payload.updates.industry;

                if (payload.updates.pinStatus !== undefined) {
                    dbPayload.is_pinned_top = payload.updates.pinStatus === 'top';
                    dbPayload.is_pinned_bottom = payload.updates.pinStatus === 'bottom';
                }

                if (Object.keys(dbPayload).length > 0) {
                    const { error } = await supabase.from(table).update(dbPayload).eq('stock_code', payload.code);
                    if (error) throw error;
                }
            } else if (action === 'pin') {
                const item = newList.find(p => p.code === payload.code);
                if (item) {
                    await supabase.from(table).update({
                        is_pinned_top: item.pinStatus === 'top',
                        is_pinned_bottom: item.pinStatus === 'bottom'
                    }).eq('stock_code', payload.code);
                }
            } else if (action === 'tag_update') {
                const item = newList.find(p => p.code === payload.code);
                if (item) {
                    await supabase.from(table).update({ tags: item.tags }).eq('stock_code', payload.code);
                }
            }

        } catch (e) {
            console.error('DB Update Failed, rolling back', e);
            setList(oldList);
            alert('操作失败，请重试');
        }
    };


    // Wrapped methods for consistency with old interface

    // Portfolio
    const addStock = (code: string, name?: string) => dbUpdate('selfservice', 'add', { code, name }, portfolio, setPortfolio);
    const removeStock = (code: string) => dbUpdate('selfservice', 'remove', { code }, portfolio, setPortfolio);
    const updateStock = (code: string, updates: Partial<UserStockConfig>) => dbUpdate('selfservice', 'update', { code, updates }, portfolio, setPortfolio);
    const togglePin = (code: string, status: 'top' | 'bottom' | null) => dbUpdate('selfservice', 'pin', { code, status }, portfolio, setPortfolio);

    const addTag = (code: string, tag: string) => {
        const item = portfolio.find(p => p.code === code);
        if (item && !item.tags.includes(tag)) {
            dbUpdate('selfservice', 'tag_update', { code, tags: [...item.tags, tag] }, portfolio, setPortfolio);
        }
    };
    const removeTag = (code: string, tag: string) => {
        const item = portfolio.find(p => p.code === code);
        if (item) {
            dbUpdate('selfservice', 'tag_update', { code, tags: item.tags.filter(t => t !== tag) }, portfolio, setPortfolio);
        }
    };

    // Sectors
    const addSector = (code: string, name?: string) => dbUpdate('sectorperform', 'add', { code, name, tags: ['板块'] }, sectors, setSectors);
    const removeSector = (code: string) => dbUpdate('sectorperform', 'remove', { code }, sectors, setSectors);
    const updateSector = (code: string, updates: Partial<UserStockConfig>) => dbUpdate('sectorperform', 'update', { code, updates }, sectors, setSectors);
    const toggleSectorPin = (code: string, status: 'top' | 'bottom' | null) => dbUpdate('sectorperform', 'pin', { code, status }, sectors, setSectors);

    const addSectorTag = (code: string, tag: string) => {
        const item = sectors.find(p => p.code === code);
        if (item && !item.tags.includes(tag)) {
            dbUpdate('sectorperform', 'tag_update', { code, tags: [...item.tags, tag] }, sectors, setSectors);
        }
    };
    const removeSectorTag = (code: string, tag: string) => {
        const item = sectors.find(p => p.code === code);
        if (item) {
            dbUpdate('sectorperform', 'tag_update', { code, tags: item.tags.filter(t => t !== tag) }, sectors, setSectors);
        }
    };
    const removeSectorTagGlobally = (tag: string) => {
        // Bulk update is harder with this simplified logic, omitting for now or implementing loop
        console.warn('Global tag removal not fully implemented in Supabase version yet for single calls');
    };


    // Candidates
    const addCandidate = (code: string, name?: string) => dbUpdate('candidatelist', 'add', { code, name }, candidates, setCandidates);
    const removeCandidate = (code: string) => dbUpdate('candidatelist', 'remove', { code }, candidates, setCandidates);
    const updateCandidate = (code: string, updates: Partial<UserStockConfig>) => dbUpdate('candidatelist', 'update', { code, updates }, candidates, setCandidates);
    const toggleCandidatePin = (code: string, status: 'top' | 'bottom' | null) => dbUpdate('candidatelist', 'pin', { code, status }, candidates, setCandidates);

    const addCandidateTag = (code: string, tag: string) => {
        const item = candidates.find(p => p.code === code);
        if (item && !item.tags.includes(tag)) {
            dbUpdate('candidatelist', 'tag_update', { code, tags: [...item.tags, tag] }, candidates, setCandidates);
        }
    };
    const removeCandidateTag = (code: string, tag: string) => {
        const item = candidates.find(p => p.code === code);
        if (item) {
            dbUpdate('candidatelist', 'tag_update', { code, tags: item.tags.filter(t => t !== tag) }, candidates, setCandidates);
        }
    };
    const removeCandidateTagGlobally = (tag: string) => { };


    // 2026 Long Term
    const addLong2026 = (code: string, name?: string) => dbUpdate('long_term_2026', 'add', { code, name }, long2026, setLong2026);
    const removeLong2026 = (code: string) => dbUpdate('long_term_2026', 'remove', { code }, long2026, setLong2026);
    const updateLong2026 = (code: string, updates: Partial<UserStockConfig>) => dbUpdate('long_term_2026', 'update', { code, updates }, long2026, setLong2026);
    const toggleLong2026Pin = (code: string, status: 'top' | 'bottom' | null) => dbUpdate('long_term_2026', 'pin', { code, status }, long2026, setLong2026);

    const addLong2026Tag = (code: string, tag: string) => {
        const item = long2026.find(p => p.code === code);
        if (item && !item.tags.includes(tag)) {
            dbUpdate('long_term_2026', 'tag_update', { code, tags: [...item.tags, tag] }, long2026, setLong2026);
        }
    };
    const removeLong2026Tag = (code: string, tag: string) => {
        const item = long2026.find(p => p.code === code);
        if (item) {
            dbUpdate('long_term_2026', 'tag_update', { code, tags: item.tags.filter(t => t !== tag) }, long2026, setLong2026);
        }
    };

    // Short/Mid Term
    const addShortMid = (code: string, name?: string) => dbUpdate('short_mid_term', 'add', { code, name }, shortMid, setShortMid);
    const removeShortMid = (code: string) => dbUpdate('short_mid_term', 'remove', { code }, shortMid, setShortMid);
    const updateShortMid = (code: string, updates: Partial<UserStockConfig>) => dbUpdate('short_mid_term', 'update', { code, updates }, shortMid, setShortMid);
    const toggleShortMidPin = (code: string, status: 'top' | 'bottom' | null) => dbUpdate('short_mid_term', 'pin', { code, status }, shortMid, setShortMid);

    const addShortMidTag = (code: string, tag: string) => {
        const item = shortMid.find(p => p.code === code);
        if (item && !item.tags.includes(tag)) {
            dbUpdate('short_mid_term', 'tag_update', { code, tags: [...item.tags, tag] }, shortMid, setShortMid);
        }
    };
    const removeShortMidTag = (code: string, tag: string) => {
        const item = shortMid.find(p => p.code === code);
        if (item) {
            dbUpdate('short_mid_term', 'tag_update', { code, tags: item.tags.filter(t => t !== tag) }, shortMid, setShortMid);
        }
    };


    const removeTagGlobally = async (tag: string) => {
        // Implement bulk update if needed
    };

    return {
        portfolio, addStock, removeStock, updateStock, togglePin, addTag, removeTag, removeTagGlobally,
        sectors, addSector, removeSector, updateSector, toggleSectorPin, addSectorTag, removeSectorTag, removeSectorTagGlobally,
        candidates, addCandidate, removeCandidate, updateCandidate, toggleCandidatePin, addCandidateTag, removeCandidateTag, removeCandidateTagGlobally,
        long2026, addLong2026, removeLong2026, updateLong2026, toggleLong2026Pin, addLong2026Tag, removeLong2026Tag,
        shortMid, addShortMid, removeShortMid, updateShortMid, toggleShortMidPin, addShortMidTag, removeShortMidTag,
        isLoaded
    };
}
