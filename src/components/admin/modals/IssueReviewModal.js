import SecureMedia from '../../SecureMedia';
import { ISSUE_STATUS_OPTIONS } from '../../../pages/admin/adminConstants';
import { formatDate } from '../../../pages/admin/adminFormatters';

function IssueReviewModal({
  reviewIssue,
  closeIssueModal,
  isUpdatingIssue,
  issueUpdateForm,
  setIssueUpdateForm,
  handleIssueUpdate,
}) {
  if (!reviewIssue) {
    return null;
  }

  return (
    <div
      className="admin-review-overlay"
      onClick={closeIssueModal}
      role="presentation"
    >
      <div
        className="admin-review-modal"
        onClick={(event) => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="admin-issue-title"
      >
        <div className="admin-review-header">
          <div>
            <h2 id="admin-issue-title">Manage Issue Report</h2>
            <p>Review the issue details, update its status, and leave a comment for the user.</p>
          </div>
          <button
            type="button"
            className="admin-review-close"
            onClick={closeIssueModal}
            disabled={isUpdatingIssue}
            aria-label="Close"
          >
            ×
          </button>
        </div>

        <div className="admin-review-section">
          <h3>Reporter</h3>
          <div className="admin-review-grid">
            <div className="admin-review-item">
              <span>Name</span>
              <strong>{reviewIssue.reporter.name}</strong>
            </div>
            <div className="admin-review-item">
              <span>Email</span>
              <strong>{reviewIssue.reporter.email || '—'}</strong>
            </div>
            <div className="admin-review-item">
              <span>Phone</span>
              <strong>{reviewIssue.reporter.phone || '—'}</strong>
            </div>
            <div className="admin-review-item">
              <span>Reported</span>
              <strong>{formatDate(reviewIssue.reportedAt)}</strong>
            </div>
          </div>
        </div>

        <div className="admin-review-section">
          <h3>Issue Details</h3>
          <div className="admin-review-grid">
            <div className="admin-review-item">
              <span>Type</span>
              <strong>{reviewIssue.issueType}</strong>
            </div>
            <div className="admin-review-item">
              <span>Current Status</span>
              <strong>{reviewIssue.displayStatus}</strong>
            </div>
          </div>
          <p className="admin-review-note">{reviewIssue.description}</p>
        </div>

        {reviewIssue.imageUrl && (
          <div className="admin-review-section">
            <h3>Attachment</h3>
            <SecureMedia
              className="admin-issue-image"
              path={reviewIssue.imageUrl}
              alt="Issue attachment"
            />
          </div>
        )}

        <form className="admin-review-section admin-issue-form" onSubmit={handleIssueUpdate}>
          <h3>Update Issue</h3>

          <div className="admin-issue-fields">
            <div className="admin-issue-status-picker">
              <div className="admin-issue-field-head">
                <span className="admin-issue-field-label">Status</span>
                <span className="admin-issue-field-hint">Choose where this issue sits in the workflow</span>
              </div>
              <div className="admin-issue-status-options" role="radiogroup" aria-label="Issue status">
                {ISSUE_STATUS_OPTIONS.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    role="radio"
                    aria-checked={issueUpdateForm.status === option.value}
                    className={`admin-issue-status-option admin-issue-status-option--${option.value}${
                      issueUpdateForm.status === option.value ? ' is-active' : ''
                    }`}
                    onClick={() =>
                      setIssueUpdateForm((current) => ({
                        ...current,
                        status: option.value,
                      }))
                    }
                    disabled={isUpdatingIssue}
                  >
                    <span className="admin-issue-status-option-label">{option.label}</span>
                    <span className="admin-issue-status-option-copy">{option.description}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="admin-issue-comment-field">
              <div className="admin-issue-field-head">
                <span className="admin-issue-field-label">Comment to user</span>
                <span className="admin-issue-field-hint">
                  Visible to the reporter on their dashboard
                </span>
              </div>
              <div className="admin-issue-comment-box">
                <textarea
                  className="admin-issue-comment-input"
                  rows="4"
                  value={issueUpdateForm.adminComment}
                  onChange={(event) =>
                    setIssueUpdateForm((current) => ({
                      ...current,
                      adminComment: event.target.value,
                    }))
                  }
                  placeholder="Share an update, next steps, or resolution details with the user..."
                  disabled={isUpdatingIssue}
                  maxLength={5000}
                />
                <div className="admin-issue-comment-footer">
                  <span>{issueUpdateForm.adminComment.length}/5000</span>
                </div>
              </div>
            </div>
          </div>

          <div className="admin-review-actions">
            <button
              type="button"
              className="admin-btn admin-btn--ghost"
              onClick={closeIssueModal}
              disabled={isUpdatingIssue}
            >
              Close
            </button>
            <button
              type="submit"
              className="admin-btn admin-btn--primary"
              disabled={isUpdatingIssue}
            >
              {isUpdatingIssue ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default IssueReviewModal;
