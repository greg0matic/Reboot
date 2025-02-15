import { QueryClient } from "@tanstack/react-query";
import axios from 'axios';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      queryFn: async ({ queryKey }) => {
        try {
          const res = await api.get(queryKey[0] as string);
          return res.data;
        } catch (error: any) {
          throw new Error(error.response?.data?.message || 'Failed to fetch data');
        }
      },
      refetchInterval: false,
      refetchOnWindowFocus: false,
      staleTime: Infinity,
      retry: false,
    },
    mutations: {
      retry: false,
    }
  },
});

export const api = axios.create({
  baseURL: 'http://0.0.0.0:5000'
});