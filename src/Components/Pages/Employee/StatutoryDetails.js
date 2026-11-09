// Statutory & Other step of the Add/Edit Employee wizard: employment type,
// PF/ESI/insurance, Aadhaar, education, apprenticeship/contract and client
// assignment. Every field here is optional.
import React, { useState } from 'react';
import styles from './AddEmployeeFlow.module.css';

const EMPLOYMENT_TYPES = ['Permanent', 'Contract', 'Apprentice', 'Internship', 'Trainee', 'Probation'];
const YES_NO = ['Yes', 'No'];

const StatutoryDetailsForm = ({ data, updateData, onNext, onBack }) => {
    const [errors, setErrors] = useState({});

    const handleChange = (e) => {
        const { name, value } = e.target;
        updateData(name, value);
        if (errors[name]) setErrors((prev) => ({ ...prev, [name]: null }));
    };

    const validate = () => {
        const tempErrors = {};
        const aadhaar = (data.aadhaarNumber || '').replace(/\s/g, '');
        if (aadhaar && !/^[0-9]{12}$/.test(aadhaar)) tempErrors.aadhaarNumber = 'Aadhaar should be 12 digits.';
        if (data.stipendAmount && isNaN(parseFloat(data.stipendAmount))) {
            tempErrors.stipendAmount = 'Stipend must be a number.';
        }
        if (data.contractStartDate && data.contractEndDate && data.contractEndDate < data.contractStartDate) {
            tempErrors.contractEndDate = 'Contract end date is before the start date.';
        }
        setErrors(tempErrors);
        return Object.keys(tempErrors).length === 0;
    };

    const handleNextClick = () => {
        if (validate()) onNext();
    };

    // Keeps an imported value visible even if it isn't one of the standard options.
    const optionsWithCurrent = (options, current) =>
        current && !options.includes(current) ? [...options, current] : options;

    const textInput = (name, label, props = {}) => (
        <div className={styles.formGroup}>
            <label htmlFor={name} className={styles.label}>{label}</label>
            <input
                type="text"
                id={name}
                name={name}
                value={data[name] || ''}
                onChange={handleChange}
                className={`${styles.input} ${errors[name] ? styles.inputError : ''}`}
                {...props}
            />
            {errors[name] && <span className={styles.errorMessage}>{errors[name]}</span>}
        </div>
    );

    const dateInput = (name, label) => textInput(name, label, { type: 'date' });

    const selectInput = (name, label, options) => (
        <div className={styles.formGroup}>
            <label htmlFor={name} className={styles.label}>{label}</label>
            <select
                id={name}
                name={name}
                value={data[name] || ''}
                onChange={handleChange}
                className={styles.input}
            >
                <option value="">Not specified</option>
                {optionsWithCurrent(options, data[name]).map((option) => (
                    <option key={option} value={option}>{option}</option>
                ))}
            </select>
        </div>
    );

    return (
        <div className={styles.formContainer}>
            <h2>Statutory &amp; Other</h2>
            <form className={styles.form} onSubmit={(e) => e.preventDefault()}>
                <div className={styles.formRow}>
                    {selectInput('employmentType', 'Employment Type', EMPLOYMENT_TYPES)}
                    {textInput('aadhaarNumber', 'Aadhaar Number', { maxLength: 14, inputMode: 'numeric' })}
                </div>

                <hr style={{ borderColor: '#eee', margin: '20px 0' }} />
                <h4>Statutory</h4>
                <div className={styles.formRow}>
                    {selectInput('pfApplicable', 'PF Applicable', YES_NO)}
                    {textInput('uanNumber', 'PF UAN Number')}
                </div>
                <div className={styles.formRow}>
                    {selectInput('esiApplicable', 'ESI Applicable', YES_NO)}
                    {textInput('esiNumber', 'ESI Number')}
                </div>
                <div className={styles.formRow}>
                    {selectInput('insuranceApplicable', 'Insurance', YES_NO)}
                </div>

                <hr style={{ borderColor: '#eee', margin: '20px 0' }} />
                <h4>Education</h4>
                <div className={styles.formRow}>
                    {textInput('highestQualification', 'Highest Qualification')}
                    {textInput('certifications', 'Professional Certifications')}
                </div>
                <div className={styles.formRow}>
                    {textInput('yearOfPassing', 'Year of Passing')}
                    {textInput('university', 'University / Institution')}
                </div>

                <hr style={{ borderColor: '#eee', margin: '20px 0' }} />
                <h4>Apprenticeship / Contract</h4>
                <div className={styles.formRow}>
                    {textInput('apprenticeshipType', 'Apprenticeship Type')}
                    {textInput('enrollmentId', 'Enrollment ID')}
                </div>
                <div className={styles.formRow}>
                    {textInput('contractNo', 'Contract No')}
                    {textInput('stipendAmount', 'Stipend Amount', { inputMode: 'decimal', placeholder: 'e.g., 15000' })}
                </div>
                <div className={styles.formRow}>
                    {dateInput('contractStartDate', 'Contract Start Date')}
                    {dateInput('contractEndDate', 'Contract End Date')}
                </div>

                <hr style={{ borderColor: '#eee', margin: '20px 0' }} />
                <h4>Client &amp; Location</h4>
                <div className={styles.formRow}>
                    {textInput('geographicLocation', 'Geographic Location')}
                    {textInput('client', 'Client')}
                    {textInput('clientBranch', 'Client Branch')}
                </div>
                <div className={styles.formRow}>
                    <div className={styles.formGroup} style={{ flex: '1 1 100%' }}>
                        <label htmlFor="remarks" className={styles.label}>Remarks</label>
                        <textarea
                            id="remarks"
                            name="remarks"
                            value={data.remarks || ''}
                            onChange={handleChange}
                            className={styles.textarea}
                            rows={3}
                        />
                    </div>
                </div>

                <div className={styles.buttonGroup}>
                    <button type="button" className={styles.backButton} onClick={onBack}>
                        Back
                    </button>
                    <button type="button" className={styles.nextButton} onClick={handleNextClick}>
                        Save &amp; Continue
                    </button>
                </div>
            </form>
        </div>
    );
};

export default StatutoryDetailsForm;
