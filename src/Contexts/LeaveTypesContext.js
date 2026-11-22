// src/Contexts/LeaveTypesContext.js
// Leave types loaded from the backend (/leave-types, HR only).
import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { leaveApiService } from "../services/leaveApiService";

const LeaveTypesContext = createContext(null);

export const LeaveTypesProvider = ({ children }) => {
  const [leaveTypes, setLeaveTypes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const reload = useCallback(() => {
    setLoading(true);
    return leaveApiService.hr
      .listLeaveTypes()
      .then((rows) => {
        setLeaveTypes(rows || []);
        setError("");
        return rows;
      })
      .catch((err) => setError(err.message || "Failed to load leave types."))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  const addLeaveType = useCallback(
    async (data) => {
      const created = await leaveApiService.hr.createLeaveType(data);
      await reload();
      return created;
    },
    [reload]
  );

  const updateLeaveType = useCallback(
    async (id, data) => {
      const updated = await leaveApiService.hr.updateLeaveType(id, data);
      await reload();
      return updated;
    },
    [reload]
  );

  const deleteLeaveType = useCallback(
    async (id) => {
      await leaveApiService.hr.deleteLeaveType(id);
      await reload();
    },
    [reload]
  );

  const value = { leaveTypes, loading, error, reload, addLeaveType, updateLeaveType, deleteLeaveType };

  return <LeaveTypesContext.Provider value={value}>{children}</LeaveTypesContext.Provider>;
};

export const useLeaveTypes = () => {
  const context = useContext(LeaveTypesContext);
  if (!context) {
    throw new Error("useLeaveTypes must be used within a LeaveTypesProvider");
  }
  return context;
};
