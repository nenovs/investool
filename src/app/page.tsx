'use client';

import { useState, useEffect, useMemo, useRef } from 'react';
import Navbar from '@/components/Navbar';
import SearchSection from '@/components/SearchSection';
import PortfolioPanel from '@/components/PortfolioPanel';
import DetailPanel from '@/components/DetailPanel';
import { usePortfolio, UserStockConfig } from '@/hooks/usePortfolio';
import { fetchStockData, fetchQuotesBatch, fetchStockHistory, StockData } from '@/lib/stock';

// Sector Configuration (Mapping to ETFs for real-time data)
const SECTOR_CONFIG = [
  { code: 'sz159732', name: '消费电子', originalCode: '01801085' },
  { code: 'sz159755', name: '电池', originalCode: '01801737' },
  { code: 'sh512480', name: '半导体', originalCode: '01801081' },
  { code: 'sh516870', name: '汽车零部件', originalCode: '01801093' },
  { code: 'sz159755', name: '固态电池', originalCode: '01801737' }, // Proxy using Battery ETF
  { code: 'sz159869', name: '游戏传媒', originalCode: '01801764' },
  { code: 'sh512660', name: '军工', originalCode: '01801089' },
  { code: 'sh512690', name: '酒类', originalCode: '01801090' },
];

export default function Home() {
  const { portfolio, addStock, removeStock, updateStock, addTag, removeTag, togglePin, isLoaded } = usePortfolio();

  // View State
  const [viewMode, setViewMode] = useState<'portfolio' | 'market'>('portfolio');

  // Data State
  const [stockData, setStockData] = useState<StockData[]>([]); // Portfolio Data
  const [sectorData, setSectorData] = useState<StockData[]>([]); // Sector Data

  const [loading, setLoading] = useState(false);
  const [selectedCode, setSelectedCode] = useState<string | null>(null);
  const [filterTag, setFilterTag] = useState<string>('All');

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
  const currentData = viewMode === 'portfolio' ? stockData : sectorData;
  const selectedStock = useMemo(() =>
    currentData.find(s => s.code === selectedCode) || null,
    [currentData, selectedCode]);

  // Fetch History (Once per portfolio change)
  useEffect(() => {
    if (!isLoaded || portfolio.length === 0) return;

    const loadHistory = async () => {
      const codesWithoutHistory = portfolio.filter(p => !historyCache.current[p.code]);

      for (const p of codesWithoutHistory) {
        fetchStockHistory(p.code).then(history => {
          if (history.length > 0) {
            historyCache.current[p.code] = history;
            // Trigger update to show history immediately if quote exists
            setStockData(prev => prev.map(s => {
              if (s.code === p.code) {
                return { ...s, history };
              }
              return s;
            }));
          }
        });
      }
    };

    loadHistory();
  }, [portfolio, isLoaded]);

  // Fetch Quotes Loop (Batch)
  useEffect(() => {
    if (!isLoaded) return;

    const fetchQuotes = async () => {
      // 1. Fetch Portfolio Quotes
      if (portfolio.length > 0) {
        const codes = portfolio.map(p => p.code);
        const quotes = await fetchQuotesBatch(codes);

        if (quotes.length > 0) {
          setStockData(prev => {
            const currentMap = new Map(prev.map(s => [s.code, s]));
            const newData = quotes.map(quote => {
              const existing = currentMap.get(quote.code);
              let history = historyCache.current[quote.code] || existing?.history || [];

              if (history.length > 0) {
                // Update history logic (same as before)
                const lastHistoryDate = history[history.length - 1].date;
                history = [...history];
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
              return { ...quote, history };
            });

            // Merge logic
            const newMap = new Map(newData.map(s => [s.code, s]));
            return portfolio.map(p => newMap.get(p.code) || currentMap.get(p.code) || null).filter((s): s is StockData => s !== null);
          });
        }
      }

      // 2. Fetch Sector Quotes
      const sectorCodes = SECTOR_CONFIG.map(s => s.code);
      const sectorQuotes = await fetchQuotesBatch(sectorCodes);

      if (sectorQuotes.length > 0) {
        // Map ETF data to Sector display names
        const mappedSectors = sectorQuotes.map(quote => {
          const config = SECTOR_CONFIG.find(c => c.code === quote.code);
          return {
            ...quote,
            name: config ? config.name : quote.name, // Override name
            industry: '行业板块', // Override industry
            // Generate mock history if needed, or use same cache logic
          };
        });

        // For sectors, we also want history for charts
        // We can reuse historyCache or just fetch on demand. For simplicity, let's try to fetch history for them too.
        // But to avoid too many requests, maybe only fetch history when selected? 
        // The user wants "real-time data, history stable".
        // Let's just set the data for now.
        setSectorData(mappedSectors);
      }
    };

    fetchQuotes();
    const interval = setInterval(fetchQuotes, 3000); // 3 seconds refresh
    return () => clearInterval(interval);
  }, [portfolio, isLoaded]);

  // Load Sector History (Lazy load or on mount)
  useEffect(() => {
    // Simple loop to fetch history for sectors once
    SECTOR_CONFIG.forEach(async (sector) => {
      if (!historyCache.current[sector.code]) {
        const history = await fetchStockHistory(sector.code);
        if (history.length > 0) {
          historyCache.current[sector.code] = history;
        }
      }
    });
  }, []);

  // Attach history to sector data before rendering
  const sectorDataWithHistory = useMemo(() => {
    return sectorData.map(s => ({
      ...s,
      history: historyCache.current[s.code] || s.history || []
    }));
  }, [sectorData]);

  const handleSearch = async (code: string) => {
    if (viewMode === 'market') {
      alert('板块行情模式下暂不支持搜索添加');
      return;
    }
    setLoading(true);
    const data = await fetchStockData(code);
    setLoading(false);

    if (data) {
      addStock(code);
    } else {
      alert('未找到股票或代码无效 (例如: sh600519)');
    }
  };

  // Generate configs for sectors to make them compatible with PortfolioPanel
  const sectorConfigs: UserStockConfig[] = useMemo(() => {
    return SECTOR_CONFIG.map(s => ({
      code: s.code,
      tags: ['板块'],
      pinStatus: null
    }));
  }, []);

  return (
    <div className="container">
      <Navbar activeTab={viewMode} onTabChange={setViewMode} />

      <SearchSection onSearch={handleSearch} loading={loading} />

      <div className="main-content">
        {viewMode === 'portfolio' ? (
          <PortfolioPanel
            data={stockData}
            configs={portfolio}
            onSelect={(stock) => setSelectedCode(stock.code)}
            selectedCode={selectedCode || undefined}
            filterTag={filterTag}
            setFilterTag={setFilterTag}
            onAddTag={addTag}
            onRemoveTag={removeTag}
            onTogglePin={togglePin}
          />
        ) : (
          <PortfolioPanel
            data={sectorDataWithHistory}
            configs={sectorConfigs}
            onSelect={(stock) => setSelectedCode(stock.code)}
            selectedCode={selectedCode || undefined}
            filterTag="All" // Force All for sectors
            setFilterTag={() => { }} // Disable filter switching for now
            onAddTag={() => { }} // Disable adding tags
            onRemoveTag={() => { }} // Disable removing tags
            onTogglePin={() => { }} // Disable pinning for sectors (or implement local state if needed)
          />
        )}

        <DetailPanel stock={selectedStock} onClose={() => setSelectedCode(null)} />
      </div>
    </div>
  );
}
