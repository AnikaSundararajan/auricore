// src/services/api.ts

// const BASE_URL = "https://hs92pndibe.execute-api.us-east-2.amazonaws.com/prod";
// get from env
// const BASE_URL = process.env.API_BASE_URL;
import { API_BASE_URL } from "../config/constants";
import type { Business, User } from "../types";

const BASE_URL = API_BASE_URL;

async function handleResponse(res: Response) {
    const data = await res.json();
    if (!res.ok) throw new Error(data.detail || "API request failed");
    return data;
}

// -------------------------
// User APIs
// -------------------------

// 1. Create user (and optionally a new business if business_id is blank)
export async function createUser(
    userId: string,
    name: string,
    email: string,
    businessId: string = ""
) {
    const res = await fetch(`${BASE_URL}/user/create-user`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            user_id: userId,
            name: name,
            email: email,
            business_id: businessId,
        }),
    });

    return handleResponse(res);
}

// 2. Delete user
export async function deleteUser(userId: string) {
    const res = await fetch(`${BASE_URL}/user/delete-user`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ user_id: userId }),
    });

    return handleResponse(res);
}

// 3. Read user
export async function getUser(userId: string): Promise<User> {
    const res = await fetch(`${BASE_URL}/user/read-user?user_id=${userId}`);
    return handleResponse(res);
}

// 4. Get user with transactions
export async function getUserWithTransactions(userId: string) {
    const res = await fetch(`${BASE_URL}/user/${userId}/transactions`);
    return handleResponse(res);
}

// 5. Get all users (optional filters)
export async function getUsers(
    search?: string,
    isActive?: boolean,
    limit: number = 50,
    offset: number = 0
) {
    const params = new URLSearchParams({
        ...(search && { search }),
        ...(isActive !== undefined && { is_active: String(isActive) }),
        limit: String(limit),
        offset: String(offset),
    });

    const res = await fetch(`${BASE_URL}/user?${params}`);
    return handleResponse(res);
}

// -------------------------
// Business APIs
// -------------------------

// 6. Create a business
export async function createBusiness(adminId: string, busnName: string) {
    const res = await fetch(`${BASE_URL}/user/create-busn`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ admin: adminId, busn_name: busnName }),
    });

    return handleResponse(res);
}

// 7. Update a business
export async function updateBusiness(updateData: {
    business_id: string;
    user_id: string;
    busn_name?: string;
    employees?: string[];
    transactions?: string[];
    watching?: string[];
    admin?: string;
    busn_pin?: string;
}) {
    const res = await fetch(`${BASE_URL}/user/update-busn`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updateData),
    });

    return handleResponse(res);
}

// 8. Read business details
export async function getBusiness(businessId: string): Promise<Business> {
    const res = await fetch(
        `${BASE_URL}/user/read-business?business_id=${businessId}`
    );
    return handleResponse(res);
}
