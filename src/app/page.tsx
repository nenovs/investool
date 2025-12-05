'use client';

import { useState, useEffect, useMemo, useRef } from 'react';
import Navbar from '@/components/Navbar';
import SearchSection from '@/components/SearchSection';
import PortfolioPanel from '@/components/PortfolioPanel';
import DetailPanel from '@/components/DetailPanel';
import { usePortfolio, UserStockConfig } from '@/hooks/usePortfolio';
import { fetchStockData, fetchQuotesBatch, fetchStockHistory, StockData } from '@/lib/stock';

export default function Home() {
  const {
    portfolio, addStock, removeStock, updateStock, addTag, removeTag, togglePin,
    sectors, addSector, removeSector, updateSector, addSectorTag, removeSectorTag, toggleSectorPin,
    isLoaded
  } = usePortfolio();

  // View State
  const [viewMode, setViewMode] = useState<'portfolio' | 'market'>('portfolio');

  // Data State
  const [stockData, setStockData] = useState<StockData[]>([]); // Portfolio Data
  const [sectorData, setSectorData] = useState<StockData[]>([]); // Sector Data

  const [loading, setLoading] = useState(false);
  const [selectedCode, setSelectedCode] = useState<string | null>(null);
  const [filterTag, setFilterTag] = useState<string>('All');
  const [sectorFilterTag, setSectorFilterTag] = useState<string>('All');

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
    if (!isLoaded) return;

    const loadHistory = async (list: UserStockConfig[], setList: React.Dispatch<React.SetStateAction<StockData[]>>) => {
      const codesWithoutHistory = list.filter(p => !historyCache.current[p.code]);

      for (const p of codesWithoutHistory) {
        fetchStockHistory(p.code).then(history => {
          if (history.length > 0) {
            historyCache.current[p.code] = history;
            // Trigger update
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

    if (viewMode === 'portfolio') {
      loadHistory(portfolio, setStockData);
    } else {
      loadHistory(sectors, setSectorData);
    }
  }, [portfolio, sectors, isLoaded, viewMode]);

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
        const codes = portfolio.map(p => p.code);
        const quotes = await fetchQuotesBatch(codes);
        if (quotes.length > 0) {
          setStockData(prev => processQuotes(quotes, prev, portfolio));
        }
      }

      // 2. Fetch Sector Quotes
      if (sectors.length > 0) {
        const codes = sectors.map(p => p.code);
        const quotes = await fetchQuotesBatch(codes);
        if (quotes.length > 0) {
          setSectorData(prev => processQuotes(quotes, prev, sectors, true));
        }
      }
    };

    fetchQuotes();
    const interval = setInterval(fetchQuotes, 3000); // 3 seconds refresh
    return () => clearInterval(interval);
  }, [portfolio, sectors, isLoaded]);

  const handleSearch = async (code: string) => {
    setLoading(true);
    const data = await fetchStockData(code);
    setLoading(false);

    if (data) {
      if (viewMode === 'portfolio') {
        addStock(code);
      } else {
        addSector(code);
      }
    } else {
      alert('未找到股票或代码无效 (例如: sh600519)');
    }
  };

  return (
    <div className="container">
      <Navbar activeTab={viewMode} onTabChange={setViewMode} />

      <SearchSection
        onSearch={handleSearch}
        loading={loading}
        placeholder={viewMode === 'market' ? "输入代码添加板块/ETF (如 sz159732)" : "输入代码添加股票 (如 sh600519)"}
      />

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
            onRemoveStock={removeStock}
          />
        ) : (
          <PortfolioPanel
            data={sectorData}
            configs={sectors}
            onSelect={(stock) => setSelectedCode(stock.code)}
            selectedCode={selectedCode || undefined}
            filterTag={sectorFilterTag}
            setFilterTag={setSectorFilterTag}
            onAddTag={addSectorTag}
            onRemoveTag={removeSectorTag}
            onTogglePin={toggleSectorPin}
            onRemoveStock={removeSector}
          />
        )}

        <DetailPanel stock={selectedStock} onClose={() => setSelectedCode(null)} />
      </div>
    </div>
  );
}
