import type { Condition } from "../config/constants";
import type { Product } from "./product";
import type { User } from "./user";

export type Transaction = TransactionCreate & {
    id: string; // tx_{string} where the total length is 40
};

export type TransactionCreate = {
    business_id: string;
    product_id: string;
    user_id: string;
    transaction_type: "sell" | "buy";
    price_amount: number;
    currency: string;
    transaction_timestamp: string; // ISO 8601 format
    buy_transaction_id?: string; // Optional, only for sell transactions
    notes?: string;
    condition: Condition;
    size?: string;
    color?: string;
    colorway?: string;
    box_papers?: boolean;
    dust_bag?: boolean;
};

export type TransactionWithUser = Transaction & {
    user: User;
};

// used in transaction dashboard.
export type TransactionCycle = {
    amountSold: number | null;
    amountBought: number;
    dateBought: string;
    dateSold: string | null;
    employee: string;
    product: Product | null;
} & TransactionWithUser;

export type TransactionCycleStrict = {
    amountSold: number;
    amountBought: number;
    dateBought: string;
    dateSold: string;
    employee: string;
    product: Product | null;
} & TransactionWithUser;
