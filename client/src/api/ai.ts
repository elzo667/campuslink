import { useMutation } from '@tanstack/react-query';
import { api } from '../lib/api';
import type { AiResponse } from '../types';

export const useAiSearch = () =>
  useMutation({
    mutationFn: async (question: string) => (await api.post<AiResponse>('/ai/search', { question })).data,
  });
