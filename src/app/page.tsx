'use client';

import { useState, useEffect, useMemo, useRef } from 'react';
import Navbar from '@/components/Navbar';
import SearchSection from '@/components/SearchSection';
import PortfolioPanel from '@/components/PortfolioPanel';
import DetailPanel from '@/components/DetailPanel';
import SectorSlicer from '@/components/SectorSlicer';
import { usePortfolio, UserStockConfig } from '@/hooks/usePortfolio';
import { fetchStockData, fetchQuotesBatch, fetchStockHistory, StockData } from '@/lib/stock';

export default function Home() {
  const {
    portfolio, addStock, removeStock, updateStock, addTag, removeTag, togglePin, removeTagGlobally,
    sectors, addSector, removeSector, updateSector, addSectorTag, removeSectorTag, toggleSectorPin, removeSectorTagGlobally,
    candidates, addCandidate, removeCandidate, updateCandidate, toggleCandidatePin, addCandidateTag, removeCandidateTag, removeCandidateTagGlobally,
    long2026, addLong2026, removeLong2026, updateLong2026, toggleLong2026Pin, addLong2026Tag, removeLong2026Tag,
    shortMid, addShortMid, removeShortMid, updateShortMid, toggleShortMidPin, addShortMidTag, removeShortMidTag,
    isLoaded
  } = usePortfolio();

  // View State
  const [viewMode, setViewMode] = useState<'portfolio' | 'market' | 'candidate' | 'long2026' | 'shortMid'>('portfolio');

  // Data State
  const [stockData, setStockData] = useState<StockData[]>([]); // Portfolio Data
  const [sectorData, setSectorData] = useState<StockData[]>([]); // Sector Data
  const [candidateData, setCandidateData] = useState<StockData[]>([]); // Candidate Data
  const [long2026Data, setLong2026Data] = useState<StockData[]>([]); // 2026 Data
  const [shortMidData, setShortMidData] = useState<StockData[]>([]); // Short/Mid Data

  const [loading, setLoading] = useState(false);
  const [selectedCode, setSelectedCode] = useState<string | null>(null);

  // Filter States (Arrays)
  const [filterTags, setFilterTags] = useState<string[]>(['All']);
  const [sectorFilterTags, setSectorFilterTags] = useState<string[]>(['All']);
  const [candidateFilterTags, setCandidateFilterTags] = useState<string[]>(['All']);
  const [longFilterTags, setLongFilterTags] = useState<string[]>(['All']);
  const [shortMidFilterTags, setShortMidFilterTags] = useState<string[]>(['All']);

  // Calculate Slicer Data
  const currentList =
    viewMode === 'portfolio' ? portfolio :
      viewMode === 'market' ? sectors :
        viewMode === 'long2026' ? long2026 :
          viewMode === 'shortMid' ? shortMid :
            candidates;

  const uniqueConcepts = useMemo(() => Array.from(new Set(currentList.flatMap(c => c.hot_concepts || []))).sort(), [currentList]);
  const uniqueIndustries = useMemo(() => Array.from(new Set(currentList.map(c => c.industry).filter(Boolean) as string[])).sort(), [currentList]);


  // Ref to keep track of history data to avoid losing it during quote updates
  const historyCache = useRef<Record<string, any[]>>({});

  // Load cached stock data on mount
  useEffect(() => {
    const savedData = localStorage.getItem('investool_stock_data');
    if (savedData) {
      try {
        const parsed = JSON.parse(savedData);
        setStockData(parsed);
        // Restore history cache
        parsed.forEach((s: StockData) => {
          if (s.history && s.history.length > 0) {
            historyCache.current[s.code] = s.history;
          }
        });
      } catch (e) {
        console.error('Failed to load cached stock data', e);
      }
    }
  }, []);

  // Persist stock data
  useEffect(() => {
    if (stockData.length > 0) {
      localStorage.setItem('investool_stock_data', JSON.stringify(stockData));
    }
  }, [stockData]);

  // Derive selected stock from current view data
  const currentData =
    viewMode === 'portfolio' ? stockData :
      viewMode === 'market' ? sectorData :
        viewMode === 'long2026' ? long2026Data :
          viewMode === 'shortMid' ? shortMidData :
            candidateData;

  const selectedStock = useMemo(() =>
    currentData.find(s => s.code === selectedCode) || null,
    [currentData, selectedCode]);

  // Fetch History (Once per portfolio change)
  useEffect(() => {
    if (!isLoaded) return;

    const loadHistory = async (list: UserStockConfig[], setList: React.Dispatch<React.SetStateAction<StockData[]>>) => {
      // Filter out codes that already have history in cache to avoid redundancy
      const codesWithoutHistory = list.filter(p => !historyCache.current[p.code] || historyCache.current[p.code].length < 5);

      if (codesWithoutHistory.length === 0) return;

      console.log('Loading history for:', codesWithoutHistory.map(c => c.code));

      for (const p of codesWithoutHistory) {
        fetchStockHistory(p.code).then(history => {
          if (history.length > 0) {
            historyCache.current[p.code] = history;
            // Trigger update regardless of view to ensure data consistency
            setList(prev => prev.map(s => {
              if (s.code === p.code) {
                return { ...s, history };
              }
              return s;
            }));
          }
        });
      }
    };

    // Load history for the ACTIVE view immediately
    if (viewMode === 'portfolio') loadHistory(portfolio, setStockData);
    else if (viewMode === 'market') loadHistory(sectors, setSectorData);
    else if (viewMode === 'long2026') loadHistory(long2026, setLong2026Data);
    else if (viewMode === 'shortMid') loadHistory(shortMid, setShortMidData);
    else loadHistory(candidates, setCandidateData);

  }, [portfolio, sectors, candidates, long2026, shortMid, isLoaded, viewMode]);

  // Fetch Quotes Loop (Batch)
  useEffect(() => {
    if (!isLoaded) return;

    const fetchQuotes = async () => {
      // Helper to process quotes
      const processQuotes = (
        quotes: StockData[],
        currentList: StockData[],
        configList: UserStockConfig[],
        isSector: boolean = false
      ) => {
        const currentMap = new Map(currentList.map(s => [s.code, s]));
        const newData = quotes.map(quote => {
          const existing = currentMap.get(quote.code);
          const config = configList.find(c => c.code === quote.code);

          let history = historyCache.current[quote.code] || existing?.history || [];

          // Update latest history point with real-time data
          if (history.length > 0) {
            const lastHistoryDate = history[history.length - 1].date;
            history = [...history]; // Copy

            if (lastHistoryDate !== quote.date && quote.date) {
              history.push({ date: quote.date, price: quote.price, volume: quote.volume });
            } else if (lastHistoryDate === quote.date) {
              history[history.length - 1] = { date: quote.date, price: quote.price, volume: quote.volume };
            }
            historyCache.current[quote.code] = history;
          } else if (quote.date) {
            history = [{ date: quote.date, price: quote.price, volume: quote.volume }];
            historyCache.current[quote.code] = history;
          }

          return {
            ...quote,
            history,
            name: config?.nameOverride || quote.name, // Apply name override
            industry: isSector ? '行业板块' : quote.industry // Override industry for sectors
          };
        });

        const newMap = new Map(newData.map(s => [s.code, s]));
        return configList.map(p => newMap.get(p.code) || currentMap.get(p.code) || null).filter((s): s is StockData => s !== null);
      };

      // 1. Fetch Portfolio Quotes
      if (portfolio.length > 0) {
        const codes = portfolio.map(p => p.code).filter(c => /^[a-zA-Z0-9]+$/.test(c));
        if (codes.length > 0) {
          const quotes = await fetchQuotesBatch(codes);
          if (quotes.length > 0) setStockData(prev => processQuotes(quotes, prev, portfolio));
        }
      }

      // 2. Fetch Sector Quotes
      if (sectors.length > 0) {
        const codes = sectors.map(p => p.code).filter(c => /^[a-zA-Z0-9]+$/.test(c));
        if (codes.length > 0) {
          const quotes = await fetchQuotesBatch(codes);
          if (quotes.length > 0) setSectorData(prev => processQuotes(quotes, prev, sectors, true));
        }
      }

      // 3. Fetch Candidate Quotes
      if (candidates.length > 0) {
        const codes = candidates.map(p => p.code).filter(c => /^[a-zA-Z0-9]+$/.test(c));
        if (codes.length > 0) {
          const quotes = await fetchQuotesBatch(codes);
          if (quotes.length > 0) setCandidateData(prev => processQuotes(quotes, prev, candidates));
        }
      }

      // 4. Fetch 2026 Quotes
      if (long2026.length > 0) {
        const codes = long2026.map(p => p.code).filter(c => /^[a-zA-Z0-9]+$/.test(c));
        if (codes.length > 0) {
          const quotes = await fetchQuotesBatch(codes);
          if (quotes.length > 0) setLong2026Data(prev => processQuotes(quotes, prev, long2026));
        }
      }

      // 5. Fetch Short/Mid Quotes
      if (shortMid.length > 0) {
        const codes = shortMid.map(p => p.code).filter(c => /^[a-zA-Z0-9]+$/.test(c));
        if (codes.length > 0) {
          const quotes = await fetchQuotesBatch(codes);
          if (quotes.length > 0) setShortMidData(prev => processQuotes(quotes, prev, shortMid));
        }
      }
    };

    fetchQuotes();
    const interval = setInterval(fetchQuotes, 3000); // 3 seconds refresh
    return () => clearInterval(interval);
  }, [portfolio, sectors, candidates, long2026, shortMid, isLoaded]);

  const handleSearch = async (inputCode: string) => {
    if (!inputCode) return;
    setLoading(true);

    let code = inputCode.trim();
    let name = undefined;

    try {
      const { searchStocks } = await import('@/lib/stock');

      // If 6 digits, assume code and try to conform it
      if (/^\d{6}$/.test(code)) {
        // Try guessing prefix
        const tryCodes = ['sz' + code, 'sh' + code, 'bj' + code];
        for (const c of tryCodes) {
          const data = await fetchStockData(c);
          if (data && data.name) {
            code = c;
            name = data.name;
            break;
          }
        }
      } else if (/^[a-z]{2}\d{6}$/.test(code)) {
        // Full code provided
        const data = await fetchStockData(code);
        if (data) name = data.name;
      } else {
        // Likely a name search
        const results = await searchStocks(code);
        if (results.length > 0) {
          code = results[0].code;
          name = results[0].name;
        } else {
          // Try strict fetch as fallback if search failed but might be a valid code not indexed
          const data = await fetchStockData(code);
          if (data) name = data.name;
        }
      }
    } catch (e) {
      console.error('Name resolution failed', e);
    }

    setLoading(false);

    if (name) {
      if (viewMode === 'portfolio') addStock(code, name);
      else if (viewMode === 'market') addSector(code, name);
      else if (viewMode === 'long2026') addLong2026(code, name);
      else if (viewMode === 'shortMid') addShortMid(code, name);
      else addCandidate(code, name);
    } else {
      alert('未找到股票或代码无效 (例如: sh600519)');
    }
  };

  const getActiveFilterTags = () => {
    if (viewMode === 'portfolio') return filterTags;
    if (viewMode === 'market') return sectorFilterTags;
    if (viewMode === 'long2026') return longFilterTags;
    if (viewMode === 'shortMid') return shortMidFilterTags;
    return candidateFilterTags;
  };

  const activeFilterTags = getActiveFilterTags();

  return (
    <div className="container" style={{ display: 'flex', flexDirection: 'column', height: '100vh', padding: '16px', gap: '8px', maxWidth: '100%' }}>
      <Navbar activeTab={viewMode} onTabChange={setViewMode} />

      <SearchSection
        onSearch={handleSearch}
        loading={loading}
        placeholder={viewMode === 'market' ? "输入代码添加板块/ETF" : "输入代码添加股票"}
      />

      <SectorSlicer
        concepts={uniqueConcepts}
        industries={uniqueIndustries}
        selectedTag={activeFilterTags.includes('All') ? 'All' : activeFilterTags[0]}
        onSelectTag={(tag) => {
          const newTags = [tag];
          if (viewMode === 'portfolio') setFilterTags(newTags);
          else if (viewMode === 'market') setSectorFilterTags(newTags);
          else if (viewMode === 'long2026') setLongFilterTags(newTags);
          else if (viewMode === 'shortMid') setShortMidFilterTags(newTags);
          else setCandidateFilterTags(newTags);
        }}
      />

      <div className="main-content" style={{ display: 'flex', gap: '16px', flex: 1, minHeight: 0, overflow: 'hidden' }}>
        {/* Left Panel - 40% */}
        <div style={{ flex: '4 4 0%', display: 'flex', flexDirection: 'column', minWidth: 0 }}>
          {viewMode === 'portfolio' ? (
            <PortfolioPanel
              title="我的投资组合"
              data={stockData}
              configs={portfolio}
              onSelect={(stock) => setSelectedCode(stock.code)}
              selectedCode={selectedCode || undefined}
              filterTags={filterTags}
              onFilterChange={setFilterTags}
              onAddTag={addTag}
              onRemoveTag={removeTag}
              onRemoveTagGlobally={removeTagGlobally}
              onTogglePin={togglePin}
              onRemoveStock={removeStock}
            />
          ) : viewMode === 'market' ? (
            <PortfolioPanel
              title="行业板块"
              data={sectorData}
              configs={sectors}
              onSelect={(stock) => setSelectedCode(stock.code)}
              selectedCode={selectedCode || undefined}
              filterTags={sectorFilterTags}
              onFilterChange={setSectorFilterTags}
              onAddTag={addSectorTag}
              onRemoveTag={removeSectorTag}
              onRemoveTagGlobally={removeSectorTagGlobally}
              onTogglePin={toggleSectorPin}
              onRemoveStock={removeSector}
            />
          ) : viewMode === 'long2026' ? (
            <PortfolioPanel
              title="2026长线"
              data={long2026Data}
              configs={long2026}
              onSelect={(stock) => setSelectedCode(stock.code)}
              selectedCode={selectedCode || undefined}
              filterTags={longFilterTags}
              onFilterChange={setLongFilterTags}
              onAddTag={addLong2026Tag}
              onRemoveTag={removeLong2026Tag}
              onTogglePin={toggleLong2026Pin}
              onRemoveStock={removeLong2026}
            />
          ) : viewMode === 'shortMid' ? (
            <PortfolioPanel
              title="短中线"
              data={shortMidData}
              configs={shortMid}
              onSelect={(stock) => setSelectedCode(stock.code)}
              selectedCode={selectedCode || undefined}
              filterTags={shortMidFilterTags}
              onFilterChange={setShortMidFilterTags}
              onAddTag={addShortMidTag}
              onRemoveTag={removeShortMidTag}
              onTogglePin={toggleShortMidPin}
              onRemoveStock={removeShortMid}
            />
          ) : (
            <PortfolioPanel
              title="候选股池"
              data={candidateData}
              configs={candidates}
              onSelect={(stock) => setSelectedCode(stock.code)}
              selectedCode={selectedCode || undefined}
              filterTags={candidateFilterTags}
              onFilterChange={setCandidateFilterTags}
              onAddTag={addCandidateTag}
              onRemoveTag={removeCandidateTag}
              onRemoveTagGlobally={removeCandidateTagGlobally}
              onTogglePin={toggleCandidatePin}
              onRemoveStock={removeCandidate}
            />
          )}
        </div>

        {/* Right Panel - 60% */}
        <div style={{ flex: '6 6 0%', minWidth: 0 }}>
          <DetailPanel stock={selectedStock} onClose={() => setSelectedCode(null)} />
        </div>
      </div>
    </div>
  );
}
