import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../../api/mockClient';
import type { ProjectsResponse, ProjectResponse, ProjectStatus } from '../../../types/project';

// Query keys
export const projectKeys = {
  all: ['projects'] as const,
  lists: () => [...projectKeys.all, 'list'] as const,
  list: (filters: { status?: string }) => [...projectKeys.lists(), filters] as const,
  details: () => [...projectKeys.all, 'detail'] as const,
  detail: (id: string) => [...projectKeys.details(), id] as const,
  timeline: (id: string) => [...projectKeys.detail(id), 'timeline'] as const,
};

/**
 * Fetch all projects with optional status filter
 */
export function useProjects(status?: string) {
  return useQuery({
    queryKey: projectKeys.list({ status }),
    queryFn: async () => {
      const params = status ? { status } : undefined;
      const response = await api.get<ProjectsResponse>('/projects', { params });
      return response.data;
    },
  });
}

/**
 * Fetch a single project by ID
 */
export function useProject(id: string) {
  return useQuery({
    queryKey: projectKeys.detail(id),
    queryFn: async () => {
      const response = await api.get<ProjectResponse>(`/projects/${id}`);
      return response.data;
    },
    enabled: !!id,
  });
}

/**
 * Fetch project timeline
 */
export function useProjectTimeline(id: string) {
  return useQuery({
    queryKey: projectKeys.timeline(id),
    queryFn: async () => {
      const response = await api.get<{
        success: boolean;
        data: Array<{
          id: string;
          status: ProjectStatus;
          reason: string | null;
          sourceRole: string;
          timestamp: string;
          changedBy: { name: string; role: string };
        }>;
      }>(`/projects/${id}/timeline`);
      return response.data;
    },
    enabled: !!id,
  });
}

/**
 * Create a new project
 */
export function useCreateProject() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: {
      name: string;
      clientName: string;
      clientPhone: string;
      clientEmail?: string;
      clientAddress: string;
    }) => {
      const response = await api.post<{
        success: boolean;
        data: { id: string; projectNumber: string };
        message: string;
      }>('/projects', data);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: projectKeys.lists() });
    },
  });
}

/**
 * Update project status
 */
export function useUpdateProjectStatus(projectId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: { status: ProjectStatus; reason?: string }) => {
      const response = await api.post<{
        success: boolean;
        data: { id: string; currentStatus: ProjectStatus };
        message: string;
      }>(`/projects/${projectId}/status`, data);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: projectKeys.detail(projectId) });
      queryClient.invalidateQueries({ queryKey: projectKeys.lists() });
    },
  });
}
