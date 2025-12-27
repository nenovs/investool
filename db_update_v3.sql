-- Create new tables for 2026 Long Term and Short/Mid Term channels
-- Structure identical to selfservice (Portfolio)
-- Safe for re-running (Idempotent)

-- 1. Table: long_term_2026
CREATE TABLE IF NOT EXISTS public.long_term_2026 (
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

-- 2. Table: short_mid_term
CREATE TABLE IF NOT EXISTS public.short_mid_term (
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

-- Enable RLS (Allow all for dev)
ALTER TABLE public.long_term_2026 ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.short_mid_term ENABLE ROW LEVEL SECURITY;

-- 3. DROP Policies if they exist (to avoid 42710 error)
DROP POLICY IF EXISTS "Enable all access for long_term_2026" ON public.long_term_2026;
DROP POLICY IF EXISTS "Enable all access for short_mid_term" ON public.short_mid_term;

-- 4. Re-create Policies
CREATE POLICY "Enable all access for long_term_2026" ON public.long_term_2026 FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Enable all access for short_mid_term" ON public.short_mid_term FOR ALL USING (true) WITH CHECK (true);

-- Seed Data: 2026 Long Term
INSERT INTO public.long_term_2026 (stock_code, stock_name, tags) VALUES
('sz300750', '宁德时代', '["2026长"]'),
('sz002594', '比亚迪', '["2026长"]'),
('sz300014', '亿纬锂能', '["2026长"]'),
('sz002460', '赣锋锂业', '["2026长"]'),
('sz002074', '国轩高科', '["2026长"]'),
('sh600522', '中天科技', '["2026长"]'),
('sz002709', '天赐材料', '["2026长"]'),
('sz002601', '龙伯集团', '["2026长"]'),
('sz002056', '横店东磁', '["2026长"]'),
('sh688819', '天能股份', '["2026长"]'),
('sz300432', '富临精工', '["2026长"]'),
('sz000009', '中国宝安', '["2026长"]'),
('sz301358', '湖南裕能', '["2026长"]'),
('sz300438', '鹏辉能源', '["2026长"]'),
('sz002312', '川发龙蟒', '["2026长"]'),
('sz002145', '钛能化学', '["2026长"]'),
('sz002139', '拓邦股份', '["2026长"]'),
('sh688063', '派能科技', '["2026长"]'),
('sz300068', '南都电源', '["2026长"]'),
('sh603906', '龙蟠科技', '["2026长"]'),
('sh601222', '林洋能源', '["2026长"]'),
('sz300769', '德方纳米', '["2026长"]'),
('sh601311', '骆驼股份', '["2026长"]'),
('sz002125', '湘潭电化', '["2026长"]')
ON CONFLICT (stock_code) DO NOTHING;

-- Seed Data: Short/Mid Term
INSERT INTO public.short_mid_term (stock_code, stock_name, tags) VALUES
('sh600522', '中天科技', '["短中仓"]'),
('sz002624', '完美世界', '["短中仓"]'),
('sz000952', '广济药业', '["短中仓"]'),
('sz002681', '奋达科技', '["短中仓"]'),
('sz002080', '中材科技', '["短中仓"]'),
('sz002558', '巨人网络', '["短中仓"]'),
('sh603232', '格尔软件', '["短中仓"]'),
('sz001309', '德明利', '["短中仓"]'),
('sh600580', '卧龙电驱', '["短中仓"]'),
('sh601689', '拓普集团', '["短中仓"]'),
('sz002886', '沃特股份', '["短中仓"]'),
('sz000070', '特发信息', '["短中仓"]'),
('sz002796', '世嘉科技', '["短中仓"]'),
('sh603052', '可川科技', '["短中仓"]'),
('sz002475', '立讯精密', '["短中仓"]'),
('sh600877', '电科芯片', '["短中仓"]'),
('sz002420', '毅昌科技', '["短中仓"]')
ON CONFLICT (stock_code) DO NOTHING;
