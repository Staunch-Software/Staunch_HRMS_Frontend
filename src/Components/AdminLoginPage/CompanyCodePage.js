// First screen of the mobile app in SaaS builds: the employee types their
// company code once; the app remembers the company's address after that.
import React, { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { Building2 } from "lucide-react";
import styles from "./Admin_Login.module.css";
import StaunchLogo from "../../Images/StaunchLogo.png";
import Button from "../../ui/Button";
import FormField from "../../ui/FormField";
import TextInput from "../../ui/TextInput";
import { companyCodesEnabled, discoverCompany, getCompany, saveCompany } from "../../services/companyService";

const CompanyCodePage = () => {
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    document.title = "Company code · Staunch HRMS";
  }, []);

  if (!companyCodesEnabled() || getCompany()) return <Navigate to="/login" replace />;

  const submit = async (e) => {
    e.preventDefault();
    if (code.trim().length < 3) {
      setError("Enter the company code your HR team gave you.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      saveCompany(await discoverCompany(code));
      // Full reload: the API address is read once at start-up.
      window.location.replace("/login");
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <div className={`${styles.container} ${styles.single}`}>
      <main className={styles.formPanel}>
        <div className={styles.signInForm}>
          <div className={styles.mobileBrand}>
            <img src={StaunchLogo} alt="Staunch logo" className={styles.mobileLogo} />
            <span className={styles.brandName}>Staunch HRMS</span>
          </div>
          <h1 className={styles.title}>Your company</h1>
          <p className={styles.accessText}>Enter your company code. You only need to do this once on this phone.</p>
          <form onSubmit={submit} noValidate className={styles.form}>
            <FormField label="Company code" error={error} help="For example acme. Ask your HR team if you do not know it.">
              <TextInput
                id="company-code"
                iconLeft={Building2}
                autoFocus
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                maxLength={30}
                value={code}
                onChange={(e) => {
                  setCode(e.target.value.replace(/\s/g, ""));
                  if (error) setError("");
                }}
              />
            </FormField>
            <Button type="submit" variant="primary" fullWidth loading={busy} className={styles.signInButton}>
              {busy ? "Checking…" : "Continue"}
            </Button>
          </form>
        </div>
      </main>
    </div>
  );
};

export default CompanyCodePage;
