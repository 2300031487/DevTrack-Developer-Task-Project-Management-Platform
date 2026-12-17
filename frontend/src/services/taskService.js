import api from './api';

const taskService = {
  async getTasks(params = {}) {
    const { data } = await api.get('/tasks', { params });
    return data.data;
  },

  async getTaskById(id) {
    const { data } = await api.get(`/tasks/${id}`);
    return data.data.task;
  },

  async createTask(payload) {
    const { data } = await api.post('/tasks', payload);
    return data.data.task;
  },

  async updateTask(id, payload) {
    const { data } = await api.put(`/tasks/${id}`, payload);
    return data.data.task;
  },

  async deleteTask(id) {
    const { data } = await api.delete(`/tasks/${id}`);
    return data.data;
  },
};

export default taskService;
