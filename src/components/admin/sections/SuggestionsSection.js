import AdminPagination from '../AdminPagination';
import { formatDate, suggestionStatusClass } from '../../../pages/admin/adminFormatters';

function SuggestionsSection({
  isLoading,
  suggestions,
  pagination,
  page,
  setPage,
  openSuggestionModal,
}) {
  return (
    <section className="admin-panel">
      <div className="admin-panel-head">
        <div>
          <h2>System Suggestions</h2>
          <p>
            {isLoading
              ? 'Loading suggestions...'
              : pagination.total === 0
                ? 'No suggestions submitted yet.'
                : `${pagination.total} suggestion${pagination.total === 1 ? '' : 's'} submitted.`}
          </p>
        </div>
      </div>

      {isLoading ? (
        <p className="admin-message">Loading suggestions...</p>
      ) : (
        <>
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Submitted By</th>
                  <th>Suggestion</th>
                  <th>Submitted</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {suggestions.length === 0 ? (
                  <tr>
                    <td colSpan="5">No suggestions found.</td>
                  </tr>
                ) : (
                  suggestions.map((suggestion) => (
                    <tr key={suggestion.id}>
                      <td data-label="Submitted By" className="admin-table-cell--wide">
                        <div className="admin-applicant">
                          <span className="admin-applicant-avatar">
                            {suggestion.submitter.initials}
                          </span>
                          <div>
                            <strong>{suggestion.submitter.name}</strong>
                            <small>
                              {suggestion.submitter.email || suggestion.submitter.phone}
                            </small>
                          </div>
                        </div>
                      </td>
                      <td data-label="Suggestion" className="admin-issue-description">
                        {suggestion.suggestion}
                      </td>
                      <td data-label="Submitted">{formatDate(suggestion.submittedAt)}</td>
                      <td data-label="Status">
                        <span className={suggestionStatusClass(suggestion.displayStatus)}>
                          {suggestion.displayStatus}
                        </span>
                      </td>
                      <td data-label="Actions">
                        <button
                          type="button"
                          className="admin-action-link"
                          onClick={() => openSuggestionModal(suggestion)}
                        >
                          Review
                        </button>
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
            shownCount={suggestions.length}
            total={pagination.total}
            label="suggestions"
          />
        </>
      )}
    </section>
  );
}

export default SuggestionsSection;
