CREATE TABLE public.accounts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  account_no text NOT NULL,
  reserved boolean NOT NULL DEFAULT true,
  client_name text,
  client_manager text,
  client_address text,
  whatsapp text,
  phone text,
  mobile text,
  email text,
  notify_numbers text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, account_no)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.accounts TO authenticated;
GRANT ALL ON public.accounts TO service_role;
ALTER TABLE public.accounts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "accounts_own" ON public.accounts FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE TRIGGER update_accounts_updated_at BEFORE UPDATE ON public.accounts FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TABLE public.ledger_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  account_no text NOT NULL,
  contract_id uuid REFERENCES public.contracts(id) ON DELETE CASCADE,
  entry_date date NOT NULL DEFAULT current_date,
  description text NOT NULL DEFAULT '',
  debit numeric NOT NULL DEFAULT 0,
  credit numeric NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.ledger_entries TO authenticated;
GRANT ALL ON public.ledger_entries TO service_role;
ALTER TABLE public.ledger_entries ENABLE ROW LEVEL SECURITY;
CREATE POLICY "ledger_own" ON public.ledger_entries FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE TRIGGER update_ledger_updated_at BEFORE UPDATE ON public.ledger_entries FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE INDEX ledger_account_idx ON public.ledger_entries (user_id, account_no);

ALTER TABLE public.contracts
  ADD COLUMN account_no text,
  ADD COLUMN slot_no integer,
  ADD COLUMN confirmed_at timestamptz;

CREATE INDEX contracts_account_idx ON public.contracts (user_id, account_no);
CREATE UNIQUE INDEX contracts_account_slot_uidx ON public.contracts (user_id, account_no, slot_no) WHERE account_no IS NOT NULL AND slot_no IS NOT NULL;