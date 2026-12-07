import utils from './utils';
import { METHODS } from '../constants';
import type { NewRowInput } from '../../types';

export const projectsApi = {
    get_all: (search?: string) => {
        const params = search ? `?search=${encodeURIComponent(search)}` : '';
        return utils.request({
            url: `/projects${params}`,
            method: METHODS.GET,
            response_array: true,
        });
    },
    create: (payload: { name: string; description: string }) => {
        return utils.request({
            url: `/projects`,
            method: METHODS.POST,
            data: payload,
        });
    },
    get: (id: string | number, show_error = true) => {
        return utils.request({
            url: `/projects/${id}`,
            method: METHODS.GET,
            show_error,
        });
    },
    remove: (id: string | number) => {
        return utils.request({
            url: `/projects/${id}`,
            method: METHODS.DELETE,
        });
    },
    add_urls: (id: string | number, rows: NewRowInput[]) => {
        return utils.request({
            url: `/projects/${id}/urls`,
            method: METHODS.POST,
            data: { rows },
            show_error: false,
            response_array: true,
        });
    },
    delete_url: (id: string | number, urlId: number) => {
        return utils.request({
            url: `/projects/${id}/urls/${urlId}`,
            method: METHODS.DELETE,
        });
    },
    upload_sheet: (id: string | number, file: File) => {
        const form = new FormData();
        form.append('file', file);
        return utils.request({
            url: `/projects/${id}/upload`,
            method: METHODS.POST,
            data: form,
            show_error: false,
        });
    },
    start_scrape: (id: string | number) => {
        return utils.request({
            url: `/projects/${id}/scrape`,
            method: METHODS.POST,
        });
    },
    retry_failed: (id: string | number) => {
        return utils.request({
            url: `/projects/${id}/scrape/retry-failed`,
            method: METHODS.POST,
        });
    },
    get_scrape_state: (id: string | number) => {
        return utils.request({
            url: `/projects/${id}/scrape-runs/latest`,
            method: METHODS.GET,
            show_error: false,
        });
    },
    export_sheet: (id: string | number) => {
        return utils.request({
            url: `/projects/${id}/export`,
            method: METHODS.GET,
            responseType: 'blob',
            raw_response: true,
        });
    },
};
