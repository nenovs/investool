'use client';

import { useState, useEffect, useMemo, useRef } from 'react';
import Navbar from '@/components/Navbar';
import SearchSection from '@/components/SearchSection';
import PortfolioPanel from '@/components/PortfolioPanel';
import DetailPanel from '@/components/DetailPanel';
import { usePortfolio } from '@/hooks/usePortfolio';
import { fetchStockData, fetchQuotesBatch, fetchStockHistory, StockData } from '@/lib/stock';

export default function Home() {
  const { portfolio, addStock, removeStock, updateStock, addTag, removeTag, togglePin, isLoaded } = usePortfolio();
  const [stockData, setStockData] = useState<StockData[]>([]);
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

  // Derive selected stock from stockData
  const selectedStock = useMemo(() =>
    stockData.find(s => s.code === selectedCode) || null,
    [stockData, selectedCode]);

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
    if (!isLoaded || portfolio.length === 0) return;

    const fetchQuotes = async () => {
      const codes = portfolio.map(p => p.code);
      const quotes = await fetchQuotesBatch(codes);

      if (quotes.length > 0) {
        setStockData(prev => {
          // Create a map of current data for easy lookup
          const currentMap = new Map(prev.map(s => [s.code, s]));

          // Merge new quotes with existing data (especially history)
          const newData = quotes.map(quote => {
            const existing = currentMap.get(quote.code);
            let history = historyCache.current[quote.code] || existing?.history || [];

            // Update latest history point with real-time data
            if (history.length > 0) {
              const lastHistoryDate = history[history.length - 1].date;
              // Create a copy to avoid mutating ref directly in render path (though this is in setState)
              history = [...history];

              if (lastHistoryDate !== quote.date && quote.date) {
                history.push({
                  date: quote.date,
                  price: quote.price,
                  volume: quote.volume
                });
              } else if (lastHistoryDate === quote.date) {
                history[history.length - 1] = {
                  date: quote.date,
                  price: quote.price,
                  volume: quote.volume
                };
              }
              // Update cache
              historyCache.current[quote.code] = history;
            } else if (quote.date) {
              // Initialize history if empty
              history = [{
                date: quote.date,
                price: quote.price,
                volume: quote.volume
              }];
              historyCache.current[quote.code] = history;
            }

            return { ...quote, history };
          });

          // Keep stocks that might have failed this specific batch request (if any), 
          // though fetchQuotesBatch currently returns only successful ones.
          // To prevent flickering, we should merge with previous data if a stock is missing in new batch?
          // But fetchQuotesBatch returns all or nothing usually for the batch unless partial failure.
          // Let's just use the new data for now, but if we wanted to be safer we could merge.

          // Better approach: Update only the ones we got, keep others as stale
          const newMap = new Map(newData.map(s => [s.code, s]));
          const merged = portfolio.map(p => {
            return newMap.get(p.code) || currentMap.get(p.code) || null;
          }).filter((s): s is StockData => s !== null);

          return merged;
        });
      }
    };

    fetchQuotes();
    const interval = setInterval(fetchQuotes, 3000); // 3 seconds refresh
    return () => clearInterval(interval);
  }, [portfolio, isLoaded]);

  const handleSearch = async (code: string) => {
    setLoading(true);
    const data = await fetchStockData(code);
    setLoading(false);

    if (data) {
      addStock(code);
    } else {
      alert('未找到股票或代码无效 (例如: sh600519)');
    }
  };

  return (
    <div className="container">
      <Navbar />

      <SearchSection onSearch={handleSearch} loading={loading} />

      <div className="main-content">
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

        <DetailPanel stock={selectedStock} onClose={() => setSelectedCode(null)} />
      </div>
    </div>
  );
}
