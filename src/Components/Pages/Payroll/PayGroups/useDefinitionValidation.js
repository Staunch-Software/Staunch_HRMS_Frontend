// Debounced POST /pay-groups/validate of the draft definition.
import { useEffect, useRef, useState } from "react";
import { payGroupApiService } from "../../../../services/payGroupApiService";

const useDefinitionValidation = (definition, enabled = true, delay = 600) => {
  const [state, setState] = useState({ valid: true, errors: [], warnings: [], checking: false, failed: "" });
  const text = definition ? JSON.stringify(definition) : "";
  const seq = useRef(0);

  useEffect(() => {
    if (!enabled || !text) return undefined;
    const id = ++seq.current;
    setState((prev) => ({ ...prev, checking: true }));
    const timer = setTimeout(async () => {
      try {
        const res = await payGroupApiService.validateDefinition(JSON.parse(text));
        if (id === seq.current) {
          setState({ valid: res.valid, errors: res.errors || [], warnings: res.warnings || [], checking: false, failed: "" });
        }
      } catch (err) {
        if (id === seq.current) setState((prev) => ({ ...prev, checking: false, failed: err.message || "Validation failed" }));
      }
    }, delay);
    return () => clearTimeout(timer);
  }, [text, enabled, delay]);

  // Errors returned by a rejected save replace the last check.
  const setFromServer = (errors, warnings) =>
    setState({ valid: !errors?.length, errors: errors || [], warnings: warnings || [], checking: false, failed: "" });

  return { ...state, setFromServer };
};

export default useDefinitionValidation;
