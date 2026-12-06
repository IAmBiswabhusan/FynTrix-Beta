# FynTrix — Digital Cross-Border Trade Finance Platform

FynTrix is a browser-based trade finance management prototype built with **HTML, CSS and vanilla JavaScript**. It uses the browser's **LocalStorage** for application data and SessionStorage for the active login session. No framework, build step, server or database is required for the demonstration.

## Interface and appearance

- The sign-in and registration pages use a split-screen layout with the supplied trade-port background and FynTrix logo.
- Login and registration use email and password only; there are no Google or Microsoft sign-in buttons.
- Password visibility controls are available beside password fields.
- The light/dark appearance control is available on authentication pages and inside the workspace. The selection is remembered in this browser.
- The workspace uses a dark-blue navigation rail, trade-port banner, responsive summary cards, workflow snapshot and trade-type distribution panel.
- The Remember me option saves the email address in this browser; it does not store a persistent authenticated session.

## Run the application

1. Extract the project ZIP into a folder.
2. Open the folder in VS Code.
3. Start the folder with the **Live Server** extension, then open `index.html` in the browser.
   - You can also open `index.html` directly, but a local web server is more consistent across browsers.
4. Sign in with the demonstration administrator account below.

### Demonstration administrator

- **Email:** `admin@trade.com`
- **Password:** `Admin@123`

Change the demo password from the Profile page after signing in. The default credentials are included for evaluation and must not be used for a real deployment.

## Roles and main capabilities

### Importer
- Register and request administrator approval.
- Create an import/export trade finance application.
- Upload trade documents and view document review results.
- View issued LC/BG instruments, payment records, shipment milestones, notifications and workflow history.
- Send trade-related messages to other approved users.

### Exporter
- Register and request administrator approval.
- View trade requests associated with the exporter's registered email address.
- Upload supporting documents, view instruments and payment information.
- Post shipment milestone updates and communicate with other approved participants.

### Banker
- Review and approve or reject trade applications.
- Review uploaded documents and record verification decisions and remarks.
- Issue Letters of Credit and Bank Guarantees for approved trades.
- Record payment settlement updates, post shipment updates and manage BG claim records.
- Close a transaction after the required completion checks pass.

### Administrator
- Approve or reject registrations and manage user access.
- View trade applications, instruments, payments, BG claims, documents, notifications, reports and audit records.
- Export trade reports and back up or restore the LocalStorage data as JSON.

## Trade workflow

The application records the following milestones:

1. Application submitted
2. Documents uploaded
3. Document review / documents verified
4. Bank decision
5. LC/BG issued
6. Shipment updated
7. Payment recorded
8. Transaction completed

A Banker can mark a transaction complete only when at least one document has been uploaded and all trade documents are **Verified**, an LC/BG has been issued, a shipment has reached **Delivered**, and recorded **Paid** payments cover the trade value. Partial payments can be recorded separately.

## Local data and backups

- Data is stored in LocalStorage under `fintrix_trade_finance_v3`.
- The login session is stored in SessionStorage.
- Existing LocalStorage records from the earlier FinTrix build are retained. Missing collections such as `workflow` and `conversations` are added automatically during startup.
- Use **Reports → Backup data (JSON)** regularly. The same page supports restoring a JSON backup.
- Uploaded documents are stored as Base64 data in LocalStorage. The upload limit is 1 MB per file; browser storage is limited, so use small test documents and export backups often.
- To reset the demo, clear the site's LocalStorage and SessionStorage in the browser developer tools. This permanently removes the records in that browser profile.

## Important prototype limitations

This project intentionally remains a **client-side academic prototype** to meet the requested HTML/CSS/JavaScript and LocalStorage constraints.

- LocalStorage is isolated to one browser profile and device. Separate users do not share records across devices or browsers.
- Passwords and records are stored in browser storage and are not protected by server-side authentication or encryption.
- File storage, messages, LC/BG issuance, shipment updates and payment records are demonstrations. They do not connect to real banks, SWIFT, customs, shipping providers, payment rails or email services.
- A production deployment would require a secure backend, database, server-side role enforcement, encrypted document storage, audit controls, identity verification and integrations with relevant financial institutions.

## Project structure

```text
FynTrix/
├── index.html
├── register.html
├── overview.html
├── new-trade.html
├── applications.html
├── documents.html
├── document-review.html
├── instruments.html
├── payments.html
├── shipments.html
├── claims.html
├── workflow.html
├── transaction-history.html
├── communications.html
├── notifications.html
├── approvals.html
├── users.html
├── reports.html
├── audit.html
├── profile.html
└── assets/
    ├── css/styles.css
    ├── js/app.js
    └── img/
        ├── favicon.svg
        ├── fyntrix-logo.webp
        ├── trade-port-background.webp
        └── dashboard-reference.png (design reference)
```

## Test scenario for evaluation

1. Sign in as Admin and approve a newly registered Importer, Exporter and Banker.
2. Sign in as Importer and create a trade using the Exporter's registered email address.
3. Upload the commercial invoice and other supporting documents.
4. Sign in as Banker, review the documents and approve the trade application.
5. Issue the requested LC or BG.
6. Sign in as Exporter and add shipment updates until the shipment is marked Delivered.
7. Sign in as Banker and record one or more Paid payment entries covering the trade value.
8. Open Workflow as Banker and mark the transaction complete. Confirm the final milestone in Workflow and Transaction History.
9. Check notifications, messages, reports and the audit log for the related activity.

---

**Technology:** HTML5 · CSS3 · Vanilla JavaScript · LocalStorage · SessionStorage


## Banker assignment and review

When an Importer submits a trade application, FynTrix automatically assigns it to the approved Banker with the fewest pending assigned applications (a simple workload-balancing rule). The selected Banker's ID and email are saved on the trade as `assignedBankerId` and `assignedBankerEmail`, and an in-app notification is created. A Banker sees only applications assigned to their account and can approve or reject only those applications. Administrators can view all trades and reassign an application to another approved Banker from the Trade Applications page. Pending older applications without an assignment are automatically assigned on the next application load when an approved Banker is available.

If no approved Banker exists, the application remains Unassigned. An Admin can assign it after a Banker account is approved.

## Password visibility and branding

The sign-in and registration password fields use a clear eye icon to toggle visibility. The dashboard sidebar uses the supplied FynTrix wordmark asset rather than the small favicon mark.


## Mandatory document verification before bank decision

A Banker cannot approve or reject a Pending trade until at least one active supporting document has been uploaded and every active document has a completed review status. Approval is enabled only when every active document is marked `Verified`. If any document is marked `Rejected` or `Correction required`, the Banker can request corrected documents or reject the application. When a replacement is uploaded for the same trade and document category, the previous rejected/correction-required version is retained in LocalStorage as superseded history and excluded from the active verification set. The corrected upload returns a trade in `Changes Required` to `Pending` for another review.

LC/BG issuance also checks the active document set again and is blocked unless every active document is Verified. Banker document-review queues are limited to documents belonging to trades assigned to that Banker. Admin can inspect all documents.

The demo requires at least one supporting document but does not impose a universal fixed checklist of document categories; the documents required in a real transaction depend on the trade and instrument terms.


## Banker document review: open, download, inspect, decide

The Banker/Admin Document Verification page now provides separate **Download** and **Open & review** actions for every active uploaded document. PDF files are shown in an embedded preview; image files are previewed in the review dialog. Other formats (for example DOCX/XLSX) show a clear notice and must be downloaded and opened in the relevant desktop application.

The original file is stored as a data URL in LocalStorage. The review dialog includes a **Download original** action. A review cannot be saved until the reviewer has downloaded/opened the original file. Rejection and correction requests require remarks. The dialog has explicit high-contrast light styling so its text and controls remain readable when the workspace theme is dark.

The review process is:
1. Banker opens the submitted file or downloads the original.
2. Banker inspects the document.
3. Banker chooses Verified, Rejected, or Correction required.
4. Rejection/correction requires an explanatory remark.
5. The system records reviewer email and timestamp and notifies the Importer.
6. The application approval gate only permits approval after every active submitted document is Verified.


## Role-specific document centre (updated)

- **Importer:** uploads application evidence such as proforma/commercial invoices, purchase orders, import declarations and insurance records.
- **Exporter:** uploads fulfilment and shipping evidence such as commercial invoices, packing lists, bills of lading / air waybills, certificates of origin, insurance and inspection certificates.
- **Banker:** uploads bank correspondence and records such as LC amendments, bank advice, SWIFT message copies and payment confirmations. Issued LC and BG documents are generated automatically by the instrument issuance workflow and are not manually uploaded as ordinary supporting files.
- **Admin:** can inspect and download platform documents but does not upload on behalf of the trade parties.

All Importer and Exporter files are stored as supporting documents and reviewed by the assigned Banker. Bank-generated records are stored separately as `documentType: "bank-issued"` and are excluded from the supporting-document approval gate.

## LC / BG issuance notice

When the assigned Banker issues an LC or BG for an approved trade:
1. The system creates an instrument register entry.
2. It generates a downloadable HTML issuance advice in the trade's document centre.
3. The record is labelled as a FynTrix academic demonstration document, not a legally operative bank instrument.
4. In-app notifications are sent to the Importer and registered Exporter.
5. Both parties can download the generated advice from LC / BG and Documents.

## LC payment presentation workflow

1. The Exporter can submit an LC payment presentation only when an LC is issued and all active Importer and Exporter supporting documents are verified.
2. The assigned Banker sees the pending presentation in Manage Payments.
3. The Banker records Paid / honoured or Failed / not honoured. A bank payment reference is mandatory for Paid.
4. A Payment Confirmation document is generated when the Banker marks the presentation Paid.
5. The Importer and Exporter receive in-app notifications and can download the confirmation.
6. The demo prevents cumulative paid/pending presentations from exceeding the issued LC value.

This is a LocalStorage academic workflow simulation. It does not transfer funds, authenticate SWIFT messages, or issue legally binding banking instruments. Real deployment requires a secure server, identity and access controls, bank integrations, audit-grade storage, and bank-authorised instrument issuance.
