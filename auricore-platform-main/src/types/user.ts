// Create types for user-related data structures
// Like account information
export type User = {
    id: string;
    email: string;
    name: string;
    business_id: string;
    created_at: string;
    updated_at: string;
    is_admin: boolean;
};

export type Business = {
    business_id: string;
    busn_name: string;
    busn_pin: string;
    admin: string; // User ID of the admin
    employees: string[]; // Array of User IDs
    transactions: string[]; // Array of Transaction IDs. imo you don't need this because it's a foreign key in the transaction table
    created_at: string;
    updated_at: string;
};
