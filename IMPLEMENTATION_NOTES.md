# FynTrix updated workflow test guide

## Start
1. Extract this folder and open `fyntrix_v2/index.html` using VS Code Live Server.
2. Sign in as Admin (`admin@trade.com` / `Admin@123`).
3. Register and approve one Importer, one Exporter and one Banker. Use the Exporter's exact email in the Importer's trade application.

## Trade application and two-party document review
1. Sign in as Importer and create a trade application with the Exporter's registered email.
2. Importer opens Documents and uploads at least one Importer supporting document (for example Purchase Order).
3. Exporter signs in, opens Documents and uploads at least one Exporter shipping document (for example Commercial Invoice or Bill of Lading).
4. Assigned Banker opens Review Submissions, downloads/opens each file, then marks every active document Verified.
5. Confirm that approval is blocked if either party has not uploaded a document, if a document is still Pending, or if any document is Rejected / Correction required.
6. Once both parties have submitted and every active supporting document is Verified, Banker approves the trade.

## LC / BG issuance and generated advice
1. Assigned Banker opens Issue LC / BG.
2. Select the approved trade, choose LC or BG, enter amount, beneficiary and terms, then issue.
3. FynTrix creates an instrument register entry and a generated HTML issuance advice in Documents.
4. Importer and registered Exporter receive in-app notifications. Both can download the advice from LC / BG and Documents.
5. The generated advice is clearly labelled as an academic demonstration record, not a legally operative bank instrument.

## LC presentation and payment confirmation
1. After LC issuance, Exporter uploads shipping/presentation documents in Documents.
2. Banker reviews and verifies all active Importer and Exporter supporting documents.
3. Exporter opens Payments and submits an LC payment presentation for an amount within the remaining LC value.
4. Assigned Banker opens Payments, selects the pending presentation and records Paid / honoured or Failed / not honoured. A bank reference is required for Paid.
5. On Paid, FynTrix generates a Payment Confirmation document and notifies Importer and Exporter. Both can download the confirmation.

## Banker document centre
- Bank Documents is for LC amendments, bank advice, SWIFT message copies and other bank correspondence.
- Issued LC / BG advice is generated automatically by the Issue LC / BG action.
- Payment confirmation is generated automatically when a presentation is marked Paid.

## Important scope
This build is a browser-based academic prototype using LocalStorage. It does not transfer funds, send real email, connect to SWIFT, authenticate banking messages or create legally binding instruments. LocalStorage is per browser/origin and is not a shared multi-user database. A production deployment requires a secure backend, server-side authorization, durable file storage, email service, audit controls and bank integrations.
