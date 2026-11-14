import AdminPagination from '../AdminPagination';
import { formatDate, issueStatusClass } from '../../../pages/admin/adminFormatters';

function IssuesSection({
  isLoading,
  issues,
  pagination,
  page,
  setPage,
  openIssueModal,
}) {
  return (
    <section className="admin-panel">
      <div className="admin-panel-head">
        <div>
          <h2>Reported Issues</h2>
          <p>
            {isLoading
              ? 'Loading issues...'
              : pagination.total === 0
                ? 'No issues reported yet.'
                : `${pagination.total} issue${pagination.total === 1 ? '' : 's'} reported.`}
          </p>
        </div>
      </div>

      {isLoading ? (
        <p className="admin-message">Loading issues...</p>
      ) : (
        <>
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Reporter</th>
                  <th>Issue Type</th>
                  <th>Description</th>
                  <th>Reported</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {issues.length === 0 ? (
                  <tr>
                    <td colSpan="6">No issues found.</td>
                  </tr>
                ) : (
                  issues.map((issue) => (
                    <tr key={issue.id}>
                      <td data-label="Reporter" className="admin-table-cell--wide">
                        <div className="admin-applicant">
                          <span className="admin-applicant-avatar">{issue.reporter.initials}</span>
                          <div>
                            <strong>{issue.reporter.name}</strong>
                            <small>{issue.reporter.email || issue.reporter.phone}</small>
                          </div>
                        </div>
                      </td>
                      <td data-label="Issue Type">{issue.issueType}</td>
                      <td data-label="Description" className="admin-issue-description">
                        {issue.description}
                      </td>
                      <td data-label="Reported">{formatDate(issue.reportedAt)}</td>
                      <td data-label="Status">
                        <span className={issueStatusClass(issue.displayStatus)}>
                          {issue.displayStatus}
                        </span>
                      </td>
                      <td data-label="Actions">
                        <button
                          type="button"
                          className="admin-action-link"
                          onClick={() => openIssueModal(issue)}
                        >
                          Manage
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
            shownCount={issues.length}
            total={pagination.total}
            label="issues"
          />
        </>
      )}
    </section>
  );
}

export default IssuesSection;
