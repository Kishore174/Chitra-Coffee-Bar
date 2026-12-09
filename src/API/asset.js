import { axiosintance } from "./Api";

export const getAssetsAPI = async (params = {}) => {
  try {
    const response = await axiosintance.get("/assets", { params });
    return response.data;
  } catch (error) {
    throw error.response ? error.response.data : new Error("Network error");
  }
};

export const getAssetStatsAPI = async () => {
  try {
    const response = await axiosintance.get("/assets/stats");
    return response.data;
  } catch (error) {
    throw error.response ? error.response.data : new Error("Network error");
  }
};

export const getAssetByIdAPI = async (id) => {
  try {
    const response = await axiosintance.get(`/assets/${id}`);
    return response.data;
  } catch (error) {
    throw error.response ? error.response.data : new Error("Network error");
  }
};

export const createAssetAPI = async (data) => {
  try {
    const response = await axiosintance.post("/assets", data);
    return response.data;
  } catch (error) {
    throw error.response ? error.response.data : new Error("Network error");
  }
};

export const updateAssetAPI = async (id, data) => {
  try {
    const response = await axiosintance.put(`/assets/${id}`, data);
    return response.data;
  } catch (error) {
    throw error.response ? error.response.data : new Error("Network error");
  }
};

export const assignAssetAPI = async (id, data) => {
  try {
    const response = await axiosintance.patch(`/assets/${id}/assign`, data);
    return response.data;
  } catch (error) {
    throw error.response ? error.response.data : new Error("Network error");
  }
};

export const deleteAssetAPI = async (id) => {
  try {
    const response = await axiosintance.delete(`/assets/${id}`);
    return response.data;
  } catch (error) {
    throw error.response ? error.response.data : new Error("Network error");
  }
};
