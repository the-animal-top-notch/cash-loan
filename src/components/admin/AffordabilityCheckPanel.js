import { useMemo, useState } from 'react';
import {
  assessAffordability,
  formatMoney,
  parseAmount,
} from '../../utils/loanAffordability';

const EMPTY_DEDUCTION = { description: '', amount: '' };

function AffordabilityCheckPanel({ application, namfisaFeeRate, poolRemaining, disabled }) {
  const requestedAmount = Number(application.loanAmount) || 0;
  const tier = useMemo(() => application.affordability || {}, [application.affordability]);

  const [basicSalary, setBasicSalary] = useState('');
  const [deductions, setDeductions] = useState([{ ...EMPTY_DEDUCTION }]);
  const [overrideNetSalary, setOverrideNetSalary] = useState(false);
  const [netSalaryInput, setNetSalaryInput] = useState('');
  const [loanAmountInput, setLoanAmountInput] = useState(String(requestedAmount));

  const storedRepayment = useMemo(
    () => ({
      principal: requestedAmount,
      termMonths: Number(application.termMonths) || 1,
      interest: Number(application.interestAmount) || 0,
      namfisaFee: Number(application.namfisaFee) || 0,
      totalRepayable: Number(application.totalRepayable) || 0,
      monthlyInstallment: Number(application.monthlyPayment) || 0,
    }),
    [application, requestedAmount]
  );

  const result = useMemo(
    () =>
      assessAffordability({
        basicSalary,
        deductions,
        netSalaryOverride: overrideNetSalary ? parseAmount(netSalaryInput) : null,
        loanAmount: loanAmountInput,
        storedRepayment,
        tier,
        poolRemaining,
        namfisaFeeRate,
        repaymentRecord: tier,
      }),
    [
      basicSalary,
      deductions,
      overrideNetSalary,
      netSalaryInput,
      loanAmountInput,
      storedRepayment,
      tier,
      poolRemaining,
      namfisaFeeRate,
    ]
  );

  const updateDeduction = (index, field, value) => {
    setDeductions((current) =>
      current.map((deduction, i) => (i === index ? { ...deduction, [field]: value } : deduction))
    );
  };

  const showRecommendation =
    result.verdict.level !== 'incomplete'
    && result.recommendedMaxLoan > 0
    && result.loanAmount > result.recommendedMaxLoan;

  return (
    <div className="admin-review-section admin-affordability">
      <div className="admin-affordability-head">
        <h3>Affordability &amp; Risk Check (Not Saved)</h3>
        <span className={`admin-affordability-verdict admin-affordability-verdict--${result.verdict.level}`}>
          {result.verdict.label}
        </span>
      </div>
      <p className="admin-review-note admin-affordability-note">
        Manual simulation only. Deductions and calculations are not saved to the database, and
        closing this window clears them. You still decide whether to approve or reject.
      </p>

      <div className="admin-review-grid admin-affordability-prefill">
        <div className="admin-review-item">
          <span>Tier</span>
          <strong>
            {tier.applicantTierLabel || 'Tier 1'} · {tier.paidRepaymentCount || 0} paid installment
            {tier.paidRepaymentCount === 1 ? '' : 's'}
          </strong>
        </div>
        <div className="admin-review-item">
          <span>Salary share / tier limit</span>
          <strong>
            {tier.salaryLoanPercent || 50}% · {formatMoney(tier.tierMaxLoanAmount || 9999)}
          </strong>
        </div>
        <div className="admin-review-item">
          <span>Interest / NAMFISA fee</span>
          <strong>
            30% · {Number.isFinite(Number(namfisaFeeRate)) ? Math.round(namfisaFeeRate * 10000) / 100 : 1.03}%
          </strong>
        </div>
        <div className="admin-review-item">
          <span>Repayment record</span>
          <strong>
            {tier.latePaymentCount || 0} late · {tier.missedPaymentCount || 0} missed
          </strong>
        </div>
      </div>

      <div className="admin-affordability-inputs">
        <label className="admin-deduction-date-field">
          <span>Basic salary (N$)</span>
          <input
            type="number"
            min="0"
            step="0.01"
            inputMode="decimal"
            placeholder="From the payslip"
            value={basicSalary}
            onChange={(event) => setBasicSalary(event.target.value)}
            disabled={disabled}
          />
        </label>

        <label className="admin-deduction-date-field">
          <span>Loan amount to check (N$)</span>
          <input
            type="number"
            min="0"
            step="0.01"
            inputMode="decimal"
            value={loanAmountInput}
            onChange={(event) => setLoanAmountInput(event.target.value)}
            disabled={disabled}
          />
        </label>
      </div>

      {parseAmount(loanAmountInput) !== requestedAmount && (
        <button
          type="button"
          className="admin-link-button"
          onClick={() => setLoanAmountInput(String(requestedAmount))}
          disabled={disabled}
        >
          Use requested amount ({formatMoney(requestedAmount)})
        </button>
      )}

      <div className="admin-affordability-deductions">
        <div className="admin-affordability-deductions-head">
          <strong>Deductions</strong>
          <span>Total {formatMoney(result.totalDeductions)}</span>
        </div>

        {deductions.map((deduction, index) => (
          <div key={`deduction-${index}`} className="admin-affordability-deduction-row">
            <input
              type="text"
              placeholder="e.g. PAYE Tax, Social Security, Existing Loan"
              aria-label={`Deduction ${index + 1} description`}
              value={deduction.description}
              onChange={(event) => updateDeduction(index, 'description', event.target.value)}
              disabled={disabled}
            />
            <input
              type="number"
              min="0"
              step="0.01"
              inputMode="decimal"
              placeholder="Amount (N$)"
              aria-label={`Deduction ${index + 1} amount`}
              value={deduction.amount}
              onChange={(event) => updateDeduction(index, 'amount', event.target.value)}
              disabled={disabled}
            />
            <button
              type="button"
              className="admin-btn admin-btn--ghost admin-btn--small"
              onClick={() => setDeductions((current) => current.filter((_, i) => i !== index))}
              disabled={disabled}
              aria-label={`Remove deduction ${index + 1}`}
            >
              Remove
            </button>
          </div>
        ))}

        <button
          type="button"
          className="admin-btn admin-btn--small"
          onClick={() => setDeductions((current) => [...current, { ...EMPTY_DEDUCTION }])}
          disabled={disabled}
        >
          + Add Deduction
        </button>
      </div>

      <div className="admin-affordability-net">
        <div>
          <span>Net salary</span>
          <strong>{formatMoney(result.netSalary)}</strong>
          <small>Basic salary minus total deductions: {formatMoney(result.calculatedNetSalary)}</small>
        </div>
        <label className="admin-affordability-override">
          <input
            type="checkbox"
            checked={overrideNetSalary}
            onChange={(event) => {
              setOverrideNetSalary(event.target.checked);
              setNetSalaryInput(event.target.checked ? String(Math.max(result.calculatedNetSalary, 0)) : '');
            }}
            disabled={disabled}
          />
          Payslip shows a different net salary
        </label>
        {overrideNetSalary && (
          <label className="admin-deduction-date-field">
            <span>Net salary on payslip (N$)</span>
            <input
              type="number"
              min="0"
              step="0.01"
              inputMode="decimal"
              value={netSalaryInput}
              onChange={(event) => setNetSalaryInput(event.target.value)}
              disabled={disabled}
            />
          </label>
        )}
      </div>

      <div className={`admin-affordability-result admin-affordability-result--${result.verdict.level}`}>
        <ul className="admin-affordability-reasons">
          {result.reasons.map((reason) => (
            <li key={reason}>{reason}</li>
          ))}
        </ul>

        {showRecommendation && (
          <p className="admin-affordability-recommendation">
            A loan of up to <strong>{formatMoney(result.recommendedMaxLoan)}</strong> would keep the
            monthly installment within 30% of net salary and within the system limit.
            <button
              type="button"
              className="admin-link-button"
              onClick={() => setLoanAmountInput(String(result.recommendedMaxLoan))}
              disabled={disabled}
            >
              Check this amount
            </button>
          </p>
        )}

        {result.verdict.level !== 'incomplete' && result.recommendedMaxLoan === 0 && result.netSalary > 0 && (
          <p className="admin-affordability-recommendation">
            No loan of {formatMoney(500)} or more keeps the installment within 30% of this net salary.
          </p>
        )}

        <div className="admin-review-grid">
          <div className="admin-review-item">
            <span>Basic salary</span>
            <strong>{formatMoney(result.basicSalary)}</strong>
          </div>
          <div className="admin-review-item">
            <span>Total deductions</span>
            <strong>{formatMoney(result.totalDeductions)}</strong>
          </div>
          <div className="admin-review-item">
            <span>Net salary</span>
            <strong>{formatMoney(result.netSalary)}</strong>
          </div>
          <div className="admin-review-item">
            <span>Maximum loan by the rules</span>
            <strong>{result.systemMax ? formatMoney(result.systemMax.amount) : '—'}</strong>
          </div>
          <div className="admin-review-item">
            <span>Total repayment ({result.repayment.termMonths} month{result.repayment.termMonths === 1 ? '' : 's'})</span>
            <strong>{formatMoney(result.repayment.totalRepayable)}</strong>
          </div>
          <div className="admin-review-item">
            <span>Monthly installment</span>
            <strong>{formatMoney(result.repayment.monthlyInstallment)}</strong>
          </div>
          <div className="admin-review-item admin-review-item--highlight">
            <span>Installment-to-income</span>
            <strong>{result.ratioPercent === null ? 'Not available' : `${result.ratioPercent}%`}</strong>
          </div>
          <div className="admin-review-item admin-review-item--highlight">
            <span>Left after the installment</span>
            <strong>{result.remainingIncome === null ? '—' : formatMoney(result.remainingIncome)}</strong>
          </div>
        </div>
      </div>
    </div>
  );
}

export default AffordabilityCheckPanel;
