ALTER TABLE public.contracts
  ADD COLUMN IF NOT EXISTS resolution text,
  ADD COLUMN IF NOT EXISTS daily_repeats numeric,
  ADD COLUMN IF NOT EXISTS screens_count integer,
  ADD COLUMN IF NOT EXISTS discount_percent numeric,
  ADD COLUMN IF NOT EXISTS paid_amount numeric;

COMMENT ON COLUMN public.contracts.resolution IS 'دقة ومقاس العرض المختارة للإعلان';
COMMENT ON COLUMN public.contracts.daily_repeats IS 'التكرار اليومي للبث (ومضات/يوم)';
COMMENT ON COLUMN public.contracts.screens_count IS 'عدد الشاشات المختارة';
COMMENT ON COLUMN public.contracts.discount_percent IS 'نسبة الخصم المئوية';
COMMENT ON COLUMN public.contracts.paid_amount IS 'المبلغ المدفوع مقدماً';