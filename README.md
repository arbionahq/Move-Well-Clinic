# MoveWell — student guide / udhëzuesi i studentit

## English

### Privacy choices and optional Google Analytics
Accept optional, Reject optional and Choose preferences have equal prominence. Booking/contact permission remains separate. Choices expire after 180 days; Privacy settings lets visitors withdraw. Withdrawal disables tracking and deletes accessible first-party analytics cookies. Already sent data cannot be recalled by the website. Browser storage restrictions may prevent remembering choices. No analytics loads without acceptance and a valid supplied measurement ID. Reception is excluded, including navigation from an accepted public visit. URLs sent for page views omit query strings and fragments; no form values, patient information or staff credentials are sent. Statistics appear in Google Analytics, not Sheets or reception. Basic page views do not measure successful bookings or WhatsApp clicks.

1. Create a clinic-owned GA4 property in Google Analytics.
2. Add the published website as a Web data stream.
3. Disable Enhanced Measurement in that stream BEFORE enabling the website integration. Keep Google Signals and advertising personalization disabled; do not add ads integrations or custom collection rules.
4. Choose an appropriate data-retention period (for example 2 months if suitable for the clinic) and document the clinic-approved period in the notice. Retention is not determined by this website.
5. Find the measurement ID beginning G- and supply it through VITE_GA4_MEASUREMENT_ID in hosting configuration; publish again. The supplied ID G-ZK7WF87JLM is now configured as the project default. Tracking still requires acceptance; hosting configuration can override the ID. Disable Enhanced Measurement, Google Signals and advertising personalization before publishing.
6. Test an accepted public visit and view Reports → Realtime. Standard reports require additional processing time. Reject and withdraw tests must show no further analytics requests; reception must show none.

Before real use, complete the notice placeholders: clinic legal identity/address, privacy contact, booking and analytics retention, legal basis, recipients/international transfers and rights/complaints procedure. Explain private Google Sheets booking storage, Google Apps Script processing, Netlify hosting, manual WhatsApp and optional Google Analytics. Do not collect sensitive medical information in the optional message. Obtain appropriate legal review; this project makes no GDPR compliance or legal-certification claim.

### Verification performed in this update
Local checks cover privacy consent gating/expiry/withdrawal, reception exclusion and preserved booking safeguards using mocks. Read-only live checks on 2026-12-18 returned successful public availability with only ok/times and rejected a private list request without staff authorization with no patient data. No live records were created or changed and no WhatsApp messages sent. Live authenticated mutations, manual Sheets IDs, actual formula results, browser/network behavior and GA delivery still require the checklist below. Successful local checks do not certify live behavior.

### Exact manual verification checklist
Use fictional records only and obtain permission before creating live test records. Never send WhatsApp messages during testing.
1. In a fresh browser profile with Network open, visit before choosing: no googletagmanager/Google Analytics requests; booking remains usable. Reject, reload and repeat. Without a measurement ID, even acceptance stays inactive.
2. With a supplied configured ID, accept: only public page-view collection should be configured. Inspect outgoing URLs/payloads: no query/fragment, names, phone, treatment, booking data, message or credentials. Follow Privacy settings → Reject/Withdraw; confirm no further requests and accessible _ga cookies removed.
3. Choose preferences, save either choice and reload. In browser storage, set the movewell-privacy expiry to a past timestamp and reload: choices appear again and tracking stays off. Change language and verify all privacy text. Confirm appointment-contact permission does not change analytics choice.
4. After acceptance navigate to /recepsionisti and test refresh, login and actions: no analytics requests. Also open reception directly. Verify mobile layout, keyboard dialog navigation and Escape dismissal.
5. Check public availability for each specialist and a future date: only ok/times, or a generic error, never patient records. Send a private list request without a password using browser request tools: rejection must reveal no records.
6. With permission and valid staff access, create one fictional appointment and retry its same request ID: one record only. A different request for the same specialist/time is rejected; another specialist stays available. Confirm then cancel and check slot release. Reschedule to its own unchanged slot and another free slot; occupied target rejects.
7. Add a one-slot specialist block and an ALL-day block independently, check other specialists, then deactivate. Manually paste fictional Sheets rows and verify unique automatic IDs and preserved existing IDs.
8. Check Daily status counts, B4 today/date picker, Week Monday–Sunday specialist summaries, Month boundary/counts and Tomorrow only Confirmed. Edit source rows, refresh, inspect warnings, repeat setup and confirm source records and selected dates preserved.
9. Inspect manual WhatsApp link text and patient international number for Pending/Confirmed/Cancelled and reminders; Notes must be absent. Do not send. Verify reception sign-out/inactivity and preservation of entered details after failed saves.
10. Code tests use a mocked Google runtime and mocked analytics/browser objects. They do not evaluate Google formulas or prove real browser network behavior. Record results separately as code checks, simulations, read-only live backend checks and manual Google/browser checks.


### Architecture and privacy
The website is static; Google Sheets is the only booking storage and Google Apps Script is the only backend. No Supabase, Bolt Database, Cal.com, payments, service-account credentials or automatic messages are used. Preserve historical records. Never commit private configuration or patient records to GitHub.

### Numbered student setup
1. Open the intended private spreadsheet using the clinic-owned Google account.
2. Open Extensions → Apps Script from that spreadsheet.
3. Download or copy the complete current Code.gs from reception Setup before login, paste it into Code.gs and save. This is bundled project source, not a live copy from the Google editor.
4. In Project Settings → Script properties set STAFF_PASSWORD to a unique strong password of 16–200 characters. This is NOT your Google account password. Never share it in chat or publish it with the website.
5. Set Europe/Tirane as the project timezone. Run setupMoveWell for initial setup and authorize Google. It initializes the bound spreadsheet ID; a conflicting configured ID is rejected.
6. Run setupReceptionWorkspace to prepare the four derived reception views. In this version setupMoveWell does NOT create those views, so the separate initial run is required. If a future provided setup already creates them, do not run it twice unnecessarily.
7. Deploy → New deployment → Web app; execute as Me and allow access Anyone. For an existing deployment, use Manage deployments → Edit → New version instead.
8. Keep the spreadsheet itself Restricted. Anyone access to the web app does not make private patient records public: staff requests require authorization.
9. Copy the deployment URL ending in /exec, not an editor or preview URL.
10. Connect it through VITE_APPS_SCRIPT_URL and publish the website on Netlify. Never put STAFF_PASSWORD in Netlify or frontend code.

### Updates, separate from first setup
Replace and save the revised complete script. Run setupReceptionWorkspace when refreshing derived views; run setupMoveWell again only when the provided update requires source setup (the PRICE update does). For backend changes deploy a New version of the existing Web app to preserve its /exec URL. Publish website changes separately. Routine booking edits require no deployment. The bound simple onEdit needs no extra installed trigger; do not run it manually.

### Source setup details and safeguards
1. From `/recepsionisti`, download the real text `Code.gs` or expand the copyable source. The pre-login Setup section includes Copy script, a real download and selectable source text. Copy failures show a visible message with manual-copy/download alternatives. This is the bundled version, not separate live Google editor changes. Reception is intentionally absent from public navigation. Its static login page is not secret; the server protects records and every staff operation.
2. In the spreadsheet open Extensions → Apps Script. Replace Code.gs with the supplied script. In Project Settings → Script properties set `STAFF_PASSWORD` (unique, 16–200 characters). Bound setup initializes `SPREADSHEET_ID` automatically when missing and reports a conflict instead of switching spreadsheets. If upgrading, move your existing reception password to STAFF_PASSWORD; the old RECEPTION_PASSWORD property is no longer used. Never paste passwords in chat or frontend code.
3. Set the project timezone to Europe/Tirane. Run `setupMoveWell` and approve permissions. Keep spreadsheet sharing Restricted.
4. Setup resolves columns by header name, adds missing columns at the end, and backs up an existing tab before structural additions. It never clears old rows, IDs, Notes or unrelated columns. Original MoveWell headers remain ID | Date | Time | Specialist | Status | Patient Name | Phone | Notes; Service, WhatsApp Message and WhatsApp Reminder are added without overwriting existing columns. Blocks uses Block ID | Date | Time | Specialist | Active | Reason. Duplicate header names need correction before setup.
5. Recognizable `Service:` values in Notes are copied into Service; Notes remain unchanged. Unknown historical services remain empty rather than guessed. Review backup tabs and unfamiliar old layouts; do not assume unrelated legacy columns were converted automatically.
6. Deploy → Manage deployments → Edit the existing web app → New version → Deploy. Execute as yourself and allow access to Anyone. Keep its existing `/exec` URL. First deployment uses Deploy → New deployment → Web app. Public availability returns no patient records; staff POST actions require STAFF_PASSWORD.
7. Set `VITE_APPS_SCRIPT_URL` to this `/exec` URL in Netlify. Website changes must also be published to Netlify. The included configuration publishes dist and handles direct `/recepsionisti` visits. GitHub stores source; Netlify hosts the website. Do not include local private configuration in the repository.

### Everyday manual Sheets entry
Enter Date, Time, Specialist, Status, Patient Name, Phone and Service. Notes are optional and must not contain diagnoses or medical information. Never type or generate IDs. Editing or pasting one or multiple rows automatically assigns distinct IDs to nonempty rows; existing IDs remain unchanged. The backend also fills missing IDs under a script lock before reading availability. Completely empty rows, even with dropdown validation, are ignored. The spreadsheet-bound onEdit runs automatically when you edit the sheet; do not run it manually or configure extra triggers. ID generation requires only the ID header and a nonempty row, not Service, WhatsApp columns or backend properties.

Use the Service dropdown: Konsultë, Fizioterapi, Terapi manuale, Rehabilitim sportiv, Vlerësim postural. New appointments require a service; historical empty services remain usable. Use the Specialist and Time dropdowns. Status is Pending, Confirmed or Cancelled. Phone cells are text: use + and a real country code for WhatsApp. Do not guess the country code for historical local numbers.

Date cells have native Google Sheets date validation and yyyy-mm-dd formatting. Double-click a validated date cell to open its calendar picker; a calendar is not permanently visible. You can also type a valid date. Backend reads native date/time values in Europe/Tirane and also recognizes European day/month/year text dates. Times normalize to HH:mm.

Refresh reception after spreadsheet edits. Everyday appointment edits require no deployment. Script locks serialize website/backend operations, not simultaneous human edits. Avoid editing the same booking while a website save is in progress; refresh before another change.

### Reception daily workflow
Start in Daily_Schedule and select today in B4 (blank also follows today). Review Pending requests. Edit patient bookings only in MoveWell and absences only in Blocks. Plan with Weekly_Schedule and Monthly_Overview; use Tomorrow_Reminders for tomorrow’s Confirmed appointments. WhatsApp links prepare messages; staff review and send manually.

### Reception and availability
Add appointment and Block availability are separate forms. Add appointment saves a patient booking with Service, optional Notes, contact permission and explicitly selected Pending/Confirmed status. Block availability only records absence or unavailable times in Blocks. Check available times before saving an appointment or rescheduling. The backend checks again under a lock and rejects stale edits. If a save fails, entered details remain; Refresh and reopen a stale record before retrying.

Pending/Confirmed occupy exactly one specialist/date/time. Cancelled releases it. Each specialist has an independent room. ALL blocks occupy only the specified specialist's day. Rescheduling excludes itself. Treatment selection never changes these rules. Six standard slots are 09:00, 10:30, 12:00, 14:00, 15:30, 17:00. Past slots are not offered. Public form availability refreshes on selection changes, focus/return to the visible page, every 30 seconds while visible, and before a new save. An unavailable selection clears. An uncertain save retains its request ID and selected time for a safe backend retry; unchanged retries bypass the pre-submit check so their own saved reservation is not mistaken for a conflict.

Use the date filter, Refresh, service editing, Confirm, Cancel, Reschedule and block toggles. Invalid/incomplete rows appear privately with tab, row, field and correction guidance. Correct the named fields directly in Sheets; do not create a second booking for the same row. Errors that prevent a reliable check show Not verified, not Fully booked. Duplicate IDs require review; staff should not manually invent IDs.

### Patient message and reception locking
The optional Message field accepts up to 300 characters, asks patients to omit sensitive medical details, and saves separately from Service in Notes. It is returned only to authorized reception. Failures preserve entered details. ISO date text converts to native dates during setup after a backup; unknown dates remain unchanged and appear in private row issues.

Website reception locks after 30 minutes without activity, clears its in-memory password, records and editing details, and requires login again. Returning to a background tab checks elapsed inactivity. Late responses cannot reopen records after locking or sign-out. This does not lock Google Sheets or introduce server sessions; every private request still checks STAFF_PASSWORD.

### WhatsApp and prices
WhatsApp Message and WhatsApp Reminder contain labelled native clickable links. Existing generated raw URLs are backed up before conversion; unrecognized custom content is not overwritten. Prepared messages omit Notes and patient Message. Pending requests use neutral wording, never confirmation. Links are regenerated after website saves and manual edits when an international phone number is present; reminders apply only to confirmed appointments. Unrelated custom columns and custom existing links are preserved. Reception also provides manual confirmation, cancellation, reminder and Call links. Opening a link does not send a message: review and send manually.

Consultation costs 2,000 lekë / €20; each other listed treatment costs 3,000 lekë / €30. These are separately supplied prices, not an exchange-rate conversion. Albanian displays lekë; English displays euros. Pricing is linked from navigation and shown beside booking services. PRICE stores both amounts for new website bookings and newly edited manual rows with a valid service and empty PRICE. Historical PRICE cells remain untouched during setup; existing prices are preserved during status/reschedule actions. Changing a service through reception updates its price. Replace the complete script, run setupMoveWell to add PRICE with backup, then publish a New version of the existing web app and publish the website separately. Booking is not payment or payment confirmation.

### Reception workspace in Google Sheets
1. Download the complete script from reception Setup, replace and save Code.gs in the spreadsheet-bound Apps Script editor. Existing source tabs must already have their required headers; run setupMoveWell only when the base setup needs updating.
2. Select setupReceptionWorkspace → Run, authorize if requested, then return to Sheets. It creates Daily_Schedule, Weekly_Schedule, Monthly_Overview and Tomorrow_Reminders. It does not edit MoveWell or Blocks records, assign IDs or install triggers.
3. Use the top navigation links, which point to actual tab IDs. Daily opens first. B4 is a native date selector in Daily, Weekly and Monthly; leave it blank for today/current month. Weekly starts Monday. Tomorrow always uses tomorrow in Europe/Tirane and includes only Confirmed bookings.
4. Edit bookings only in MoveWell and availability only in Blocks. Daily shows status counts, patient details and separate specialist blocks. Weekly and Monthly show summaries without patient names or Notes. Links prepare messages only: review and send manually.
5. Formula results follow source edits. TODAY uses spreadsheet timezone with minute recalculation; exact midnight refresh is not guaranteed. No daily script run is needed. Warnings mean summaries may be incomplete: inspect private reception row issues and correct the existing source rows. Do not interpret a calculation error as no appointments.
6. Repeat setup preserves source records and valid B4 selections. Unchanged generated formulas are retained; rebuilding an existing view creates a backup first. Do not use generated tabs for custom records. Warning-only protection discourages accidental changes, not unauthorized access: keep spreadsheet sharing Restricted.
7. Website reception opens on Today and offers Day, Week, Month and Tomorrow reminders. Previous/current/next navigation changes the selected period; selecting a calendar day opens its details. Refresh after Sheets edits. Existing appointment actions, independent specialist blocks, authentication and inactivity locking remain in place.
8. Saving and running workspace setup updates Sheets, not the published website. Backend changes require a New version of the existing web app; website changes require separate publication. Keep the existing /exec URL.

### Workspace live verification checklist
Local mocks check construction and preservation, not Google formula execution or browser layout. In Google Sheets, verify all four tabs calculate without errors, navigation opens the correct tabs, blank and selected B4 dates work, Monday/Sunday and month/year boundaries are correct, cancelled appointments leave active totals, and Tomorrow includes only confirmed appointments. With fictional records, test source edits, independent ALL blocks, invalid/conflicting-row warnings, manual message links, repeat setup and backup/date preservation. In the published website check Today, period navigation, day clicks, counts, actions, refresh, sign-out and mobile layout. Do not send test messages to real patients.

### Troubleshooting and verification
- configuration: check SPREADSHEET_ID, setup, required headers and duplicate header names.
- unauthorized: check STAFF_PASSWORD privately, not in a URL or browser storage.
- Not verified: inspect private row issues, connection and deployed version. Do not assume every slot is occupied.
- Missing IDs: run setup after replacing the script; edit the row or refresh so backend backfill runs.
- Stale record: refresh and reopen; another edit changed the record.
- Missing WhatsApp: supply +country-code phone; never guess a historical patient's number.
- Changes absent: script changes need a New version; website changes need Netlify publication.

Local automated checks use fictional records and a mocked Google runtime. They do not prove the live deployment or browser connection. After publishing, test fictional manual entry and multi-row paste, unchanged IDs, service dropdowns, native date picker and times, one-slot reservations, other specialists, cancellation, ALL blocks, self-rescheduling, row errors, stable retries, staff authorization and manual links. Never send test messages to real patients. Review real contacts, specialist profiles, schedules and privacy requirements before production use.

## Shqip

### Privatësia dhe Google Analytics opsional
Prano opsionalet, Refuzo opsionalet dhe Zgjidh preferencat kanë rëndësi të barabartë. Leja e kontaktit për takim mbetet veçmas. Zgjedhja skadon pas 180 ditësh; Cilësimet e privatësisë lejojnë tërheqjen. Tërheqja ndalon ndjekjen dhe pastron cookies të analitikës që website-i mund të fshijë; nuk rikthen të dhëna të dërguara më parë. Kufizimet e shfletuesit mund të pengojnë ruajtjen. Pa pranim dhe ID të vlefshme të dhënë, analitika nuk ngarkohet. Recepsioni përjashtohet edhe pas navigimit nga faqja publike. Nuk dërgohen query/fragment, formularë, të dhëna pacientësh ose fjalëkalime. Statistikat shfaqen në Google Analytics, jo Sheets ose recepsion. Shikimet nuk matin rezervime të suksesshme ose klikime WhatsApp.

1. Krijo GA4 property me llogari të klinikës në Google Analytics.
2. Shto website-in e publikuar si Web data stream.
3. Çaktivizo Enhanced Measurement PARA aktivizimit të integrimit; Google Signals dhe advertising personalization mbeten të çaktivizuara. Mos shto integrime reklamash ose rregulla shtesë mbledhjeje.
4. Zgjidh periudhë të përshtatshme ruajtjeje (p.sh. 2 muaj nëse i përshtatet klinikës) dhe dokumentoje në njoftim. Website-i nuk e vendos këtë periudhë.
5. Gjej measurement ID që fillon me G- dhe jepja VITE_GA4_MEASUREMENT_ID te konfigurimi i hosting; publiko sërish. ID e dhënë G-ZK7WF87JLM është konfiguruar si vlera bazë e projektit. Ndjekja kërkon ende pranim; konfigurimi i hosting mund ta zëvendësojë ID. Çaktivizo Enhanced Measurement, Google Signals dhe advertising personalization para publikimit.
6. Testo vizitë publike me pranim dhe hap Reports → Realtime. Raportet standarde kërkojnë përpunim shtesë. Refuzimi/tërheqja dhe recepsioni nuk duhet të bëjnë kërkesa të mëtejshme analitike.

Para përdorimit real plotëso placeholder-et: identitet/adresë ligjore, kontakt privatësie, ruajtje rezervimesh/analitike, bazë ligjore, marrës/transferime ndërkombëtare dhe procedurë të drejtash/ankesash. Njoftimi shpjegon Sheets privat, Apps Script, Netlify, WhatsApp manual dhe analitikë opsionale. Mos kërko informacion mjekësor të ndjeshëm në mesazh. Nevojitet shqyrtim i përshtatshëm ligjor; projekti nuk pretendon pajtueshmëri GDPR ose certifikim.

### Kontrolli manual i saktë
Përdor vetëm të dhëna imagjinare; merr leje përpara krijimit të rekordeve live dhe mos dërgo mesazhe WhatsApp.
1. Me profil të ri dhe Network hapur, para zgjedhjes nuk duhet të ketë kërkesa analitike; rezervimi funksionon. Refuzo dhe ringarko. Pa ID, edhe pranimi mbetet joaktiv.
2. Me ID të konfiguruar, prano dhe kontrollo payload-et pa query/fragment, emra, telefon, shërbim, takim, mesazh ose fjalëkalim. Tërhiq te Cilësimet: kërkesat ndalojnë dhe cookies _ga të aksesueshme pastrohen.
3. Ruaj preferencat, ringarko dhe ndrysho gjuhën. Te browser storage vendos expires të movewell-privacy në të kaluarën dhe ringarko: pyetet sërish pa analitikë. Leja e kontaktit nuk ndryshon zgjedhjen.
4. Pas pranimit hyr te /recepsionisti dhe kontrollo rifreskim/hyrje/veprime pa analitikë; provo edhe hyrje direkte, telefon, tastierë dhe Escape.
5. Kontrollo disponueshmërinë publike për specialistë/data të ardhshme: vetëm ok/times ose gabim i përgjithshëm. Kërkesa private list pa fjalëkalim duhet të refuzohet pa rekorde.
6. Me leje dhe akses stafi krijo një takim imagjinar, riprovo të njëjtën ID dhe kontrollo vetëm një rekord. ID tjetër në të njëjtin orar refuzohet; specialisti tjetër mbetet i lirë. Konfirmo/anulo dhe kontrollo lirimin. Ndrysho në orarin e vet ose të lirë; objektivi i zënë refuzohet.
7. Provo bllok një orar dhe ALL vetëm për specialistin e zgjedhur; çaktivizoji. Ngjit rreshta manualë imagjinarë dhe kontrollo ID unike/ekzistuese.
8. Kontrollo Daily/B4/numërimet, Week hënë–diel, Month kufijtë dhe Tomorrow vetëm Confirmed. Ndrysho burimin, rifresko, kontrollo paralajmërimet dhe riekzekutimin pa ndryshim rekordesh/datash.
9. Kontrollo lidhjet WhatsApp manuale për statuset dhe kujtesat me numër ndërkombëtar, pa Notes; mos dërgo. Kontrollo daljen, kyçjen dhe formularin pas gabimit.
10. Dallo kontrollet e kodit, simulimet, kontrollet live vetëm për lexim dhe kontrollet manuale Google/shfletues. Simulimet nuk ekzekutojnë formulat Google ose rrjetin real.


### Konfigurimi i numëruar për studentët
1. Hap spreadsheet-in privat të synuar me llogarinë Google të klinikës.
2. Hap Extensions → Apps Script nga ai spreadsheet.
3. Shkarko ose kopjo Code.gs të plotë nga Konfigurimi i recepsionit para hyrjes, ngjite te Code.gs dhe ruaje. Është kodi i projektit, jo kopje live nga editori Google.
4. Te Project Settings → Script properties vendos STAFF_PASSWORD unik e të fortë me 16–200 karaktere. NUK është fjalëkalimi i llogarisë Google. Mos e ndaj në chat ose website.
5. Vendos zonën Europe/Tirane. Për konfigurimin fillestar ekzekuto setupMoveWell dhe mirato Google. ID e spreadsheet-it të lidhur plotësohet automatikisht; konfigurimi konfliktues refuzohet.
6. Ekzekuto setupReceptionWorkspace për katër pamjet e recepsionit. Në këtë version setupMoveWell NUK i krijon pamjet, ndaj duhet ekzekutim i veçantë fillestar. Nëse një version i ardhshëm i krijon automatikisht, nuk duhet përsëritje pa nevojë.
7. Deploy → New deployment → Web app, execute as Me, access Anyone. Për deployment ekzistues përdor Manage deployments → Edit → New version.
8. Spreadsheet-i vetë mbetet Restricted. Anyone te web app nuk publikon rekordet e pacientëve; kërkesat e stafit kërkojnë autorizim.
9. Kopjo URL e deployment që mbaron me /exec, jo editor ose preview.
10. Lidhe përmes VITE_APPS_SCRIPT_URL dhe publiko website-in në Netlify. STAFF_PASSWORD nuk vendoset në Netlify ose frontend.

### Përditësimet veçmas
Zëvendëso dhe ruaj skriptin e plotë. Ekzekuto setupReceptionWorkspace kur rifreskon pamjet; setupMoveWell përsëritet vetëm kur përditësimi i dhënë e kërkon (përditësimi PRICE e kërkon). Për ndryshime backend publiko New version të web app ekzistues për të ruajtur /exec. Website-i publikohet veçmas. Ndryshimet e përditshme të rezervimeve nuk kërkojnë deployment. onEdit i thjeshtë i lidhur nuk kërkon trigger të instaluar shtesë dhe nuk ekzekutohet manualisht.

### Detajet e konfigurimit dhe publikimit
Website-i është statik. Google Sheets është ruajtja e vetme; Apps Script është backend-i i vetëm. Nuk ka pagesa ose mesazhe automatike. Hyr direkt në `/recepsionisti`; kjo faqe nuk shfaqet në navigimin publik. Të dhënat dhe veprimet mbrohen në server.

Shkarko ose kopjo Code.gs nga recepsioni. Në Extensions → Apps Script zëvendëso kodin. Vendos STAFF_PASSWORD (16–200 karaktere) te Script properties, privatisht. setupMoveWell plotëson automatikisht SPREADSHEET_ID nga spreadsheet-i i lidhur; nëse konfigurimi ekzistues nuk përputhet, raporton problem pa ndryshuar spreadsheet-in. Nëse përditëson versionin e vjetër, përdor STAFF_PASSWORD në vend të RECEPTION_PASSWORD. Mos dërgo fjalëkalimin në chat. Zona kohore: Europe/Tirane. Ekzekuto setupMoveWell dhe mirato lejet. Spreadsheet-i mbetet Restricted.

Setup përdor emrat e kolonave, shton kolonat që mungojnë në fund dhe krijon backup përpara ndryshimit të strukturës. Nuk fshin ID, rezervime, Notes ose kolona të tjera. Service, WhatsApp Message dhe WhatsApp Reminder shtohen pa mbishkruar kolonat ekzistuese. Shërbimet e njohura nga Notes kopjohen te Service, pa fshirë Notes; shërbimet historike të panjohura mbeten bosh. Shqyrto strukturat e vjetra dhe backup-et, pa supozuar konvertim automatik të çdo kolone.

Publiko Deploy → Manage deployments → Edit → New version → Deploy të deployment ekzistues, duke ruajtur URL /exec. Execute as: Me; access: Anyone. Website-i përdor VITE_APPS_SCRIPT_URL. Publiko ndryshimet e website-it në Netlify gjithashtu. GitHub ruan kodin, jo konfigurim privat ose të dhëna pacientësh.

### Hyrja manuale në Sheets
Plotëso Date, Time, Specialist, Status, Patient Name, Phone dhe Service. Notes është opsionale, pa informacion mjekësor. Mos shkruaj ose gjenero ID: plotësohet automatikisht për rreshta jo bosh dhe ngjitje të shumë rreshtave. ID ekzistuese nuk ndryshohet. Backend plotëson ID që mungojnë gjatë leximit nën lock. Rreshtat krejt bosh injorohen edhe kur kanë dropdown. onEdit i lidhur me spreadsheet-in ekzekutohet automatikisht kur ndryshon qelizat; mos e ekzekuto manualisht dhe mos konfiguro trigger shtesë. ID kërkon vetëm kolonën ID dhe rresht jo bosh, jo Service, kolona WhatsApp ose properties të backend-it.

Service përfshin Konsultë, Fizioterapi, Terapi manuale, Rehabilitim sportiv dhe Vlerësim postural. Shërbimi kërkohet për takime të reja; Service bosh historik lejohet. Status: Pending, Confirmed ose Cancelled. Phone ruhet si tekst; për WhatsApp përdor + dhe kodin real të shtetit, pa e hamendësuar për numra historikë.

Date ka validim native dhe format yyyy-mm-dd. Kliko dy herë qelizën Date për kalendarin; nuk qëndron gjithmonë i hapur. Mund të shkruash një datë të vlefshme. Datat dhe orët native lexohen sipas Europe/Tirane; pranohen edhe data tekstuale ditë/muaj/vit. Ora normalizohet HH:mm.

### Puna e përditshme e recepsionit
Fillo te Daily_Schedule dhe zgjidh sot në B4 (bosh ndjek gjithashtu ditën aktuale). Shqyrto Pending. Ndrysho rezervimet vetëm te MoveWell dhe mungesat vetëm te Blocks. Planifiko me Weekly_Schedule/Monthly_Overview; Tomorrow_Reminders është për takimet Confirmed të nesërme. Lidhjet WhatsApp përgatisin mesazhin; stafi e kontrollon dhe dërgon manualisht.

### Recepsioni dhe rregullat
Shto takim krijon rezervim MoveWell me shërbim, shënime opsionale, leje kontakti dhe status Pending/Confirmed të zgjedhur. Blloko disponueshmërinë krijon vetëm rekord Blocks për mungesë ose orar të zënë. Kontrollo oraret para ruajtjes; serveri rikontrollon nën lock. Ndryshimi i shërbimit ruan Notes. Rifresko dhe rihap një rekord që është ndryshuar nga dikush tjetër.

Pending/Confirmed zë vetëm specialistin, datën dhe orën përkatëse. Cancelled e liron. ALL bllokon vetëm ditën e specialistit të zgjedhur. Specialistët kanë dhoma të pavarura. Ndryshimi i orarit nuk bie në konflikt me vetveten. Shërbimi nuk ndikon në rregullat e disponueshmërisë. Oraret janë 09:00, 10:30, 12:00, 14:00, 15:30, 17:00; orët e kaluara nuk ofrohen.

Përdor filtrin e datës, Rifresko, Konfirmo, Anulo, Ndrysho orarin, Ndrysho shërbimin dhe blloqet. Rreshtat problematikë shfaqen vetëm stafit me tab, numër rreshti, fushë dhe udhëzim. Korrigjo rreshtin ekzistues, mos krijo dublikatë. Dështimi shfaq Nuk u verifikua, jo plotësisht e rezervuar. Pas ndryshimeve në Sheets përdor Rifresko. Lock mbron kërkesat e website-it, jo ndryshimet njerëzore të njëkohshme; shmang ndryshimin e të njëjtit takim gjatë ruajtjes.

### Hapësira e punës në Google Sheets
1. Shkarko skriptin e plotë nga Konfigurimi në recepsion, zëvendëso dhe ruaj Code.gs në Apps Script të spreadsheet-it. MoveWell dhe Blocks duhet të kenë kolonat e kërkuara; ekzekuto setupMoveWell vetëm kur duhet përditësuar konfigurimi bazë.
2. Zgjidh setupReceptionWorkspace → Run, mirato lejet dhe kthehu te Sheets. Krijohen Daily_Schedule, Weekly_Schedule, Monthly_Overview dhe Tomorrow_Reminders. Nuk ndryshohen rekordet MoveWell/Blocks, nuk plotësohen ID dhe nuk instalohen trigger shtesë.
3. Lidhjet sipër hapin tab-et sipas ID reale. Hapet fillimisht Daily. B4 është zgjedhës native date në Daily, Weekly dhe Monthly; bosh nënkupton sot/muajin aktual. Java fillon të hënën. Tomorrow përdor gjithmonë ditën e nesërme në Europe/Tirane dhe vetëm takimet Confirmed.
4. Ndrysho rezervimet vetëm te MoveWell dhe blloqet vetëm te Blocks. Daily tregon numërime statusesh, detaje pacientësh dhe blloqe të veçanta sipas specialistit. Weekly/Monthly janë përmbledhje pa emra pacientësh ose Notes. Lidhjet vetëm përgatisin mesazhe: kontrollo dhe dërgo manualisht.
5. Formulat pasqyrojnë ndryshimet e burimit. TODAY përdor zonën kohore të spreadsheet-it dhe rillogaritje çdo minutë; përditësimi pikërisht në mesnatë nuk garantohet. Nuk duhet ekzekutim ditor i skriptit. Paralajmërimi nënkupton përmbledhje të paplotë: kontrollo problemet private në recepsion dhe korrigjo rreshtin burimor. Gabimi i llogaritjes nuk nënkupton mungesë takimesh.
6. Riekzekutimi ruan rekordet burimore dhe datat e vlefshme B4. Formulat e pandryshuara ruhen; para rindërtimit krijohet backup i pamjes ekzistuese. Mos ruaj të dhëna personale në tab-et e gjeneruara. Mbrojtja vetëm paralajmëron për ndryshime aksidentale, nuk kontrollon aksesin: sharing mbetet Restricted.
7. Recepsioni i website-it hap Sot dhe ofron Ditë, Javë, Muaj dhe Kujtesat për nesër. Navigimi ndryshon periudhën; klikimi i ditës hap detajet. Rifresko pas ndryshimeve në Sheets. Veprimet ekzistuese, blloqet e pavarura, fjalëkalimi dhe kyçja nga pasiviteti ruhen.
8. Ruajtja dhe ekzekutimi i setup përditëson Sheets, jo website-in e publikuar. Ndryshimet e backend-it kërkojnë New version të web app ekzistues; website-i publikohet veçmas. Ruaj të njëjtën URL /exec.

### Lista e kontrollit real për pamjet
Simulimet lokale kontrollojnë ndërtimin dhe ruajtjen, jo ekzekutimin real të formulave Google ose pamjen në shfletues. Kontrollo katër tab-et pa gabime, lidhjet drejt tab-eve të sakta, B4 bosh dhe me datë, kufijtë hënë/diel dhe muaj/vit, përjashtimin e Cancelled nga totalet aktive dhe vetëm Confirmed te Tomorrow. Me rekorde imagjinare provo ndryshime burimore, blloqe ALL të pavarura, paralajmërime për rreshta problematikë/konflikte, lidhje manuale, riekzekutim dhe ruajtje datash/backup. Në website-in e publikuar kontrollo Sot, navigimin, klikimin e ditës, numërimet, veprimet, rifreskimin, daljen dhe telefonin. Mos dërgo mesazhe prove pacientëve realë.

### Mesazhi i pacientit dhe kyçja e recepsionit
Mesazhi opsional ka deri në 300 karaktere, pa diagnoza ose histori mjekësore, dhe ruhet te Notes veçmas nga Service. Shfaqet vetëm stafit të autorizuar. Pas dështimit të dhënat mbeten në formular. Setup konverton datat tekstuale ISO në data native pas backup-it; datat e panjohura nuk ndryshohen dhe shfaqen në problemet private.

Recepsioni i website-it kyçet pas 30 minutash pa aktivitet: pastron fjalëkalimin nga memoria, rekordet dhe detajet e redaktimit. Kërkohet hyrje e re. Kthimi në faqe kontrollon kohën e kaluar; përgjigjet e vonuara nuk rihapin rekordet. Google Sheets nuk kyçet. Çdo veprim privat kontrollon ende STAFF_PASSWORD.

Disponueshmëria rifreskohet pas zgjedhjes, kthimit në faqe, çdo 30 sekonda kur faqja është e dukshme dhe para një ruajtjeje të re. Ora e padisponueshme pastrohet. Riprovimi i pandryshuar pas ruajtjes së pasigurt ruan ID dhe orën dhe ia lë serverit kontrollin, për të mos ngatërruar rezervimin e vet me konflikt.

### Mesazhet, çmimet dhe problemet
WhatsApp Message dhe WhatsApp Reminder janë lidhje native me etiketa; URL-të e gjeneruara ekzistuese ruhen në backup para konvertimit. Përmbajtja e panjohur personale nuk mbishkruhet. Mesazhet nuk përfshijnë Notes ose Mesazhin e pacientit. Pending përdor tekst neutral, jo konfirmim. Janë lidhje klikueshme që përditësohen pas ruajtjeve dhe ndryshimeve manuale; kujtesat vetëm për takime Confirmed. Lidhjet dhe kolonat e tjera ruhen. Recepsioni ofron lidhje konfirmimi, anulimi, kujtese dhe telefonate. Kontrollo mesazhin dhe dërgoje vetë; asgjë nuk dërgohet automatikisht.

Konsulta kushton 2,000 lekë / €20; çdo trajtim tjetër i listuar kushton 3,000 lekë / €30. Janë çmime të dhëna veçmas, jo konvertim valutor. Shqip shfaq lekë; anglisht euro. Çmimet lidhen nga menuja dhe shfaqen pranë shërbimeve në formular. PRICE ruan të dyja shumat për rezervime të reja nga website-i dhe rreshta manualë të redaktuar me shërbim të vlefshëm dhe PRICE bosh. Setup nuk plotëson çmimet historike; ndryshimi i statusit/orarit ruan çmimin ekzistues. Ndryshimi i shërbimit nga recepsioni përditëson çmimin. Zëvendëso skriptin e plotë, ekzekuto setupMoveWell për kolonën PRICE me backup, publiko New version të web app dhe website-in veçmas. Rezervimi nuk është pagesë.

configuration: kontrollo SPREADSHEET_ID, setup dhe emrat unikë të kolonave. unauthorized: kontrollo STAFF_PASSWORD privatisht. Nuk u verifikua: kontrollo rreshtat problematikë, lidhjen dhe versionin e publikuar. ID që mungon: ekzekuto setup, ndrysho rreshtin ose rifresko. Rekord i vjetruar: rifresko dhe rihape. WhatsApp mungon: nevojitet numër ndërkombëtar real. Ndryshimet nuk shfaqen: kodi kërkon New version; website-i publikim Netlify. Ndryshimet e përditshme të takimeve nuk kërkojnë deployment.

Testet lokale përdorin të dhëna imagjinare dhe simulim Google. Pas publikimit kontrollo realisht ID automatike, ngjitje shumë-rreshtëshe, ID të pandryshuara, dropdown-et, kalendarin, orët native, një takim/një orar, specialistët e tjerë, anulimin, ALL, ndryshimin e orarit, problemet private, riprovimet dhe fjalëkalimin. Mos dërgo mesazhe prove pacientëve realë. Para përdorimit real, shqyrto kontaktet, profilet, oraret dhe privatësinë.
