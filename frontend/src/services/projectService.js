import api from './api';

const projectService = {
  async getProjects(params = {}) {
    const { data } = await api.get('/projects', { params });
    return data.data;
  },

  async getProjectById(id) {
    const { data } = await api.get(`/projects/${id}`);
    return data.data;
  },

  async createProject(payload) {
    const { data } = await api.post('/projects', payload);
    return data.data.project;
  },

  async updateProject(id, payload) {
    const { data } = await api.put(`/projects/${id}`, payload);
    return data.data.project;
  },

  async deleteProject(id) {
    const { data } = await api.delete(`/projects/${id}`);
    return data.data;
  },
};

export default projectService;
