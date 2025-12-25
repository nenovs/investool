-- Create tables for InvesTool

-- 1. Main Stock Tables (Selfservice, Candidate, Sector)
-- Shared structure for all stock lists to simplify management

-- Table: selfservice (My Portfolio)
CREATE TABLE IF NOT EXISTS public.selfservice (
    id SERIAL PRIMARY KEY,
    stock_code VARCHAR(20) NOT NULL UNIQUE,
    stock_name VARCHAR(50) NOT NULL,
    tags JSONB DEFAULT '[]'::JSONB, -- Array of strings e.g., ["持有", "上升中"]
    industry VARCHAR(50), 
    hot_concepts JSONB DEFAULT '[]'::JSONB, -- Array of strings e.g., ["海自贸区", "光子芯片"]
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    is_pinned_top BOOLEAN DEFAULT FALSE,
    is_pinned_bottom BOOLEAN DEFAULT FALSE,
    notes TEXT
);

-- Table: candidatelist (Candidate Pool)
CREATE TABLE IF NOT EXISTS public.candidatelist (
    id SERIAL PRIMARY KEY,
    stock_code VARCHAR(20) NOT NULL UNIQUE,
    stock_name VARCHAR(50) NOT NULL,
    tags JSONB DEFAULT '[]'::JSONB,
    industry VARCHAR(50),
    hot_concepts JSONB DEFAULT '[]'::JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    is_pinned_top BOOLEAN DEFAULT FALSE,
    is_pinned_bottom BOOLEAN DEFAULT FALSE,
    notes TEXT
);

-- Table: sectorperform (Sector Performance)
CREATE TABLE IF NOT EXISTS public.sectorperform (
    id SERIAL PRIMARY KEY,
    stock_code VARCHAR(20) NOT NULL UNIQUE, -- Can be ETF code or Sector ID
    stock_name VARCHAR(50) NOT NULL,
    tags JSONB DEFAULT '[]'::JSONB,
    industry VARCHAR(50),
    hot_concepts JSONB DEFAULT '[]'::JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    is_pinned_top BOOLEAN DEFAULT FALSE,
    is_pinned_bottom BOOLEAN DEFAULT FALSE,
    notes TEXT
);

-- 2. T-1 History Data (Daily Snapshots)
-- Stores daily snapshots for T-1 analysis.
-- Retention Policy: Keep max 90 days (managed by logic/cron, but efficient structure here).

CREATE TABLE IF NOT EXISTS public.stock_history_t1 (
    id BIGSERIAL PRIMARY KEY,
    stock_code VARCHAR(20) NOT NULL,
    stock_name VARCHAR(50), -- Optional redundancy for easier querying
    date DATE NOT NULL,
    price NUMERIC(10, 2),
    volume NUMERIC(15, 2),
    change_percent NUMERIC(5, 2),
    
    -- Sentiment Analysis Snapshots
    sentiment_short NUMERIC(5, 2), -- e.g., 80.00
    sentiment_mid NUMERIC(5, 2),
    sentiment_long NUMERIC(5, 2),
    sentiment_short_status VARCHAR(10), -- 'red', 'green', 'grey'
    sentiment_mid_status VARCHAR(10),
    sentiment_long_status VARCHAR(10),
    
    tags_snapshot JSONB, -- Snapshot of tags at that time
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    
    UNIQUE(stock_code, date) -- Prevent duplicate entries for the same day
);

-- Index for faster querying by date and code
CREATE INDEX IF NOT EXISTS idx_history_date ON public.stock_history_t1 (date);
CREATE INDEX IF NOT EXISTS idx_history_code ON public.stock_history_t1 (stock_code);


-- 3. Tracking Events (Buried Points)
-- Stores user interaction events for analysis.

CREATE TABLE IF NOT EXISTS public.tracking_events (
    id BIGSERIAL PRIMARY KEY,
    event_name VARCHAR(50) NOT NULL, -- e.g., 'click_stock', 'filter_sector'
    page_url VARCHAR(255),
    element_id VARCHAR(50),
    event_data JSONB DEFAULT '{}'::JSONB, -- Extra data: { stock_code: 'sh600519', value: 21.54 }
    user_id VARCHAR(50), -- Optional: if auth is added later
    session_id VARCHAR(50),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 4. Enable Row Level Security (RLS)
-- For now, we allow public read/write access since this is a private tool/demo.
-- In production, strict policies should be applied.

ALTER TABLE public.selfservice ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.candidatelist ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sectorperform ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stock_history_t1 ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tracking_events ENABLE ROW LEVEL SECURITY;

-- Policy: Allow ALL access for now (Development Mode)
CREATE POLICY "Enable all access for selfservice" ON public.selfservice FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Enable all access for candidatelist" ON public.candidatelist FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Enable all access for sectorperform" ON public.sectorperform FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Enable all access for stock_history_t1" ON public.stock_history_t1 FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Enable all access for tracking_events" ON public.tracking_events FOR ALL USING (true) WITH CHECK (true);
