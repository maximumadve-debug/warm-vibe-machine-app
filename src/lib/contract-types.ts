export type Installment = { amount: string; words: string; due: string };

export type ContractForm = {
  contract_no: string;
  contract_date: string;
  client_no: string;
  client_name: string;
  client_manager: string;
  client_address: string;
  ad_type: string;
  product_type: string;
  product_name: string;
  ad_duration: string;
  screen: string;
  resolution: string;
  days_count: string;
  bulletins_count: string;
  seconds_count: string;
  daily_repeats: string;
  screens_count: string;
  broadcast_start: string;
  broadcast_end: string;
  ad_value: string;
  unit_price: string;
  value_seconds: string;
  discount_percent: string;
  paid_amount: string;
  value_in_words: string;
  installments: Installment[];
  payment_method: string;
  signed: boolean;
};

export const emptyInstallments: Installment[] = [
  { amount: "", words: "", due: "" },
  { amount: "", words: "", due: "" },
  { amount: "", words: "", due: "" },
];

export const emptyContract: ContractForm = {
  contract_no: "",
  contract_date: "",
  client_no: "",
  client_name: "",
  client_manager: "",
  client_address: "",
  ad_type: "",
  product_type: "",
  product_name: "",
  ad_duration: "",
  screen: "",
  resolution: "",
  days_count: "",
  bulletins_count: "",
  seconds_count: "",
  daily_repeats: "120",
  screens_count: "1",
  broadcast_start: "",
  broadcast_end: "",
  ad_value: "",
  unit_price: "",
  value_seconds: "",
  discount_percent: "",
  paid_amount: "",
  value_in_words: "",
  installments: emptyInstallments,
  payment_method: "كريمي",
  signed: false,
};

export const num = (v: string) => (v.trim() === "" ? null : Number(v));
export const str = (v: string) => (v.trim() === "" ? null : v.trim());
