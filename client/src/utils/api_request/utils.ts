import axios, { type AxiosRequestConfig, type AxiosResponse } from 'axios';
import toast from 'react-hot-toast';
import type { HttpMethod } from '../constants';

export interface RequestProps extends AxiosRequestConfig {
    show_error?: boolean;
    response_array?: boolean;
    raw_response?: boolean; // resolve with the whole axios response (needed to read download headers)
    base?: string;
    method?: HttpMethod;
}

// The error a failed request rejects with: the axios error plus a message fit to show the user
export type ApiError = Error & { user_message: string; status?: number };

// Errors of blob requests (downloads) arrive as a Blob; read the JSON {error} inside it
const readErrorMessage = async (data: unknown): Promise<string> => {
    let body: unknown = data;
    if (data instanceof Blob) {
        try {
            body = JSON.parse(await data.text());
        } catch {
            return '';
        }
    }
    if (body && typeof body === 'object') {
        const { error, message } = body as { error?: string; message?: string };
        return error || message || '';
    }
    return '';
};

const utils = {
    request: async ({
        show_error = true,
        response_array = false,
        raw_response = false,
        base = import.meta.env.VITE_API_URL || "http://localhost:8081/api",
        ...config
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- each API method decides its result shape
    }: RequestProps): Promise<any> => {
        try {
            const requestConfig: AxiosRequestConfig = base ? { ...config, baseURL: base } : config;
            const res: AxiosResponse = await axios(requestConfig);

            if (raw_response) return res;

            // If expecting a raw array format back directly
            if (response_array) return Array.isArray(res.data) ? res.data : [];

            return res.data || {};
        } catch (error) {
            console.error('API Error:', error);

            const isAxios = axios.isAxiosError(error);
            const message = (isAxios ? await readErrorMessage(error.response?.data) : '')
                || (isAxios && error.code === 'ERR_NETWORK' ? 'Can’t reach the server. It may be waking up, try again in a few seconds.' : '')
                || 'Something went wrong!';

            if (show_error) {
                toast.error(message);
            }

            const apiError = (error instanceof Error ? error : new Error(message)) as ApiError;
            apiError.user_message = message;
            apiError.status = isAxios ? error.response?.status : undefined;
            throw apiError;
        }
    }
};

export default utils;
