'use client';

import { useState, useEffect, useMemo } from 'react';
import Navbar from '@/components/Navbar';
import SearchSection from '@/components/SearchSection';
import PortfolioPanel from '@/components/PortfolioPanel';
import DetailPanel from '@/components/DetailPanel';
import { usePortfolio } from '@/hooks/usePortfolio';
import { fetchStockData, StockData } from '@/lib/stock';

export default function Home() {
  const { portfolio, addStock, removeStock, updateStock, addTag, removeTag, isLoaded } = usePortfolio();
  const [stockData, setStockData] = useState<StockData[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedCode, setSelectedCode] = useState<string | null>(null);
  const [filterTag, setFilterTag] = useState<string>('All');

  // Derive selected stock from stockData
  const selectedStock = useMemo(() =>
    stockData.find(s => s.code === selectedCode) || null,
    [stockData, selectedCode]);

  // Fetch data loop
  useEffect(() => {
    if (!isLoaded || portfolio.length === 0) return;

    const fetchData = async () => {
      const promises = portfolio.map(p => fetchStockData(p.code));
      const results = await Promise.all(promises);
      const validData = results.filter((d): d is StockData => d !== null);
      setStockData(validData);
    };

    fetchData();
    const interval = setInterval(fetchData, 3000); // 3 seconds refresh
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
        />

        <DetailPanel stock={selectedStock} />
      </div>
    </div>
  );
}
