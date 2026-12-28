import AdminPagination from '../AdminPagination';
import { formatDate, statusClass } from '../../../pages/admin/adminFormatters';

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
}) {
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
          </div>
        </div>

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
