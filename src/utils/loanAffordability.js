// Mirrors cash_loan_backend/src/utils/loanCalculations.js. Keep both in step.
const INTEREST_RATE = 0.3;
const DEFAULT_NAMFISA_FEE_RATE = 0.0103;
const MIN_LOAN_AMOUNT = 500;

// At most 30% of net salary is low risk, above 45% is high risk.
export const LOW_RISK_MAX_PERCENT = 30;
export const MODERATE_RISK_MAX_PERCENT = 45;

// The ratio uses the monthly installment. A one-month loan is repaid in full at
// once, so its installment is the total repayment.

export const VERDICTS = {
  incomplete: { level: 'incomplete', label: 'Enter salary details' },
  low: { level: 'low', label: 'Good for Business (Low Risk)' },
  moderate: { level: 'moderate', label: 'Moderate Risk (Review Carefully)' },
  high: { level: 'high', label: 'High Risk (Not Recommended)' },
};

const roundMoney = (value) => Math.round(Number(value) * 100) / 100;

export const formatMoney = (value) =>
  `N$ ${Number(value || 0).toLocaleString('en-NA', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

// Blank or invalid input counts as zero.
export function parseAmount(value) {
  const amount = Number(String(value ?? '').replace(/[\s,]/g, ''));
  return Number.isFinite(amount) && amount > 0 ? amount : 0;
}

export function getLoanTermMonths(loanAmount) {
  const amount = Number(loanAmount) || 0;

  if (amount >= 20000) {
    return 3;
  }

  if (amount >= 10000) {
    return 2;
  }

  return 1;
}

export function calculateRepayment(principal, namfisaFeeRate = DEFAULT_NAMFISA_FEE_RATE) {
  const amount = Number(principal) || 0;
  const feeRate = Number.isFinite(Number(namfisaFeeRate))
    ? Number(namfisaFeeRate)
    : DEFAULT_NAMFISA_FEE_RATE;
  const termMonths = getLoanTermMonths(amount);
  const interest = roundMoney(amount * INTEREST_RATE);
  const namfisaFee = roundMoney(amount * feeRate);
  const totalRepayable = roundMoney(amount + interest + namfisaFee);

  return {
    principal: amount,
    termMonths,
    interest,
    namfisaFee,
    totalRepayable,
    monthlyInstallment: roundMoney(totalRepayable / termMonths),
    interestRate: INTEREST_RATE,
    namfisaFeeRate: feeRate,
  };
}

// The lowest of the tier limit, the tier's share of net salary, and the funds left to lend.
export function getSystemMaxLoan({ tierMaxLoanAmount, salaryLoanPercent, netSalary, poolRemaining }) {
  const limits = [
    { amount: Number(tierMaxLoanAmount) || 0, reason: 'the tier limit' },
    {
      amount: roundMoney((netSalary * (Number(salaryLoanPercent) || 0)) / 100),
      reason: `${salaryLoanPercent}% of net salary`,
    },
  ];

  if (Number.isFinite(Number(poolRemaining)) && poolRemaining !== null && poolRemaining !== '') {
    limits.push({ amount: Math.max(0, Number(poolRemaining)), reason: 'the funds available to lend' });
  }

  return limits.reduce((lowest, limit) => (limit.amount < lowest.amount ? limit : lowest));
}

// Largest whole-dollar loan, up to the ceiling, whose monthly installment stays
// within the low-risk share of net salary. Longer terms start at N$10,000 and
// N$20,000, so each term is searched separately.
export function getMaxLowRiskLoan({ netSalary, namfisaFeeRate, ceiling }) {
  const maxInstallment = (netSalary * LOW_RISK_MAX_PERCENT) / 100;
  const top = Math.floor(Number(ceiling) || 0);
  const bands = [
    [MIN_LOAN_AMOUNT, 9999],
    [10000, 19999],
    [20000, top],
  ];
  let best = 0;

  bands.forEach(([start, end]) => {
    let low = start;
    let high = Math.min(end, top);

    while (low <= high) {
      const middle = Math.floor((low + high) / 2);

      if (calculateRepayment(middle, namfisaFeeRate).monthlyInstallment <= maxInstallment) {
        best = Math.max(best, middle);
        low = middle + 1;
      } else {
        high = middle - 1;
      }
    }
  });

  return best;
}

export function assessAffordability({
  basicSalary,
  deductions = [],
  netSalaryOverride = null,
  loanAmount,
  storedRepayment = null,
  tier,
  poolRemaining = null,
  namfisaFeeRate = DEFAULT_NAMFISA_FEE_RATE,
  repaymentRecord = {},
}) {
  const basic = parseAmount(basicSalary);
  const totalDeductions = roundMoney(
    deductions.reduce((sum, deduction) => sum + parseAmount(deduction.amount), 0)
  );
  const calculatedNetSalary = roundMoney(basic - totalDeductions);
  const netSalary = netSalaryOverride === null
    ? calculatedNetSalary
    : roundMoney(Number(netSalaryOverride) || 0);

  const amount = parseAmount(loanAmount);
  // Use the figures stored on the application unless the admin tries a different amount.
  const repayment = storedRepayment && amount === Number(storedRepayment.principal)
    ? storedRepayment
    : calculateRepayment(amount, namfisaFeeRate);

  const result = {
    basicSalary: basic,
    totalDeductions,
    calculatedNetSalary,
    netSalary,
    loanAmount: amount,
    repayment,
    systemMax: null,
    ratioPercent: null,
    remainingIncome: null,
    recommendedMaxLoan: 0,
    reasons: [],
    verdict: VERDICTS.incomplete,
  };

  if (basic <= 0 || amount <= 0) {
    result.reasons.push('Enter the basic salary from the payslip to run the check.');
    return result;
  }

  const systemMax = getSystemMaxLoan({
    tierMaxLoanAmount: tier?.tierMaxLoanAmount,
    salaryLoanPercent: tier?.salaryLoanPercent,
    netSalary: Math.max(netSalary, 0),
    poolRemaining,
  });
  result.systemMax = systemMax;
  result.remainingIncome = roundMoney(netSalary - repayment.monthlyInstallment);
  result.recommendedMaxLoan = netSalary > 0
    ? getMaxLowRiskLoan({ netSalary, namfisaFeeRate, ceiling: systemMax.amount })
    : 0;

  const highRisk = [];
  const moderateRisk = [];

  if (netSalary <= 0) {
    highRisk.push('Deductions are equal to or more than the basic salary, so there is no net salary.');
  } else {
    result.ratioPercent = roundMoney((repayment.monthlyInstallment / netSalary) * 100);

    if (result.ratioPercent > MODERATE_RISK_MAX_PERCENT) {
      highRisk.push(
        `The monthly installment is ${result.ratioPercent}% of net salary, above the ${MODERATE_RISK_MAX_PERCENT}% limit.`
      );
    } else if (result.ratioPercent > LOW_RISK_MAX_PERCENT) {
      moderateRisk.push(
        `The monthly installment is ${result.ratioPercent}% of net salary, above the ${LOW_RISK_MAX_PERCENT}% low-risk level.`
      );
    }

    if (repayment.totalRepayable > netSalary) {
      highRisk.push('The total repayment is more than the net salary.');
    } else if (result.remainingIncome < 0) {
      highRisk.push('The monthly installment is more than the net salary.');
    }
  }

  if (amount < MIN_LOAN_AMOUNT) {
    highRisk.push(`The loan amount is below the minimum of ${formatMoney(MIN_LOAN_AMOUNT)}.`);
  } else if (netSalary > 0 && amount > systemMax.amount) {
    highRisk.push(
      `${formatMoney(amount)} is above the maximum of ${formatMoney(systemMax.amount)}, limited by ${systemMax.reason}.`
    );
  }

  const missed = Number(repaymentRecord.missedPaymentCount) || 0;
  const late = Number(repaymentRecord.latePaymentCount) || 0;

  if (missed > 0) {
    highRisk.push(`The customer has ${missed} missed installment${missed === 1 ? '' : 's'} on record.`);
  } else if (late > 0) {
    moderateRisk.push(`The customer has ${late} late installment${late === 1 ? '' : 's'} on record.`);
  }

  result.reasons = [...highRisk, ...moderateRisk];

  if (highRisk.length > 0) {
    result.verdict = VERDICTS.high;
  } else if (moderateRisk.length > 0) {
    result.verdict = VERDICTS.moderate;
  } else {
    result.verdict = VERDICTS.low;
    result.reasons = [
      `The monthly installment is ${result.ratioPercent}% of net salary and the loan is within the ${formatMoney(systemMax.amount)} maximum.`,
    ];
  }

  return result;
}
