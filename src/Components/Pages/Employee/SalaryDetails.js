// src/Components/Pages/Employee/SalaryDetails.js
//
// Salary step of the Add/Edit Employee wizard. With a pay group chosen it
// collects the employee's pay profile (only the fields that group's
// calculation model uses); without one it keeps the legacy Basic Salary
// that feeds the component-formula engine.
import React, { useEffect, useMemo, useState } from 'react';
import styles from './AddEmployeeFlow.module.css';
import { payGroupApiService, skillOptionsFor, SKILL_LABELS, CALC_MODEL_LABELS } from '../../../services/payGroupApiService';

export const PAY_PROFILE_FIELDS = [
    'payGroupId', 'payMonthlySalary', 'payDailyWage', 'paySkillLevel', 'payPfApplicable', 'payEsiApplicable',
    'payPfCap', 'payFixedMonthlyAmount', 'paySupervisorAllowance', 'payEffectiveFrom',
];

// Which profile inputs each calculation model uses.
const MODEL_FIELDS = {
    MONTHLY_SALARIED: ['payMonthlySalary', 'payPfCap'],
    DAILY_FLAT_RATE: ['payDailyWage', 'paySupervisorAllowance'],
    DAILY_WAGE_STANDARD_DAYS: ['payDailyWage', 'paySkillLevel', 'payPfCap'],
    DAILY_WAGE_ATTENDANCE: ['payDailyWage', 'paySkillLevel', 'payFixedMonthlyAmount'],
    DAILY_WAGE_BASIC_DA: ['payDailyWage', 'paySkillLevel'],
};

const NUMERIC_FIELDS = ['basicSalary', 'payMonthlySalary', 'payDailyWage', 'payPfCap', 'payFixedMonthlyAmount',
    'paySupervisorAllowance'];

export const skillKey = (value) =>
    value ? String(value).toUpperCase().replace(/[^A-Z0-9]+/g, '_').replace(/^_+|_+$/g, '') : '';

const flagToForm = (value) => (value === true ? 'Yes' : value === false ? 'No' : '');
const formToFlag = (value) => (value === 'Yes' ? true : value === 'No' ? false : null);
const str = (value) => (value === null || value === undefined ? '' : String(value));

// API pay profile -> flat wizard form keys.
export const payProfileToForm = (profile) => ({
    payGroupId: profile ? String(profile.payGroupId) : '',
    payMonthlySalary: str(profile?.monthlySalary),
    payDailyWage: str(profile?.dailyWage ?? profile?.extra?.base_day_rate),
    paySkillLevel: skillKey(profile?.skillLevel),
    payPfApplicable: flagToForm(profile?.pfApplicable),
    payEsiApplicable: flagToForm(profile?.esiApplicable),
    payPfCap: str(profile?.pfCap),
    payFixedMonthlyAmount: str(profile?.fixedMonthlyAmount),
    paySupervisorAllowance: str(profile?.extra?.supervisor_allowance),
});

// Wizard form -> payload for payGroupApiService.setEmployeePayProfile;
// fields the group's model does not use are sent empty.
export const formToPayProfile = (data, calcModel) => {
    const used = MODEL_FIELDS[calcModel] || [];
    const pick = (key) => (used.includes(key) ? data[key] : '');
    const extra = {};
    if (pick('paySupervisorAllowance') !== '') extra.supervisor_allowance = Number(data.paySupervisorAllowance);
    return {
        payGroupId: data.payGroupId,
        effectiveFrom: data.payEffectiveFrom,
        monthlySalary: pick('payMonthlySalary'),
        dailyWage: pick('payDailyWage'),
        skillLevel: pick('paySkillLevel') || null,
        pfApplicable: formToFlag(data.payPfApplicable),
        esiApplicable: formToFlag(data.payEsiApplicable),
        pfCap: pick('payPfCap'),
        fixedMonthlyAmount: pick('payFixedMonthlyAmount'),
        extra,
    };
};

const SalaryDetailsForm = ({ data, updateData, onNext, onBack }) => {
    const [errors, setErrors] = useState({});
    const [groups, setGroups] = useState([]);
    const [groupsError, setGroupsError] = useState('');

    useEffect(() => {
        payGroupApiService
            .listPayGroups()
            .then(setGroups)
            .catch((err) => setGroupsError(err.message || 'Could not load pay groups.'));
    }, []);

    const group = useMemo(
        () => groups.find((g) => String(g.id) === String(data.payGroupId)) || null,
        [groups, data.payGroupId]
    );
    const used = group ? MODEL_FIELDS[group.calcModel] || [] : [];
    const skillOptions = skillOptionsFor(group);

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        if (NUMERIC_FIELDS.includes(name) && !(value === '' || /^[0-9]*\.?[0-9]*$/.test(value))) {
            setErrors((prev) => ({ ...prev, [name]: 'Please enter a valid number.' }));
            return;
        }
        updateData(name, value);
        if (errors[name]) setErrors((prev) => ({ ...prev, [name]: null }));
    };

    const validate = () => {
        const tempErrors = {};
        if (!group) {
            if (data.basicSalary !== '' && data.basicSalary != null && isNaN(parseFloat(data.basicSalary))) {
                tempErrors.basicSalary = 'Basic Salary must be a number.';
            }
        } else {
            if (used.includes('payMonthlySalary') && !data.payMonthlySalary) {
                tempErrors.payMonthlySalary = 'Monthly salary is required for this pay group.';
            }
            const wageOptional = used.includes('payFixedMonthlyAmount') && data.payFixedMonthlyAmount;
            if (used.includes('payDailyWage') && !data.payDailyWage && !wageOptional) {
                tempErrors.payDailyWage = group.calcModel === 'DAILY_FLAT_RATE'
                    ? 'Base day rate is required for this pay group.'
                    : 'Day wage is required (or a fixed monthly amount).';
            }
            if (used.includes('paySkillLevel') && skillOptions.length && !data.paySkillLevel && !wageOptional) {
                tempErrors.paySkillLevel = 'Select a skill level.';
            }
            if (!data.payEffectiveFrom) tempErrors.payEffectiveFrom = 'Effective from is required.';
        }
        setErrors(tempErrors);
        return Object.keys(tempErrors).length === 0;
    };

    const field = (name, label, placeholder, hint) => (
        <div className={styles.formGroup} key={name}>
            <label htmlFor={name} className={styles.label}>{label}</label>
            <input type="text" id={name} name={name} value={data[name] ?? ''} onChange={handleInputChange}
                   className={`${styles.input} ${errors[name] ? styles.inputError : ''}`} placeholder={placeholder} />
            {hint && !errors[name] && <small style={{ color: '#6c757d' }}>{hint}</small>}
            {errors[name] && <span className={styles.errorMessage}>{errors[name]}</span>}
        </div>
    );

    const flagSelect = (name, label) => (
        <div className={styles.formGroup} key={name}>
            <label htmlFor={name} className={styles.label}>{label}</label>
            <select id={name} name={name} value={data[name] ?? ''} onChange={handleInputChange} className={styles.input}>
                <option value="">Default (employee record / group)</option>
                <option value="Yes">Yes</option>
                <option value="No">No</option>
            </select>
        </div>
    );

    const profileFields = [];
    if (used.includes('payMonthlySalary')) profileFields.push(field('payMonthlySalary', 'Monthly Salary *', 'e.g., 25000'));
    if (used.includes('payDailyWage')) {
        profileFields.push(group.calcModel === 'DAILY_FLAT_RATE'
            ? field('payDailyWage', 'Base Day Rate *', 'e.g., 600',
                `The group adds ${group.params.per_day_allowance ?? 'its'} per day on top.`)
            : field('payDailyWage', 'Day Wage *', 'e.g., 750'));
    }
    if (used.includes('paySkillLevel')) {
        profileFields.push(skillOptions.length ? (
            <div className={styles.formGroup} key="paySkillLevel">
                <label htmlFor="paySkillLevel" className={styles.label}>Skill Level *</label>
                <select id="paySkillLevel" name="paySkillLevel" value={data.paySkillLevel ?? ''} onChange={handleInputChange}
                        className={`${styles.input} ${errors.paySkillLevel ? styles.inputError : ''}`}>
                    <option value="">Select skill level</option>
                    {skillOptions.map((k) => <option key={k} value={k}>{SKILL_LABELS[k] || k}</option>)}
                    {data.paySkillLevel && !skillOptions.includes(data.paySkillLevel) && (
                        <option value={data.paySkillLevel}>{data.paySkillLevel} (not in the group's tables)</option>
                    )}
                </select>
                {errors.paySkillLevel && <span className={styles.errorMessage}>{errors.paySkillLevel}</span>}
            </div>
        ) : field('paySkillLevel', 'Skill Level', 'e.g., Skilled'));
    }
    if (used.includes('paySupervisorAllowance')) {
        profileFields.push(field('paySupervisorAllowance', 'Standing Supervisor Allowance', 'e.g., 2000',
            'Paid every month unless that month’s input says otherwise.'));
    }
    if (used.includes('payFixedMonthlyAmount')) {
        profileFields.push(field('payFixedMonthlyAmount', 'Fixed Monthly Amount', 'optional',
            'Replaces day wage x days when set.'));
    }
    if (used.includes('payPfCap')) profileFields.push(field('payPfCap', 'PF Cap', 'optional', 'Maximum PF per month.'));
    if (group) {
        profileFields.push(flagSelect('payPfApplicable', 'PF Applicable'));
        profileFields.push(flagSelect('payEsiApplicable', 'ESI Applicable'));
        profileFields.push(
            <div className={styles.formGroup} key="payEffectiveFrom">
                <label htmlFor="payEffectiveFrom" className={styles.label}>Effective From *</label>
                <input type="date" id="payEffectiveFrom" name="payEffectiveFrom" value={data.payEffectiveFrom ?? ''}
                       onChange={handleInputChange}
                       className={`${styles.input} ${errors.payEffectiveFrom ? styles.inputError : ''}`} />
                {errors.payEffectiveFrom && <span className={styles.errorMessage}>{errors.payEffectiveFrom}</span>}
            </div>
        );
    }
    const rows = [];
    for (let i = 0; i < profileFields.length; i += 2) {
        rows.push(<div className={styles.formRow} key={i}>{profileFields.slice(i, i + 2)}</div>);
    }

    return (
        <div className={styles.formContainer}>
            <h2>Salary Details</h2>
            <form className={styles.form} onSubmit={(e) => e.preventDefault()}>
                <h3 style={{ margin: '0 0 8px 0', fontSize: '1.05rem', color: '#495057' }}>Pay Profile</h3>
                {groupsError && <span className={styles.errorMessage}>{groupsError}</span>}
                <div className={styles.formRow}>
                    <div className={styles.formGroup}>
                        <label htmlFor="payGroupId" className={styles.label}>Pay Group</label>
                        <select id="payGroupId" name="payGroupId" value={data.payGroupId ?? ''} onChange={handleInputChange}
                                className={styles.input}>
                            <option value="">None (use Basic Salary and salary components)</option>
                            {groups.filter((g) => g.isActive || String(g.id) === String(data.payGroupId)).map((g) => (
                                <option key={g.id} value={g.id}>
                                    {g.code} — {g.name}
                                </option>
                            ))}
                        </select>
                        {group && (
                            <small style={{ color: '#6c757d' }}>
                                {CALC_MODEL_LABELS[group.calcModel] || group.calcModel}
                            </small>
                        )}
                    </div>
                    {!group && (
                        <div className={styles.formGroup}>
                            <label htmlFor="basicSalary" className={styles.label}>Basic Salary</label>
                            <input type="text" id="basicSalary" name="basicSalary" value={data.basicSalary ?? ''}
                                   onChange={handleInputChange}
                                   className={`${styles.input} ${errors.basicSalary ? styles.inputError : ''}`}
                                   placeholder="e.g., 50000" />
                            {errors.basicSalary && <span className={styles.errorMessage}>{errors.basicSalary}</span>}
                        </div>
                    )}
                </div>
                {rows}

                <div className={styles.buttonGroup}>
                    <button type="button" className={styles.backButton} onClick={onBack}>
                        Back
                    </button>
                    <button type="button" className={styles.nextButton} onClick={() => validate() && onNext()}>
                        Save & Continue
                    </button>
                </div>
            </form>
        </div>
    );
};

export default SalaryDetailsForm;
