import { axiosintance } from "./Api";

export const getHolidays = async (startDate, endDate) => {
  const params = new URLSearchParams();
  if (startDate && endDate) {
    params.append("startDate", startDate);
    params.append("endDate", endDate);
  }
  const response = await axiosintance.get(`/holidays?${params.toString()}`);
  return response.data;
};

export const saveHoliday = async (data) => {
  const response = await axiosintance.post("/holidays", data);
  return response.data;
};

export const deleteHoliday = async (id) => {
  const response = await axiosintance.delete(`/holidays/${id}`);
  return response.data;
};
