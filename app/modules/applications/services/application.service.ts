import { apiClient } from "@/lib/api-client";

export type Application = {
  id: number;
  header: string;
  type: string;
  status: string;
  target: string;
  limit: string;
  reviewer: string;
};

export const applicationService = {
  getAll: () => apiClient.GET<Application[]>("/applications"),
  getById: (id: number) => apiClient.GET<Application>(`/applications/${id}`),
  create: (application: Omit<Application, "id">) =>
    apiClient.POST<Application, Omit<Application, "id">>("/applications", application),
  update: (id: number, application: Partial<Omit<Application, "id">>) =>
    apiClient.PATCH<Application, Partial<Omit<Application, "id">>>(`/applications/${id}`, application),
  delete: (id: number) => apiClient.DELETE<void>(`/applications/${id}`),
};
