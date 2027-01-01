import SecureMedia from '../../SecureMedia';
import SecureDocumentPreview from '../../SecureDocumentPreview';
import AffordabilityCheckPanel from '../AffordabilityCheckPanel';
import { formatDate, statusClass } from '../../../pages/admin/adminFormatters';

function LoanReviewModal({
  reviewApplication,
  closeReviewModal,
  isUpdatingApplication,
  namfisaFeeRate,
  poolRemaining,
  deductionDates,
  handleFirstDeductionDateChange,
  proofOfPaymentName,
  proofOfPaymentPreview,
  handleProofOfPaymentChange,
  clearProofOfPayment,
  isSavingProof,
  handleSaveProofOfPayment,
  additionalImageDrafts,
  handleAdditionalImageChange,
  handleSaveAdditionalImage,
  savingAdditionalImageSlot,
  isLoadingPayments,
  loanPayments,
  paymentSummary,
  markingPaymentId,
  handleMarkPaymentReceived,
  isExportingApplication,
  handleDownloadApplicationRecord,
  handleReviewDecision,
}) {
  if (!reviewApplication) {
    return null;
  }

  const isApprovedLoan = ['approved', 'active', 'closed'].includes(reviewApplication.status);
  const hasProofOfPayment = Boolean(reviewApplication.proofOfPaymentUrl);
  const isBusy = isUpdatingApplication || isSavingProof || Boolean(savingAdditionalImageSlot);
  const additionalImages = reviewApplication.additionalImages || [];

  return (
    <div
      className="admin-review-overlay"
      onClick={closeReviewModal}
      role="presentation"
    >
      <div
        className="admin-review-modal"
        onClick={(event) => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="admin-review-title"
      >
        <div className="admin-review-header">
          <div>
            <h2 id="admin-review-title">Review Loan Application</h2>
            <p>
              Review all application details before approving or rejecting.
            </p>
          </div>
          <button
            type="button"
            className="admin-review-close"
            onClick={closeReviewModal}
            disabled={isBusy}
            aria-label="Close"
          >
            ×
          </button>
        </div>

        <div className="admin-review-section">
          <h3>Applicant</h3>
          <div className="admin-review-grid">
            <div className="admin-review-item">
              <span>Name</span>
              <strong>{reviewApplication.applicant.name}</strong>
            </div>
            <div className="admin-review-item">
              <span>Phone</span>
              <strong>{reviewApplication.applicant.phone || '—'}</strong>
            </div>
            <div className="admin-review-item">
              <span>Submitted</span>
              <strong>{formatDate(reviewApplication.submissionDate)}</strong>
            </div>
          </div>
        </div>

        <div className="admin-review-section">
          <h3>Loan Details</h3>
          <div className="admin-review-grid">
            <div className="admin-review-item">
              <span>Loan Amount</span>
              <strong>{reviewApplication.loanAmountFormatted}</strong>
            </div>
            <div className="admin-review-item">
              <span>Repayment Term</span>
              <strong>{reviewApplication.termLabel}</strong>
            </div>
            <div className="admin-review-item">
              <span>Purpose</span>
              <strong>{reviewApplication.purpose}</strong>
            </div>
            <div className="admin-review-item">
              <span>Payout Method</span>
              <strong>{reviewApplication.payoutMethodLabel || 'Not specified'}</strong>
            </div>
            <div className="admin-review-item">
              <span>Status</span>
              <strong>{reviewApplication.displayStatus}</strong>
            </div>
            <div className="admin-review-item">
              <span>Total Interest</span>
              <strong>{reviewApplication.interestAmountFormatted}</strong>
            </div>
            <div className="admin-review-item">
              <span>NAMFISA Fee</span>
              <strong>{reviewApplication.namfisaFeeFormatted}</strong>
            </div>
            <div className="admin-review-item admin-review-item--highlight">
              <span>Total Repayable</span>
              <strong>{reviewApplication.totalRepayableFormatted}</strong>
            </div>
            <div className="admin-review-item admin-review-item--highlight">
              <span>Monthly Payment</span>
              <strong>{reviewApplication.monthlyPaymentFormatted}</strong>
            </div>
          </div>
        </div>

        {reviewApplication.status === 'awaiting_acceptance' && (
          <div className="admin-review-section">
            <h3>Waiting for the client</h3>
            <p className="admin-review-note">
              This loan was created for the client and is waiting for them to accept it. No SMS has
              been sent. Once the client accepts, the loan is approved.
            </p>
          </div>
        )}

        {reviewApplication.status === 'submitted' && (
          <>
            <div className="admin-review-section">
              <h3>Deduction Dates</h3>
              <p className="admin-review-note">
                Set the Month 1 deduction date. Later months are generated automatically using the
                same day each following month.
              </p>

              <div className="admin-deduction-dates">
                <label className="admin-deduction-date-field">
                  <span>Month 1 deduction date</span>
                  <input
                    type="date"
                    value={deductionDates[0] || ''}
                    onChange={(event) => handleFirstDeductionDateChange(event.target.value)}
                    disabled={isUpdatingApplication}
                    required
                  />
                </label>

                {deductionDates.slice(1).map((dateValue, index) => (
                  <label
                    key={`deduction-date-${index + 2}`}
                    className="admin-deduction-date-field admin-deduction-date-field--auto"
                  >
                    <span>Month {index + 2} deduction date (auto)</span>
                    <input
                      type="date"
                      value={dateValue || ''}
                      readOnly
                      disabled
                    />
                  </label>
                ))}
              </div>
            </div>
          </>
        )}

        {reviewApplication.deductionDates?.length > 0 && reviewApplication.status !== 'submitted' && (
          <div className="admin-review-section">
            <h3>Scheduled Deduction Dates</h3>
            <div className="admin-review-grid">
              {reviewApplication.deductionDates.map((deductionDate) => (
                <div key={deductionDate.installmentNumber} className="admin-review-item">
                  <span>Month {deductionDate.installmentNumber}</span>
                  <strong>{deductionDate.dueDateFormatted}</strong>
                </div>
              ))}
            </div>
          </div>
        )}

        {isApprovedLoan && (
          <div className="admin-review-section">
            <h3>Proof of Payment</h3>
            <p className="admin-review-note">
              {hasProofOfPayment
                ? 'Proof of payment is saved. Choose another image to replace it.'
                : `Attach the proof of payment at any time once the loan has been paid out. The applicant will receive an SMS confirming payment to their account or EFT${
                  reviewApplication.status === 'approved' ? ', and the loan will move to Active' : ''
                }.`}
            </p>

            {hasProofOfPayment && !proofOfPaymentPreview && (
              <div className="admin-proof-preview">
                <SecureMedia
                  path={reviewApplication.proofOfPaymentUrl}
                  alt="Proof of payment"
                />
              </div>
            )}

            <label className="admin-proof-upload" htmlFor="admin-proof-of-payment">
              <input
                id="admin-proof-of-payment"
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={handleProofOfPaymentChange}
                disabled={isBusy}
              />
              <strong>
                {proofOfPaymentName
                  || (hasProofOfPayment ? 'Choose a replacement image' : 'Choose proof of payment image')}
              </strong>
              <span>Image files only (JPG, PNG, WEBP, GIF)</span>
            </label>

            {proofOfPaymentPreview && (
              <div className="admin-proof-preview">
                <img src={proofOfPaymentPreview} alt="Proof of payment preview" />
                <div className="admin-proof-actions">
                  <button
                    type="button"
                    className="admin-btn admin-btn--primary admin-btn--small"
                    onClick={handleSaveProofOfPayment}
                    disabled={isBusy}
                  >
                    {isSavingProof ? 'Saving...' : 'Save Proof of Payment'}
                  </button>
                  <button
                    type="button"
                    className="admin-btn admin-btn--ghost admin-btn--small"
                    onClick={clearProofOfPayment}
                    disabled={isBusy}
                  >
                    Remove
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {reviewApplication.status === 'submitted' && !reviewApplication.createdByAdmin && (
          <AffordabilityCheckPanel
            key={reviewApplication.id}
            application={reviewApplication}
            namfisaFeeRate={namfisaFeeRate}
            poolRemaining={poolRemaining}
            disabled={isUpdatingApplication}
          />
        )}

        {reviewApplication.isEmergency && (
          <div className="admin-review-section">
            <h3>Emergency Request</h3>
            <p className="admin-review-note">
              {reviewApplication.emergencyNote || 'No emergency description provided.'}
            </p>
          </div>
        )}

        <div className="admin-review-section">
          <h3>Documentation</h3>
          <p className="admin-review-note">
            Confirm all required documents were submitted before making a decision.
          </p>

          <div className="admin-review-doc-list">
            {(reviewApplication.documents || []).map((document) => {
              const previewPath = document.fileUrl || document.dataUrl;

              return (
              <article key={document.key} className="admin-review-doc-card">
                <div className="admin-review-doc-head">
                  <div>
                    <strong>{document.label}</strong>
                    <span>{document.fileName || 'Not submitted'}</span>
                  </div>
                </div>

                {previewPath ? (
                  <SecureDocumentPreview
                    path={previewPath}
                    fileName={document.fileName}
                    label={document.label}
                  />
                ) : (
                  <p className="admin-review-doc-missing">Document not uploaded for this application.</p>
                )}
              </article>
              );
            })}
          </div>
        </div>

        <div className="admin-review-section">
          <h3>Additional Images</h3>
          <p className="admin-review-note">
            Attach up to 4 images. The client can see these images on their dashboard.
          </p>

          <div className="admin-additional-images">
            {[1, 2, 3, 4].map((slot) => {
              const savedImage = additionalImages.find((image) => image.slot === slot);
              const draft = additionalImageDrafts?.[slot];

              return (
                <article key={`additional-image-${slot}`} className="admin-additional-image">
                  <strong>Image {slot}</strong>
                  <span>{draft?.name || savedImage?.name || 'No image attached'}</span>

                  {draft?.previewUrl ? (
                    <img src={draft.previewUrl} alt={`Attachment ${slot} preview`} />
                  ) : savedImage?.url ? (
                    <SecureMedia
                      path={savedImage.url}
                      alt={savedImage.name || `Additional image ${slot}`}
                    />
                  ) : null}

                  <label className="admin-proof-upload" htmlFor={`admin-additional-image-${slot}`}>
                    <input
                      id={`admin-additional-image-${slot}`}
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      onChange={(event) => handleAdditionalImageChange(slot, event)}
                      disabled={isBusy}
                    />
                    <strong>{savedImage ? 'Choose a replacement image' : 'Choose an image'}</strong>
                    <span>Image files only (JPG, PNG, WEBP, GIF)</span>
                  </label>

                  {draft?.file && (
                    <button
                      type="button"
                      className="admin-btn admin-btn--primary admin-btn--small"
                      onClick={() => handleSaveAdditionalImage(slot)}
                      disabled={isBusy}
                    >
                      {savingAdditionalImageSlot === slot ? 'Saving...' : 'Save Image'}
                    </button>
                  )}
                </article>
              );
            })}
          </div>
        </div>

        {['approved', 'active', 'closed'].includes(reviewApplication.status) && (
          <div className="admin-review-section">
            <h3>Payment Collection</h3>
            <p className="admin-review-note">
              Track repayments against the total loan amount and mark each monthly installment as collected when received.
            </p>

            <div className="admin-collection-summary">
              <article className="admin-collection-card">
                <span>Total Amount to Collect</span>
                <strong>
                  {paymentSummary?.totalToCollectFormatted
                    || reviewApplication.totalRepayableFormatted}
                </strong>
              </article>
              <article className="admin-collection-card">
                <span>Total Collected</span>
                <strong>
                  {paymentSummary?.totalCollectedFormatted || 'N$ 0.00'}
                </strong>
              </article>
              <article className="admin-collection-card admin-collection-card--outstanding">
                <span>Outstanding Balance</span>
                <strong>
                  {paymentSummary?.outstandingFormatted
                    || reviewApplication.totalRepayableFormatted}
                </strong>
              </article>
            </div>

            {isLoadingPayments ? (
              <p className="admin-review-note">Loading payment schedule...</p>
            ) : loanPayments.length === 0 ? (
              <p className="admin-review-note">No payment schedule found for this loan.</p>
            ) : (
              <div className="admin-table-wrap">
                <table className="admin-table admin-payment-table">
                  <thead>
                    <tr>
                      <th>Installment</th>
                      <th>Due Date</th>
                      <th>Monthly Payment</th>
                      <th>Status</th>
                      <th>Collected</th>
                    </tr>
                  </thead>
                  <tbody>
                    {loanPayments.map((payment) => (
                      <tr key={payment.id}>
                        <td data-label="Installment">
                          #{payment.installmentNumber}
                        </td>
                        <td data-label="Due Date">{formatDate(payment.dueDate)}</td>
                        <td data-label="Monthly Payment">
                          <strong>{payment.amountFormatted}</strong>
                        </td>
                        <td data-label="Status">
                          <span className={statusClass(payment.displayStatus)}>
                            {payment.displayStatus}
                          </span>
                        </td>
                        <td data-label="Collected">
                          {payment.isCollected ? (
                            <span className="admin-collection-badge">
                              Collected {payment.paidAt ? formatDate(payment.paidAt) : ''}
                            </span>
                          ) : payment.canMarkReceived ? (
                            <button
                              type="button"
                              className="admin-btn admin-btn--small"
                              onClick={() => handleMarkPaymentReceived(payment)}
                              disabled={Boolean(markingPaymentId)}
                            >
                              {markingPaymentId === payment.id
                                ? 'Saving...'
                                : 'Mark Collected'}
                            </button>
                          ) : (
                            <span className="admin-action-muted">Not collected</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        <div className="admin-review-actions">
          <button
            type="button"
            className="admin-btn admin-btn--ghost"
            onClick={closeReviewModal}
            disabled={isBusy || Boolean(markingPaymentId)}
          >
            Close
          </button>

          <button
            type="button"
            className="admin-btn"
            onClick={handleDownloadApplicationRecord}
            disabled={isUpdatingApplication || isExportingApplication || Boolean(markingPaymentId)}
          >
            {isExportingApplication ? 'Downloading...' : 'Download Record'}
          </button>

          {reviewApplication.status === 'awaiting_acceptance' && (
            <button
              type="button"
              className="admin-btn admin-btn--danger"
              onClick={() => handleReviewDecision('rejected')}
              disabled={isUpdatingApplication}
            >
              Cancel Loan
            </button>
          )}

          {reviewApplication.status === 'submitted' && (
            <>
              <button
                type="button"
                className="admin-btn admin-btn--danger"
                onClick={() => handleReviewDecision('rejected')}
                disabled={isUpdatingApplication}
              >
                Reject
              </button>
              <button
                type="button"
                className="admin-btn admin-btn--primary"
                onClick={() => handleReviewDecision('approved')}
                disabled={isUpdatingApplication}
              >
                {isUpdatingApplication ? 'Saving...' : 'Approve'}
              </button>
            </>
          )}

          {reviewApplication.status === 'approved' && (
            <button
              type="button"
              className="admin-btn admin-btn--primary"
              onClick={() => handleReviewDecision('active')}
              disabled={isBusy}
            >
              {isUpdatingApplication ? 'Saving...' : 'Activate Loan'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default LoanReviewModal;
