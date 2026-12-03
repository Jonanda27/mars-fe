import api from './api';

export interface NewsRecord {
  id: number;
  title: string;
  category: string;
  published_date: string;
  summary: string;
  content: string;
  image_url: string;
  read_time: string;
  author: string;
  is_published: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface NewsPayload {
  title: string;
  category: string;
  published_date: string;
  summary: string;
  content: string;
  image_url?: string;
  read_time?: string;
  author?: string;
  is_published?: boolean;
  news_image?: File | null;
}

const buildNewsRequestBody = (payload: NewsPayload): FormData | Record<string, any> => {
  if (payload.news_image) {
    const fd = new FormData();
    fd.append('title', payload.title);
    fd.append('category', payload.category);
    fd.append('published_date', payload.published_date);
    fd.append('summary', payload.summary);
    fd.append('content', payload.content);
    fd.append('read_time', payload.read_time || '3 min read');
    fd.append('author', payload.author || 'Tim Humas Dishub Mimika');
    fd.append('is_published', String(payload.is_published ?? true));
    if (payload.image_url) fd.append('image_url', payload.image_url);
    fd.append('news_image', payload.news_image);
    return fd;
  }
  const { news_image, ...jsonPayload } = payload;
  return jsonPayload;
};

export const newsService = {
  getPublishedNews: async (): Promise<NewsRecord[]> => {
    const res = await api.get('/news');
    return res.data?.data || [];
  },

  getAllNewsAdmin: async (): Promise<NewsRecord[]> => {
    const res = await api.get('/news/admin');
    return res.data?.data || [];
  },

  createNews: async (payload: NewsPayload): Promise<NewsRecord> => {
    const body = buildNewsRequestBody(payload);
    const headers = body instanceof FormData ? { 'Content-Type': 'multipart/form-data' } : undefined;
    const res = await api.post('/news', body, { headers });
    return res.data.data;
  },

  updateNews: async (id: number, payload: NewsPayload): Promise<NewsRecord> => {
    const body = buildNewsRequestBody(payload);
    const headers = body instanceof FormData ? { 'Content-Type': 'multipart/form-data' } : undefined;
    const res = await api.put(`/news/${id}`, body, { headers });
    return res.data.data;
  },

  deleteNews: async (id: number): Promise<void> => {
    await api.delete(`/news/${id}`);
  },
};
