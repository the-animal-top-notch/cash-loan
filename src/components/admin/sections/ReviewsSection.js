import AdminPagination from '../AdminPagination';
import { formatCurrency, formatDate, statusClass } from '../../../pages/admin/adminFormatters';

function buildAdminDeductionSchedule(firstDate, termMonths) {
  const months = Number(termMonths) || 0;
  const date = String(firstDate || '').trim();

  if (!months || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return [];
  }

  const [year, month, day] = date.split('-').map(Number);
  const parsed = new Date(year, month - 1, day);

  if (
    parsed.getFullYear() !== year
    || parsed.getMonth() !== month - 1
    || parsed.getDate() !== day
  ) {
    return [];
  }

  return Array.from({ length: months }, (_, index) => {
    const totalMonths = (month - 1) + index;
    const nextYear = year + Math.floor(totalMonths / 12);
    const nextMonthIndex = totalMonths % 12;
    const daysInMonth = new Date(nextYear, nextMonthIndex + 1, 0).getDate();
    const nextDay = Math.min(day, daysInMonth);
    return `${nextYear}-${String(nextMonthIndex + 1).padStart(2, '0')}-${String(nextDay).padStart(2, '0')}`;
  });
}

function ReviewsSection({
  isLoading,
  applications,
  pagination,
  page,
  setPage,
  canManageAdmins,
  lendingPool,
  lendingPoolInput,
  setLendingPoolInput,
  isSavingLendingPool,
  handleUpdateLendingPool,
  loanFees,
  namfisaFeeInput,
  setNamfisaFeeInput,
  isSavingLoanFees,
  handleUpdateLoanFees,
  isExportingAll,
  handleDownloadAllApplications,
  exportingUserId,
  handleDownloadUserApplications,
  openReviewModal,
  showLoanForm,
  loanForm,
  loanClients,
  isLoadingLoanClients,
  isCreatingLoan,
  loanDocuments,
  loanDocumentFields,
  handleToggleLoanForm,
  handleLoanFormChange,
  handleLoanClientChange,
  handleLoanDocumentChange,
  handleCreateLoan,
}) {
  const loanAmount = Number(loanForm.loanAmount) || 0;
  const loanTermMonths = loanAmount >= 20000 ? 3 : loanAmount >= 10000 ? 2 : 1;
  const namfisaFeeRate = Number(loanFees?.namfisaFeeRate);
  const resolvedNamfisaRate = Number.isFinite(namfisaFeeRate) ? namfisaFeeRate : 0.0103;
  const namfisaFeePercent = loanFees?.namfisaFeePercent ?? Math.round(resolvedNamfisaRate * 10000) / 100;
  const roundMoney = (value) => Math.round(Number(value) * 100) / 100;
  const namfisaFee = loanAmount ? roundMoney(loanAmount * resolvedNamfisaRate) : 0;
  const interestAmount = loanAmount ? roundMoney(loanAmount * 0.3) : 0;
  const totalRepayable = loanAmount
    ? roundMoney(loanAmount + interestAmount + namfisaFee)
    : 0;
  const monthlyPayment = loanAmount && loanTermMonths ? roundMoney(totalRepayable / loanTermMonths) : 0;
  const deductionSchedule = buildAdminDeductionSchedule(loanForm.firstDeductionDate, loanAmount ? loanTermMonths : 0);
  return (
    <>
      <section className="admin-lending-pool-card">
        <div className="admin-lending-pool-head">
          <div>
            <h2>Available to Loan</h2>
            <p>Set how much capital is available for new loan applications.</p>
          </div>
        </div>

        {lendingPool ? (
          <>
            <div className="admin-lending-pool-metrics admin-lending-pool-metrics--single">
              <article className="admin-lending-pool-metric admin-lending-pool-metric--highlight">
                <span>Available to Loan</span>
                <strong>{lendingPool.availableAmountFormatted}</strong>
              </article>
            </div>

            {canManageAdmins && (
              <form className="admin-lending-pool-form" onSubmit={handleUpdateLendingPool}>
                <label htmlFor="lending-pool-available">
                  Update available to loan
                  <input
                    id="lending-pool-available"
                    type="number"
                    min="0"
                    step="100"
                    value={lendingPoolInput}
                    onChange={(event) => setLendingPoolInput(event.target.value)}
                    disabled={isSavingLendingPool}
                    required
                  />
                </label>
                <button
                  type="submit"
                  className="admin-btn admin-btn--primary"
                  disabled={isSavingLendingPool}
                >
                  {isSavingLendingPool ? 'Saving...' : 'Save Amount'}
                </button>
              </form>
            )}
          </>
        ) : (
          <p className="admin-message">Loading lending availability...</p>
        )}
      </section>

      <section className="admin-lending-pool-card">
        <div className="admin-lending-pool-head">
          <div>
            <h2>NAMFISA Fee</h2>
            <p>Set the NAMFISA fee percentage applied to new loan applications.</p>
          </div>
        </div>

        {loanFees ? (
          <>
            <div className="admin-lending-pool-metrics admin-lending-pool-metrics--single">
              <article className="admin-lending-pool-metric admin-lending-pool-metric--highlight">
                <span>Current NAMFISA Fee</span>
                <strong>{loanFees.namfisaFeePercentFormatted}</strong>
              </article>
            </div>

            {canManageAdmins && (
              <form className="admin-lending-pool-form" onSubmit={handleUpdateLoanFees}>
                <label htmlFor="namfisa-fee-percent">
                  Update NAMFISA fee (%)
                  <input
                    id="namfisa-fee-percent"
                    type="number"
                    min="0"
                    max="100"
                    step="0.01"
                    value={namfisaFeeInput}
                    onChange={(event) => setNamfisaFeeInput(event.target.value)}
                    disabled={isSavingLoanFees}
                    required
                  />
                </label>
                <button
                  type="submit"
                  className="admin-btn admin-btn--primary"
                  disabled={isSavingLoanFees}
                >
                  {isSavingLoanFees ? 'Saving...' : 'Save Fee'}
                </button>
              </form>
            )}
          </>
        ) : (
          <p className="admin-message">Loading NAMFISA fee...</p>
        )}
      </section>

      <section className="admin-panel">
        <div className="admin-panel-head">
          <div>
            <h2>Loan Applications</h2>
            <p>
              {isLoading
                ? 'Loading applications...'
                : pagination.total === 0
                  ? 'No loan applications to review.'
                  : `${pagination.total} application${pagination.total === 1 ? '' : 's'} submitted.`}
            </p>
          </div>
          <div className="admin-panel-actions">
            <button
              type="button"
              className="admin-btn"
              onClick={handleDownloadAllApplications}
              disabled={isLoading || isExportingAll || pagination.total === 0}
            >
              {isExportingAll ? 'Downloading...' : 'Download All Records'}
            </button>
            <button
              type="button"
              className="admin-btn admin-btn--primary"
              onClick={handleToggleLoanForm}
              disabled={isCreatingLoan}
            >
              {showLoanForm ? 'Cancel' : 'Create Loan'}
            </button>
          </div>
        </div>

        {showLoanForm && (
          <form className="admin-form" onSubmit={handleCreateLoan}>
            <p className="admin-review-note admin-client-form-note">
              Create a loan for an existing client. They must accept it on their dashboard. Once they
              accept, the loan is approved. No SMS is sent when you create the loan.
            </p>
            <div className="admin-form-grid">
              <label>
                Find client
                <select
                  name="userId"
                  value={loanForm.userId}
                  onChange={handleLoanClientChange}
                  disabled={isCreatingLoan || isLoadingLoanClients}
                  required
                >
                  <option value="">
                    {isLoadingLoanClients ? 'Loading clients...' : 'Select a client'}
                  </option>
                  {loanClients.map((client) => {
                    const unavailable = !client.isActive || client.isLoanBlocked;
                    const statusNote = !client.isActive
                      ? ' — deactivated'
                      : client.isLoanBlocked
                        ? ' — blocked from loans'
                        : '';

                    return (
                      <option key={client.id} value={client.id} disabled={unavailable}>
                        {client.name} — {client.phone || 'No phone'}{statusNote}
                      </option>
                    );
                  })}
                </select>
              </label>
              <label>
                Phone
                <input type="text" value={loanForm.clientPhone} readOnly disabled />
              </label>
              <label>
                Region
                <input type="text" value={loanForm.clientRegion} readOnly disabled />
              </label>
              <label>
                Town
                <input type="text" value={loanForm.clientTown} readOnly disabled />
              </label>
            </div>
            <div className="admin-form-grid">
              <label>
                Monthly salary (N$)
                <input
                  name="monthlySalary"
                  type="number"
                  min="1"
                  step="any"
                  value={loanForm.monthlySalary}
                  onChange={handleLoanFormChange}
                  disabled={isCreatingLoan}
                  required
                />
              </label>
              <label>
                Loan amount (N$)
                <input
                  name="loanAmount"
                  type="number"
                  min="500"
                  step="1"
                  value={loanForm.loanAmount}
                  onChange={handleLoanFormChange}
                  disabled={isCreatingLoan}
                  required
                />
              </label>
              <label>
                Repayment term
                <input
                  type="text"
                  value={loanAmount ? `${loanTermMonths} month${loanTermMonths === 1 ? '' : 's'}` : 'Set by the loan amount'}
                  readOnly
                  disabled
                />
              </label>
              <label>
                Month 1 deduction date
                <input
                  name="firstDeductionDate"
                  type="date"
                  value={loanForm.firstDeductionDate || ''}
                  onChange={handleLoanFormChange}
                  disabled={isCreatingLoan}
                  required
                />
              </label>
              {deductionSchedule.slice(1).map((dateValue, index) => (
                <label key={`loan-deduction-${index + 2}`}>
                  Month {index + 2} deduction date
                  <input type="date" value={dateValue} readOnly disabled />
                </label>
              ))}
              <label>
                Receive funds by
                <select
                  name="payoutMethod"
                  value={loanForm.payoutMethod}
                  onChange={handleLoanFormChange}
                  disabled={isCreatingLoan}
                  required
                >
                  <option value="">Select an option</option>
                  <option value="account_transfer">Account Transfer</option>
                  <option value="eft">EFT</option>
                </select>
              </label>
              <label>
                Interest (30%)
                <input
                  type="text"
                  value={loanAmount ? formatCurrency(interestAmount) : 'Set by the loan amount'}
                  readOnly
                  disabled
                />
              </label>
              <label>
                NAMFISA fee ({namfisaFeePercent}%)
                <input
                  type="text"
                  value={loanAmount ? formatCurrency(namfisaFee) : 'Set by the loan amount'}
                  readOnly
                  disabled
                />
              </label>
              <label>
                Monthly payment
                <input
                  type="text"
                  value={loanAmount ? formatCurrency(monthlyPayment) : 'Set by the loan amount'}
                  readOnly
                  disabled
                />
              </label>
            </div>
            <div className="admin-form-grid">
              {loanDocumentFields.map((field) => {
                const document = loanDocuments[field.key];

                return (
                  <div key={field.key} className="admin-loan-doc">
                    <label>
                      {field.label}
                      <input
                        type="file"
                        accept="application/pdf,.pdf"
                        onChange={(event) => handleLoanDocumentChange(field.key, event)}
                        disabled={isCreatingLoan}
                      />
                      <small className="admin-field-hint">
                        {document ? document.name : 'PDF, up to 5MB'}
                      </small>
                    </label>
                    {document?.previewUrl ? (
                      <div className="admin-loan-doc-preview">
                        <a
                          href={document.previewUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="admin-action-link"
                        >
                          Open PDF
                        </a>
                        <iframe
                          src={document.previewUrl}
                          title={`${field.label} preview`}
                          className="admin-review-doc-frame"
                        />
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
            <button type="submit" className="admin-btn admin-btn--primary" disabled={isCreatingLoan}>
              {isCreatingLoan ? 'Creating...' : 'Create Loan'}
            </button>
          </form>
        )}

        {isLoading ? (
          <p className="admin-message">Loading applications...</p>
        ) : (
          <>
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Applicant</th>
                    <th>Loan Amount</th>
                    <th>Purpose</th>
                    <th>Submission Date</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {applications.length === 0 ? (
                    <tr>
                      <td colSpan="6">No applications found.</td>
                    </tr>
                  ) : (
                    applications.map((application) => (
                      <tr key={application.id}>
                        <td data-label="Applicant" className="admin-table-cell--wide">
                          <div className="admin-applicant">
                            <span className="admin-applicant-avatar">{application.applicant.initials}</span>
                            <div>
                              <strong>{application.applicant.name}</strong>
                              <small>{application.applicant.phone || '—'}</small>
                            </div>
                          </div>
                        </td>
                        <td data-label="Loan Amount">
                          <strong>{application.loanAmountFormatted}</strong>
                          <small>{application.termLabel}</small>
                        </td>
                        <td data-label="Purpose">{application.purpose}</td>
                        <td data-label="Submitted">{formatDate(application.submissionDate)}</td>
                        <td data-label="Status">
                          <span className={statusClass(application.displayStatus)}>
                            {application.displayStatus}
                          </span>
                          {['approved', 'active'].includes(application.status)
                            && !application.proofOfPaymentUrl && (
                            <small className="admin-proof-missing">No proof of payment</small>
                          )}
                        </td>
                        <td data-label="Actions">
                          <div className="admin-table-actions">
                            <button
                              type="button"
                              className="admin-action-link"
                              onClick={() => openReviewModal(application)}
                            >
                              {['active', 'closed'].includes(application.status)
                                ? 'Payments'
                                : 'Review'}
                            </button>
                            <button
                              type="button"
                              className="admin-action-link"
                              onClick={() => handleDownloadUserApplications(application)}
                              disabled={exportingUserId === application.applicant.id}
                            >
                              {exportingUserId === application.applicant.id ? 'Downloading...' : 'Download User'}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <AdminPagination
              page={page}
              setPage={setPage}
              totalPages={pagination.totalPages}
              shownCount={applications.length}
              total={pagination.total}
              label="applications"
            />
          </>
        )}
      </section>
    </>
  );
}

export default ReviewsSection;
