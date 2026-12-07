import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import debounce from "lodash/debounce";
import { projectsApi } from "../../utils/api_request/projects";
import { MAX_PROJECT_NAME_LENGTH, ROUTES, SEARCH_DEBOUNCE_MS } from "../../utils/constants";
import { errorMessage, todayInIndia } from "../../utils/helpers";
import type { Project } from "../../types";

const SEARCH_PARAM = "search";

const useProjects = () => {
    const navigate = useNavigate();

    const [projects, setProjects] = useState<Project[]>([]);
    // The search the shown list belongs to: null until the first load (skeleton); differing from
    // searchQuery means a refetch is in flight (small spinner, list stays visible)
    const [fetchedQuery, setFetchedQuery] = useState<string | null>(null);
    const [loadError, setLoadError] = useState("");
    const latestRequest = useRef(0);

    // Search: read from the URL on mount, debounced into searchQuery, mirrored back to the URL
    const [localSearch, setLocalSearch] = useState(() => new URLSearchParams(window.location.search).get(SEARCH_PARAM) || "");
    const [searchQuery, setSearchQuery] = useState(localSearch);

    const [isCreateOpen, setIsCreateOpen] = useState(false);
    const [newName, setNewName] = useState("");
    const [newDescription, setNewDescription] = useState("");
    const [isCreating, setIsCreating] = useState(false);

    const [deleteTarget, setDeleteTarget] = useState<Project | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);

    const today = useMemo(() => todayInIndia(), []);

    const debouncedSetSearch = useMemo(() => debounce((value: string) => setSearchQuery(value.trim()), SEARCH_DEBOUNCE_MS), []);

    useEffect(() => {
        debouncedSetSearch(localSearch);
        return () => debouncedSetSearch.cancel();
    }, [localSearch, debouncedSetSearch]);

    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        if (searchQuery) params.set(SEARCH_PARAM, searchQuery);
        else params.delete(SEARCH_PARAM);
        const query = params.toString();
        window.history.replaceState(null, "", `${window.location.pathname}${query ? `?${query}` : ""}`);
    }, [searchQuery]);

    // Fast typing can make responses arrive out of order; only the latest request may update the list.
    // State is set only in promise callbacks, never synchronously inside the effect.
    const fetchProjects = useCallback((search: string) => {
        const requestId = ++latestRequest.current;
        return projectsApi.get_all(search).then(
            (data: Project[]) => {
                if (requestId !== latestRequest.current) return;
                setProjects(data);
                setLoadError("");
                setFetchedQuery(search);
            },
            (error: unknown) => {
                if (requestId !== latestRequest.current) return;
                setLoadError(errorMessage(error, "Could not load projects."));
                setFetchedQuery(search);
            }
        );
    }, []);

    const isInitialLoading = fetchedQuery === null;
    const isRefetching = fetchedQuery !== null && fetchedQuery !== searchQuery;

    useEffect(() => {
        fetchProjects(searchQuery);
    }, [searchQuery, fetchProjects]);

    const openCreate = () => {
        setNewName("");
        setNewDescription("");
        setIsCreateOpen(true);
    };
    const closeCreate = () => {
        if (!isCreating) setIsCreateOpen(false);
    };

    const trimmedName = newName.trim();
    const canCreate = trimmedName.length > 0 && trimmedName.length <= MAX_PROJECT_NAME_LENGTH && !isCreating;

    const createProject = async () => {
        if (!canCreate) return;
        setIsCreating(true);
        try {
            const project: Project = await projectsApi.create({ name: trimmedName, description: newDescription.trim() });
            toast.success("Project created");
            setIsCreateOpen(false);
            navigate(ROUTES.PROJECT(project.id));
        } catch {
            // toast shown by the request wrapper
        } finally {
            setIsCreating(false);
        }
    };

    const confirmDelete = async () => {
        if (!deleteTarget) return;
        setIsDeleting(true);
        try {
            await projectsApi.remove(deleteTarget.id);
            setProjects((list) => list.filter((p) => p.id !== deleteTarget.id));
            toast.success("Project deleted");
            setDeleteTarget(null);
        } catch {
            // toast shown by the request wrapper
        } finally {
            setIsDeleting(false);
        }
    };

    return {
        projects,
        isInitialLoading,
        isRefetching,
        loadError,
        retryLoad: () => fetchProjects(searchQuery),
        localSearch,
        setLocalSearch,
        searchQuery,
        today,
        isCreateOpen,
        openCreate,
        closeCreate,
        newName,
        setNewName,
        newDescription,
        setNewDescription,
        isCreating,
        canCreate,
        createProject,
        deleteTarget,
        setDeleteTarget,
        isDeleting,
        confirmDelete,
    };
};

export default useProjects;
