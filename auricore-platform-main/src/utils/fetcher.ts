import axios from "axios";
import useSWR, { type SWRConfiguration } from "swr";
import { API_BASE_URL } from "../config/constants";

const fetcher = (url: string, base_url = API_BASE_URL) =>
    axios
        .get(base_url + url, {
            headers: {
                Accept: "application/json",
                "Content-Type": "application/json",
            },
        })
        .then((res) => res.data);

export const useFetch = <T>(
    url: string | null,
    config?: SWRConfiguration,
    base_url?: string
) => {
    return useSWR<T>(url, (url: string) => fetcher(url, base_url), config);
};
