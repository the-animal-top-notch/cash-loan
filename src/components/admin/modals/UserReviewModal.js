import { formatDate, paymentStatusClass, statusClass, userRiskClass } from '../../../pages/admin/adminFormatters';

function UserReviewModal({
  reviewUser,
  userReview,
  isLoadingUserReview,
  closeUserReviewModal,
  isUpdatingUser,
  handleUserStatusChange,
}) {
  if (!reviewUser) {
    return null;
  }

  return (
    <div
      className="admin-review-overlay"
      onClick={closeUserReviewModal}
      role="presentation"
    >
      <div
        className="admin-review-modal"
        onClick={(event) => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="admin-user-review-title"
      >
        <div className="admin-review-header">
          <div>
            <h2 id="admin-user-review-title">Review User Account</h2>
            <p>
              Review payment history, loan activity, and risk indicators before changing access.
            </p>
          </div>
          <button
            type="button"
            className="admin-review-close"
            onClick={closeUserReviewModal}
            disabled={isUpdatingUser}
            aria-label="Close"
          >
            ×
          </button>
        </div>

        {isLoadingUserReview || !userReview ? (
          <p className="admin-message">Loading user review...</p>
        ) : (
          <>
            <div className="admin-review-section">
              <h3>User Profile</h3>
              <div className="admin-review-grid">
                <div className="admin-review-item">
                  <span>Name</span>
                  <strong>{userReview.user.name}</strong>
                </div>
                <div className="admin-review-item">
                  <span>Email</span>
                  <strong>{userReview.user.email || '—'}</strong>
                </div>
                <div className="admin-review-item">
                  <span>Phone</span>
                  <strong>{userReview.user.phone}</strong>
                </div>
                <div className="admin-review-item">
                  <span>Account Status</span>
                  <strong>
                    {userReview.user.isActive ? 'Active' : 'Inactive'}
                  </strong>
                </div>
                <div className="admin-review-item">
                  <span>Region</span>
                  <strong>{userReview.user.region || '—'}</strong>
                </div>
                <div className="admin-review-item">
                  <span>Member Since</span>
                  <strong>{formatDate(userReview.user.memberSince)}</strong>
                </div>
              </div>
            </div>

            <div className={`admin-review-section ${userRiskClass(userReview.assessment.level)}`}>
              <div className="admin-user-risk-head">
                <div>
                  <h3>Deactivation Assessment</h3>
                  <p>{userReview.assessment.recommendation}</p>
                </div>
                <span className="admin-user-risk-badge">
                  {userReview.assessment.actionLabel}
                </span>
              </div>
              {userReview.assessment.factors.length > 0 && (
                <ul className="admin-user-risk-factors">
                  {userReview.assessment.factors.map((factor) => (
                    <li key={factor}>{factor}</li>
                  ))}
                </ul>
              )}
            </div>

            <div className="admin-review-section">
              <h3>Account Statistics</h3>
              <div className="admin-user-stats-grid">
                <article className="admin-user-stat-card">
                  <span>Late Payments</span>
                  <strong>{userReview.stats.latePayments}</strong>
                </article>
                <article className="admin-user-stat-card">
                  <span>Missed Payments</span>
                  <strong>{userReview.stats.missedPayments}</strong>
                </article>
                <article className="admin-user-stat-card">
                  <span>On-Time Payments</span>
                  <strong>{userReview.stats.onTimePayments}</strong>
                </article>
                <article className="admin-user-stat-card">
                  <span>Overdue Amount</span>
                  <strong>{userReview.stats.overdueAmountFormatted}</strong>
                </article>
                <article className="admin-user-stat-card">
                  <span>Active Loans</span>
                  <strong>{userReview.stats.activeLoans}</strong>
                </article>
                <article className="admin-user-stat-card">
                  <span>Rejected Applications</span>
                  <strong>{userReview.stats.rejectedApplications}</strong>
                </article>
                <article className="admin-user-stat-card">
                  <span>Open Issues</span>
                  <strong>{userReview.stats.openIssues}</strong>
                </article>
                <article className="admin-user-stat-card">
                  <span>Approval Rate</span>
                  <strong>{userReview.stats.approvalRate}%</strong>
                </article>
              </div>
              {userReview.nextDuePayment && (
                <p className="admin-review-note">
                  Next payment of {userReview.nextDuePayment.amountFormatted} due on{' '}
                  {formatDate(userReview.nextDuePayment.dueDate)}.
                </p>
              )}
            </div>

            <div className="admin-review-section">
              <h3>Payment History</h3>
              {userReview.paymentHistory.length === 0 ? (
                <p className="admin-review-note">No payment schedule recorded for this user yet.</p>
              ) : (
                <div className="admin-user-payment-list">
                  {userReview.paymentHistory.map((payment) => (
                    <article key={payment.id} className="admin-user-payment-item">
                      <div>
                        <strong>Installment {payment.installmentNumber}</strong>
                        <small>Due {formatDate(payment.dueDate)}</small>
                      </div>
                      <div className="admin-user-payment-meta">
                        <span>{payment.amountFormatted}</span>
                        <span className={paymentStatusClass(payment.displayStatus)}>
                          {payment.displayStatus}
                        </span>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>

            <div className="admin-review-section">
              <h3>Recent Loan Applications</h3>
              {userReview.recentApplications.length === 0 ? (
                <p className="admin-review-note">No loan applications submitted yet.</p>
              ) : (
                <div className="admin-user-payment-list">
                  {userReview.recentApplications.map((application) => (
                    <article key={application.id} className="admin-user-payment-item">
                      <div>
                        <strong>{application.loanAmountFormatted}</strong>
                        <small>{formatDate(application.submittedAt)}</small>
                      </div>
                      <span className={statusClass(application.displayStatus)}>
                        {application.displayStatus}
                      </span>
                    </article>
                  ))}
                </div>
              )}
            </div>

            <div className="admin-review-actions">
              <button
                type="button"
                className="admin-btn admin-btn--ghost"
                onClick={closeUserReviewModal}
                disabled={isUpdatingUser}
              >
                Close
              </button>
              {userReview.user.isActive ? (
                <button
                  type="button"
                  className="admin-btn admin-btn--danger"
                  onClick={() => handleUserStatusChange(false)}
                  disabled={isUpdatingUser}
                >
                  {isUpdatingUser ? 'Saving...' : 'Deactivate User'}
                </button>
              ) : (
                <button
                  type="button"
                  className="admin-btn admin-btn--primary"
                  onClick={() => handleUserStatusChange(true)}
                  disabled={isUpdatingUser}
                >
                  {isUpdatingUser ? 'Saving...' : 'Activate User'}
                </button>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default UserReviewModal;
