import { axiosintance } from "./Api";

export const getPayrollConfig = async () => {
  const response = await axiosintance.get("/payroll/config");
  return response.data;
};

export const updatePayrollConfig = async (data) => {
  const response = await axiosintance.put("/payroll/config", data);
  return response.data;
};

export const getSalaryStructures = async () => {
  const response = await axiosintance.get("/payroll/structures");
  return response.data;
};

export const updateSalaryStructure = async (auditorId, data) => {
  const response = await axiosintance.put(`/payroll/structures/${auditorId}`, data);
  return response.data;
};

export const generateMonthlyPayroll = async (data) => {
  const response = await axiosintance.post("/payroll/generate", data);
  return response.data;
};

export const getPayrolls = async (params = {}) => {
  const query = new URLSearchParams();
  if (params.startDate && params.endDate) {
    query.append("startDate", params.startDate);
    query.append("endDate", params.endDate);
  } else {
    if (params.month) query.append("month", params.month);
    if (params.year) query.append("year", params.year);
  }
  if (params.status && params.status !== "all") query.append("status", params.status);
  if (params.auditorId) query.append("auditorId", params.auditorId);
  const response = await axiosintance.get(`/payroll?${query.toString()}`);
  return response.data;
};

export const getMyPayslips = async () => {
  const response = await axiosintance.get("/payroll/my");
  return response.data;
};

export const updatePayrollItem = async (id, data) => {
  const response = await axiosintance.patch(`/payroll/${id}`, data);
  return response.data;
};

export const markPayrollPaid = async (data) => {
  const response = await axiosintance.post("/payroll/mark-paid", data);
  return response.data;
};

export const deletePayroll = async (id) => {
  const response = await axiosintance.delete(`/payroll/${id}`);
  return response.data;
};
