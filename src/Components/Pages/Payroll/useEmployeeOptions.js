// Employee options for a searchable Select: [{ value: employeeId (number), label, status }].
import { useEffect, useState } from "react";
import { employeeApiService } from "../../../services/employeeApiService";

const useEmployeeOptions = () => {
  const [options, setOptions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    employeeApiService
      .getEmployees()
      .then((list) => {
        if (!alive) return;
        setOptions(
          list
            .map((e) => ({
              value: Number(e.id),
              label: `${`${e.firstName || ""} ${e.lastName || ""}`.trim()} (${e.employeeId})${e.status && e.status !== "Active" ? ` - ${e.status}` : ""}`,
              status: e.status,
            }))
            .sort((a, b) => a.label.localeCompare(b.label))
        );
      })
      .catch(() => alive && setOptions([]))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, []);

  return { options, loading };
};

export default useEmployeeOptions;
