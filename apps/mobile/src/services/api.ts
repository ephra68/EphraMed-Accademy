import axios, { AxiosInstance, AxiosError } from 'axios';
import * as SecureStore from 'expo-secure-store';

const API_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:4000';

class ApiService {
  private client: AxiosInstance;

  constructor() {
    this.client = axios.create({
      baseURL: API_URL,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // Request interceptor to add auth token
    this.client.interceptors.request.use(
      async (config) => {
        const token = await SecureStore.getItemAsync('accessToken');
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
      },
      (error) => Promise.reject(error)
    );

    // Response interceptor to handle token refresh
    this.client.interceptors.response.use(
      (response) => response,
      async (error: AxiosError) => {
        const originalRequest = error.config;

        if (error.response?.status === 401 && originalRequest && !originalRequest._retry) {
          originalRequest._retry = true;

          try {
            const refreshToken = await SecureStore.getItemAsync('refreshToken');
            if (!refreshToken) {
              throw new Error('No refresh token');
            }

            const response = await axios.post(`${API_URL}/auth/refresh`, {
              refreshToken,
            });

            const { accessToken, refreshToken: newRefreshToken } = response.data;
            
            await SecureStore.setItemAsync('accessToken', accessToken);
            await SecureStore.setItemAsync('refreshToken', newRefreshToken);

            originalRequest.headers.Authorization = `Bearer ${accessToken}`;
            return this.client(originalRequest);
          } catch (refreshError) {
            await SecureStore.deleteItemAsync('accessToken');
            await SecureStore.deleteItemAsync('refreshToken');
            throw refreshError;
          }
        }

        return Promise.reject(error);
      }
    );
  }

  // Auth endpoints
  async login(email: string, password: string) {
    const response = await this.client.post('/auth/login', { email, password });
    return response.data;
  }

  async register(email: string, password: string, role: string = 'student') {
    const response = await this.client.post('/auth/register', { email, password, role });
    return response.data;
  }

  async refreshToken(refreshToken: string) {
    const response = await this.client.post('/auth/refresh', { refreshToken });
    return response.data;
  }

  async getMe() {
    const response = await this.client.get('/auth/me');
    return response.data;
  }

  // Course endpoints
  async getCourses() {
    const response = await this.client.get('/courses');
    return response.data;
  }

  async getCourse(id: string) {
    const response = await this.client.get(`/courses/${id}`);
    return response.data;
  }

  async createCourse(data: { title: string; description: string; createdById: string }) {
    const response = await this.client.post('/courses', data);
    return response.data;
  }

  async updateCourse(id: string, data: { title?: string; description?: string }) {
    const response = await this.client.put(`/courses/${id}`, data);
    return response.data;
  }

  async deleteCourse(id: string) {
    const response = await this.client.delete(`/courses/${id}`);
    return response.data;
  }

  async uploadCoursePDF(courseData: {
    title: string;
    description: string;
    createdById: string;
    pdfData: string;
    pdfFileName: string;
  }) {
    const response = await this.client.post('/upload', courseData);
    return response.data;
  }

  // Quiz endpoints
  async getQuizzes(courseId?: string) {
    const params = courseId ? { courseId } : {};
    const response = await this.client.get('/quizzes', { params });
    return response.data;
  }

  async getQuiz(id: string) {
    const response = await this.client.get(`/quizzes/${id}`);
    return response.data;
  }

  async createQuiz(data: {
    courseId: string;
    title: string;
    description: string;
    durationSeconds: number;
    level: string;
    questions: any[];
  }) {
    const response = await this.client.post('/quizzes', data);
    return response.data;
  }

  async submitQuiz(quizId: string, answers: any[]) {
    const response = await this.client.post(`/quizzes/${quizId}/submit`, { answers });
    return response.data;
  }

  async getQuizResults(userId?: string) {
    const params = userId ? { userId } : {};
    const response = await this.client.get('/quizzes/results', { params });
    return response.data;
  }

  // AI Chat endpoints
  async sendChatMessage(message: string, courseId?: string) {
    const response = await this.client.post('/ai/chat', { message, courseId });
    return response.data;
  }

  async getChatHistory(courseId?: string) {
    const params = courseId ? { courseId } : {};
    const response = await this.client.get('/ai/chat/history', { params });
    return response.data;
  }

  // Notification endpoints
  async getNotifications() {
    const response = await this.client.get('/notifications');
    return response.data;
  }

  async markNotificationAsRead(id: string) {
    const response = await this.client.patch(`/notifications/${id}/read`);
    return response.data;
  }

  async markAllNotificationsAsRead() {
    const response = await this.client.patch('/notifications/read-all');
    return response.data;
  }
}

export const apiService = new ApiService();