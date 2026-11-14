import { SUGGESTION_STATUS_OPTIONS } from '../../../pages/admin/adminConstants';
import { formatDate } from '../../../pages/admin/adminFormatters';

function SuggestionReviewModal({
  reviewSuggestion,
  closeSuggestionModal,
  isUpdatingSuggestion,
  suggestionUpdateForm,
  setSuggestionUpdateForm,
  handleSuggestionUpdate,
}) {
  if (!reviewSuggestion) {
    return null;
  }

  return (
    <div
      className="admin-review-overlay"
      onClick={closeSuggestionModal}
      role="presentation"
    >
      <div
        className="admin-review-modal"
        onClick={(event) => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="admin-suggestion-title"
      >
        <div className="admin-review-header">
          <div>
            <h2 id="admin-suggestion-title">Review Suggestion</h2>
            <p>Review the user suggestion and update its status for follow-up.</p>
          </div>
          <button
            type="button"
            className="admin-review-close"
            onClick={closeSuggestionModal}
            disabled={isUpdatingSuggestion}
            aria-label="Close"
          >
            ×
          </button>
        </div>

        <div className="admin-review-section">
          <h3>Submitted By</h3>
          <div className="admin-review-grid">
            <div className="admin-review-item">
              <span>Name</span>
              <strong>{reviewSuggestion.submitter.name}</strong>
            </div>
            <div className="admin-review-item">
              <span>Email</span>
              <strong>{reviewSuggestion.submitter.email || '—'}</strong>
            </div>
            <div className="admin-review-item">
              <span>Phone</span>
              <strong>{reviewSuggestion.submitter.phone || '—'}</strong>
            </div>
            <div className="admin-review-item">
              <span>Submitted</span>
              <strong>{formatDate(reviewSuggestion.submittedAt)}</strong>
            </div>
          </div>
        </div>

        <div className="admin-review-section">
          <h3>Suggestion</h3>
          <p className="admin-review-note">{reviewSuggestion.suggestion}</p>
        </div>

        <form
          className="admin-review-section admin-issue-form"
          onSubmit={handleSuggestionUpdate}
        >
          <h3>Update Suggestion</h3>

          <div className="admin-issue-fields">
            <div className="admin-issue-status-picker">
              <div className="admin-issue-field-head">
                <span className="admin-issue-field-label">Status</span>
                <span className="admin-issue-field-hint">
                  Mark whether this idea is still open, reviewed, or implemented
                </span>
              </div>
              <div
                className="admin-issue-status-options"
                role="radiogroup"
                aria-label="Suggestion status"
              >
                {SUGGESTION_STATUS_OPTIONS.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    role="radio"
                    aria-checked={suggestionUpdateForm.status === option.value}
                    className={`admin-issue-status-option${
                      suggestionUpdateForm.status === option.value ? ' is-active' : ''
                    }`}
                    onClick={() =>
                      setSuggestionUpdateForm((current) => ({
                        ...current,
                        status: option.value,
                      }))
                    }
                    disabled={isUpdatingSuggestion}
                  >
                    <span className="admin-issue-status-option-label">{option.label}</span>
                    <span className="admin-issue-status-option-copy">{option.description}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="admin-issue-comment-field">
              <div className="admin-issue-field-head">
                <span className="admin-issue-field-label">Admin note</span>
                <span className="admin-issue-field-hint">
                  Optional note visible to the user on their suggestion history
                </span>
              </div>
              <div className="admin-issue-comment-box">
                <textarea
                  className="admin-issue-comment-input"
                  rows="4"
                  value={suggestionUpdateForm.adminComment}
                  onChange={(event) =>
                    setSuggestionUpdateForm((current) => ({
                      ...current,
                      adminComment: event.target.value,
                    }))
                  }
                  placeholder="Add an internal or user-facing note about this suggestion..."
                  disabled={isUpdatingSuggestion}
                  maxLength={5000}
                />
                <div className="admin-issue-comment-footer">
                  <span>{suggestionUpdateForm.adminComment.length}/5000</span>
                </div>
              </div>
            </div>
          </div>

          <div className="admin-review-actions">
            <button
              type="button"
              className="admin-btn admin-btn--ghost"
              onClick={closeSuggestionModal}
              disabled={isUpdatingSuggestion}
            >
              Close
            </button>
            <button
              type="submit"
              className="admin-btn admin-btn--primary"
              disabled={isUpdatingSuggestion}
            >
              {isUpdatingSuggestion ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default SuggestionReviewModal;
