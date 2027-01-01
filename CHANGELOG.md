# Changelog

All notable changes to this project are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/)
and the project uses [Semantic Versioning](https://semver.org/). It is a personal tool, built and tested by a single
author. Versions before 1.0.0 were **betas**.

## [Unreleased]

## [1.2.0] — 2027-01-01

> The budget can move money between your own accounts.

### Added

- **Budget lines that are a transfer between your accounts.** *Ahorros, 200 €* can say which account the money leaves and which account or pot it goes to. Ticking the line as paid records the transfer with the real amount and changes both balances; unticking it, or undoing the transfer in *Cuentas*, reverses it. It is neither an expense nor an income, but it is subtracted from what is left of the salary like any other line. New months keep the accounts. It is only offered when there are two accounts or pots to move money between.

### Fixed
- **Money no longer appears or disappears when undoing a transfer with a deleted account.** Deleting a pot already returns its money to its account, so undoing an old transfer to it added the money twice. A transfer that has lost one of its accounts or pots can no longer be undone.
- On the web, screen readers are told whether a budget line is ticked as paid.

### Upgrading
- **One migration**, applied by the deployment after its backup. It adds columns to the budget and transfer tables and does not change existing data.
- **Balances that are already wrong are not corrected.** If a transfer with a deleted account or pot was undone before this version, adjust that balance by hand.
- **The web and the API are deployed together.** Reload any tab left open.
- **Android** needs a new APK to get the changes.

### Known limitations
- The money of a transfer line cannot leave a pot, and credit cards can be neither its origin nor its destination.
- The transfer is always dated the day the line is ticked.

## [1.1.0] — 2026-12-31

> Months can start on payday, and the budget is ordered by dragging.

### Added

- **Start a month on payday.** Around the end of the month the overview offers *Empezar enero*: pick the day you were paid and everything from that day counts for the new month in the overview, movements, budget and analysis. Movements keep their real date, the app says how many change month before you confirm, and it can be changed or undone from the dates under the month's name. Without using it, months are still calendar months.
- **Order the budget by dragging.** In edit mode every line and every group has a handle for the mouse or the finger: a label follows it and the rest move aside to leave the gap where it will land. The screen scrolls near its edges, Escape cancels on the web, and lines stay within their group.

### Changed
- **Budget on desktop**: groups are laid out in columns that fill the height, without the empty gaps next to tall cards.
- **The arrows stay** as the alternative for keyboard and screen readers, and rows now slide to their new place.
- **Motion**: on release, the label keeps the speed of the finger as it settles; the overview's notices fade in; and the month's dates respond when pressed.

### Fixed
- **Animation curves on iOS and Android.** Buttons, progress bars, notices and the type selector used a curve format that Reanimated only accepts on the web; its native code rejects it with an error. Present since 0.6.0.

### Upgrading
- **One migration**, applied by the deployment after its backup. It adds a table (`MonthStart`) and does not touch existing data.
- **The web and the API are deployed together.** Reload any tab left open.
- **Android** needs a new APK to get the changes.

### Known limitations
- Dragging lines between groups is not possible.

## [1.0.0] — 2026-12-29

> First stable release: a new look (*Tinta y lima*), a desktop version of the web, recurring charges, accounts and credit cards, reminders before a charge, and payments made with the phone proposed as expenses.

### Added

**Accounts and cards**
- **Accounts with a balance.** Every expense subtracts and every income adds. An account can hold **pots** (*apartados*) with an optional goal and date (*"64,29 € al mes para llegar en julio"*). Transfers between them are neither an expense nor an income and can be undone, and a balance can be corrected without inventing an expense. Accounts are optional: without them nothing else changes.
- **Credit cards.** A purchase is an expense on the day you make it and adds to what you owe. On the bill's day the server records the transfer from the account, with what was bought up to the closing day; it is not counted as a second expense. Early payments are taken off the bill.

**Recurring charges** (*Recurrentes*)
- **Weekly, monthly or yearly expenses and incomes.** When the day comes the movement is recorded on its own, or the overview asks first, as you choose. If the server was down, the missing ones are recorded with their own date, and never twice.
- **Linked to the budget and to accounts.** A recurring expense can pay its budget line, and can say which account it is charged to and which pot the money comes from: the overview then tells you how much to move, and records the transfer with one tap.
- **Reminders before a charge**, 1, 2, 3 or 7 days ahead, as web push notifications, with your own text, the hour you choose and an option to hide amounts. On iPhone they need iOS 16.4 and the web app on the home screen. They stay off until the server has its keys (see *Upgrading*).

**Payments made with the phone**
- **Android:** payments with Google Wallet are read from its notifications and proposed in the overview. They stay on the phone until you confirm them. It needs an APK: it does not work in Expo Go.
- **iPhone:** a Shortcuts automation sends each Apple Pay payment to the server with its own key, which can only propose payments (it opens no session and reads no data; only its hash is stored).
- Nothing counts as an expense until you confirm it, and you can choose which account or card these payments go to.

**Adding and finding movements**
- **Quick entry**: a numeric keypad of its own, the categories used recently first, and **favourites** that record an expense with one tap.
- **Automatic category**: a description used before brings the category of the last time, and says so.
- **Search in the whole history**, also by category, with the total of everything found.

**Everything else**
- **Analysis**: the categories that grow the most against the previous three months, the average spending per weekday, and **export to CSV** (a month or a year, ready for a spreadsheet in Spanish).
- **Desktop web** from 1000 px: a side menu, two-column screens, and a panel to add and edit without leaving the list.
- **App lock** with fingerprint, Face ID or the phone's code (iOS and Android).
- **Light, dark or system theme**, chosen in *Ajustes*, and **30 icons** for the categories.

### Changed
- **New look, *Tinta y lima***: paper, ink and a lime accent, the Geist typeface, and a new icon and splash screen. Four tabs and a central **+**; *Categorías* moves to *Ajustes*.
- **Overview**: what you have left this month and how much you can spend per day, already discounting the recurring charges still to come; the change against last month; and bars per category instead of the donut.
- **Movements** are grouped by day, with swipe to delete and an undo.
- **Budget**: a single *Libre* figure (salary − paid − pending) replaces the planned and real remainders. It counts the real amounts, so a cheaper bill frees money.
- API: `GET /api/transactions` also returns `balance`, the total of everything filtered.

### Fixed
- **Data of the previous account could still be seen** on the same device after signing out and into another one.
- Identical requests at the same time (sign-up, a new category or group, favourites, colours) ended in a `500`, and could create two groups that receive what is left of the salary.
- The email no longer distinguishes upper and lower case when signing in. A malformed body answers `400`, and the token of an account that no longer exists `401`, instead of `500`.
- Web selectors tell screen readers which option is chosen.

### Security
- Security updates of transitive dependencies, among them `qs` in the API.
- A CI step that looks for secrets and leftover files in the production image only took its last check into account; now any of them fails the build.

### Upgrading
- **Ten migrations**, applied by the deployment after its backup. They add tables and columns. Only one changes existing rows: emails become lower case, unless that would clash with another account, and if a user had several groups that receive what is left, only the oldest keeps doing so (none is deleted).
- **The web and the API must be deployed together**, as the pipeline does. Reload any tab left open.
- **Reminders** need `VAPID_PUBLIC_KEY` and `VAPID_PRIVATE_KEY` on the server ([`deploy/vps/README.md`](./deploy/vps/README.md), 3.11). Without them everything else works.
- **Android** needs a new APK (native modules for the lock, files, sharing and payment detection).

### Known limitations
- Payment detection on Android and the iPhone automation have not been tried with real payments: neither Google nor Apple documents the exact text they provide, so the reader may need adjusting.
- Only euros. The search distinguishes accents.

## [0.6.0] — 2026-12-14 — Beta

> Motion and native feel release: smoother animations and colour picker, a haptic and a native sheet on payment, and a native app that compiles again with the Expo packages up to date.

### Added
- **A haptic confirmation on paying.** Confirming the payment sheet (a paid line, a refund, an expense added to an envelope) vibrates once when the server has accepted it, on iOS and Android (`expo-haptics`, new dependency). It never replaces what is shown on screen and does nothing on the web.
- **The payment sheet is a native sheet on iOS.** *Marcar como pagada / cobrada* and *Añadir gasto* open as a `formSheet` that rises to 70 % of the screen and can be pulled up to full height or dismissed downwards, instead of a full-screen modal. On Android it stays a normal modal and on the web it looks the same. The long forms (new or edit a movement) are still modals.
- **Budget bars grow instead of jumping.** The limit bar of a group and the bar of an envelope animate their width (220 ms, strong ease-out) when you add an expense; they appear already in place on first load.
- `constants/motion.ts`: the app's motion vocabulary (the two easing curves, every duration and the layout animations) in a single place, with a test that no UI animation passes 300 ms.

### Changed
- **The type selector of a movement** (*Gasto / Ingreso / Reembolso*) uses the same sliding-pill selector as *Movimientos* and *Presupuesto* instead of a hand-made row of buttons.
- **Fades and row moves have an easing curve.** Content fading in, rows leaving and the month label of the selector had none, so the web played them linearly; they now use the app's ease-out (rows closing a gap, ease-in-out).
- **The overview donut** draws in 300 ms (it used to take 450 ms and redraw from zero on every change of data): each arc is drawn from zero only when it appears and otherwise slides from where it was to its new size.
- **The loading skeleton** pulses with a Reanimated CSS animation, which also runs off the JS thread on the web, instead of one `Animated` loop per skeleton.
- **The colour picker follows your finger on the UI thread.** The saturation/brightness square and the hue strip use `Gesture.Pan()` and shared values: the handle no longer waits for React to render on every move, while the colour preview and the hex field still update live. The app is wrapped in `GestureHandlerRootView`, which gestures need to respond.
- **Large text is tighter.** The title and subtitle get a negative letter spacing (about -0.02 em) and the subtitle a tighter line height (38 instead of 44). Body text is unchanged.
- The colour picker handles use `boxShadow` instead of the deprecated `shadow*` props (the web warned about them).
- **`pointerEvents` moves into `style`.** The donut's centre label, the colour picker's layers and handles, and the date field of the movement form used the deprecated `pointerEvents` prop, which the web reported in the console on every page. They now declare it in their styles, with the same behaviour, and a test fails if a component brings the prop back.
- **The web shell** (`src/web/appShell.ts`, now tested): the viewport adds `interactive-widget=resizes-content` so the Android keyboard resizes the visible area, the page declares `color-scheme: light dark`, and a long press on a button, option or tab no longer selects its label (text content is still selectable).
- **The Expo packages are back in line with SDK 57** (`npx expo install --fix`; `expo-doctor` passes 21/21 where it reported 8 packages out of date): `expo` 57.0.32, `expo-router` 57.0.30, `expo-linking` 57.0.13, `expo-splash-screen` 57.0.11, `expo-constants` 57.0.23, `jest-expo` 57.0.6, `@expo/vector-icons` **15** (every Feather icon the app uses still exists in its glyph map) and `eslint-config-expo` **57**. `react-native-svg` is covered by the fix below. Both native bundles and the production web build still build.
- **The new lint rules are met by changing the code, not by switching them off.** `eslint-config-expo` 57 brings the React Compiler rules, which flagged 11 places (the app does not use the compiler, but the rules point at real fragility):
  - Pagination in *Movimientos* and the selected day now reset **during the render** (`useResetWhenChanged`) instead of in an effect: before, a new filter was briefly painted with the old page number and a request could go out for page 3 of the new filter before going back to 1.
  - The session is read once on start with `useRunOnce` (it also survives React's strict mode) instead of a state flag set inside an effect.
  - `use-color-scheme.web` tells server rendering from the browser with `useSyncExternalStore` instead of a state set in an effect.
  - The month selector keeps the last seen month and the direction of the change in state, not in a ref read while painting. As a side effect the direction of the label animation now holds until the next change (it used to fall back to "forward" on any unrelated repaint, so a month label leaving after going back slid the wrong way).
  - The drag hook of the colour picker no longer keeps refs: it hands the latest `onMove` through `useStableCallback` and takes the size from the shared values.
  - The four forms read their fields with `useWatch` instead of `watch`, which the compiler cannot optimise.

### Fixed
- **The native app (Expo Go, iOS and Android) compiles again.** `react-native-svg` 15.11.1 imported `buffer` without declaring it and nothing installed it, so the native bundle failed with *Unable to resolve module buffer*. The web and the tests never load that code, so it went unnoticed (production is web only). `react-native-svg` is now at **15.15.4**, the version Expo SDK 57 expects (`npx expo install react-native-svg`), which no longer imports `buffer`; no new dependency was added. A test now walks the sources of `react-native-svg` and fails if any package it imports is not installed. Both native bundles (`expo export --platform ios --platform android`) build, and the overview donut and the colour picker draw the same on the web.

## [0.5.1] — 2026-11-05 — Beta

> Hotfix: a refund (what someone pays you back for a shared expense) now reduces the expense it compensates instead of being left out of *Movimientos* and the overview.

### Fixed
- **A refund now reduces the expense it pays back.** Some things are paid by one person and split afterwards (half of the internet bill, half of a dinner for two). Ticking a refund line in the budget only set a mark, so the full expense stayed in *Movimientos* and in the overview as if you had paid it all. A **refund is now an expense with a negative amount** in the category of the expense it compensates, so every figure is net: the dinner of 50 € and the 25 € your partner pays you back leave 25 € in *Ocio*, in the monthly bars, in the total spent and in the balance, and the refund is **not** counted as income.
  - **Ticking a refund line.** An unpaid refund of the current or a past month now opens the same sheet as paying a line, titled **Marcar como cobrada**: it proposes the planned amount (without the minus sign, editable if they paid you back a different amount) and asks for the **expense category** it reduces, which is remembered for that line the next time. Confirming creates the refund, already linked to the line.
  - **In *Movimientos*.** The form has a third type, **Reembolso** (next to *Gasto* and *Ingreso*): you type a positive amount and it is saved negative. The list shows it with a plus sign and the income colour, in its expense category, and a screen reader reads "Reembolso de …". The *Presupuesto* field lists, for a refund, the refund lines of the month that have none yet (so a Bizum you already registered can be linked to its line) and **"Reembolso nuevo en un grupo"**: it creates, in one go, the refund and its own refund line in that group of the budget, like a new expense does (the group then shows 50 − 25 = 25 € paid). Changing the type of a movement removes the line it was linked to, as they no longer match.
  - **The budget counts it with its own sign**: the line, the group and the month totals subtract what you got back, as they already did for a refund ticked by hand.
  - **Charts.** A category or a month with more refunds than expenses ends up negative: the donut has no slice for it and the bar stays at zero instead of overflowing.
  - API: `POST` and `PATCH /api/transactions` accept a **negative amount for an expense** (never zero, and an income stays positive: `400`). `budgetEntryId` links a refund to a refund line and an expense to an expense line (`400` if the signs do not match; an income links to nothing); a refund line takes one refund, like an expense line takes one expense (the row lock that serialises parallel requests is the same one; a test fires five at once). `budgetGroupId` accepts a refund and then creates a refund line. If the amount of a linked movement changes sign it loses its line. A line with linked movements cannot change between expense and refund. The summary needed no change: it adds up amounts, so the negative ones subtract. No migration.
  - Without expense categories the sheet says so and points to *Categorías*.

## [0.5.0] — 2026-11-05 — Beta

> Budget and categories release: envelopes (variable budget lines that take several expenses), any colour for categories and groups, editable categories, and the app's own icon.

### Added
- **Envelopes: a budget line that takes several expenses.** A line such as *Supermercado* or *Gasolina* is not paid in one go: it is spent in many purchases over the month, and until now a line could be linked to only one expense, so the budget said "paid" after the first purchase and ignored the rest. A line can now be of type **Variable** (new option next to *Gasto* and *Reembolso* in the line form, with a short explanation): its amount is what you plan to spend in total, you can link **as many expenses as you want** to it, and the row shows what you have spent, what is left and a bar (*"Quedan 190,00 € de 300,00 €"*, or *"Te pasas 5,00 €"* in the expense colour when you go over).
  - **Adding an expense to an envelope.** Tapping the row (current or past month) opens the same sheet as paying a line, titled **Añadir gasto**: the amount starts empty (each purchase is a different amount), it shows what has been spent so far, and the category is the one of the last expense of that line. In a future month a tap just explains that nothing has been spent yet.
  - **Linking from *Movimientos*.** The *Presupuesto* field lists an envelope even when it already has expenses, with *"gastado X de Y"*; choosing one does not fill the amount or the description with the envelope's. A normal line is still offered only while it has no expense.
  - **An envelope is never "paid".** What it has spent is the sum of its expenses (the group totals and the month totals add them up) and it is not ticked. Unlinking or deleting one of its expenses leaves the others, and deleting the line leaves all of them as loose movements.
  - **Changing a line to or from an envelope.** From the line editor, also with *this and the following months*: a line with its single expense keeps it when it becomes an envelope; an envelope with one expense goes back to a normal paid line, with none to a normal unpaid one, and with several the server refuses and says how many to unlink first. A refund cannot be an envelope, and neither can a line that was born with an expense (it follows that expense).
  - API: `BudgetItem` and `BudgetEntry` have a new `envelope` flag (default `false`; on `POST`/`PATCH` of items and entries, also part of the template that new months copy). The entries of `GET /api/budgets/months/:year/:month` now carry **`transactions`** (a list, ordered by date) instead of `transaction`, and the `budgetEntry` of a movement includes `envelope`. **Migration** `20261107100000_budget_envelopes`: adds the two columns and replaces the unique index on `Transaction.budgetEntryId` with a plain one; it touches no data. Since the database no longer enforces "one expense per line", linking now locks the line's row inside the transaction (tests fire parallel requests at a normal line and at an envelope).
- **The app has its own icon.** The iOS and Android icons, the adaptive Android layers (foreground and monochrome, on the brand colour) and the splash image were still the Expo defaults; they are now the same white **M** on indigo as the installed web app. They are generated from that mark by `npm run icons` (`apps/mobile/scripts/generate-icons.js`, no image library needed), and a test checks that the committed PNGs are exactly that output, that the iOS icon has no transparency and that the Android foreground fits the adaptive safe zone.
- **The browser tab has a title.** The web had an empty `<title>`, so tabs, history and the installed web app showed nothing. It now reads "Presupuesto · MyMoney" (screen · app) and follows the screen you are on, both in the static HTML and when navigating; in the *pre* environment it says "MyMoney (Pre)". The sheet that adds an expense to an envelope is titled "Añadir gasto" (the one that pays a normal line stays "Marcar como pagada").
- **Existing categories can be edited.** Every row of *Categorías* has a pencil button that turns the row into an editor where you change the **name** and the **colour** (with the new colour picker). Only what changed is sent, saving with nothing changed just closes it, and the type cannot be changed there. Movements, the overview chart and the budget show the new name and colour right away.
  - API: `PATCH /api/categories/:id` now answers `400` when the new name already exists for that type (it used to end in a `500` from the database, also for two renames at the same time) and refuses to change the *type* of a category that already has movements.
- **Any colour for a category or a budget group, and your own colours are saved.** The colour field was limited to 10 fixed colours. It now ends with a **+** button that opens a colour picker: a saturation/brightness square, a hue strip and a field to type the code (`#1A2B3C`, also `#ABC` and without the `#`). It is built with `react-native-svg` (no new dependency) and works the same on the web, iOS and Android; the hex field is also the way in for screen readers (the square and the strip can be moved with accessibility actions too).
  - **Your colours stay saved.** A colour chosen this way is saved to your account (up to 24) and appears after the palette the next time, on any device. When a saved colour is the selected one, a button removes it from your colours; categories and groups that use it keep their colour. Saving the same colour twice does nothing, and a full list still lets you use a new colour, it just does not save it.
  - **A colour that would disappear is adjusted only when it is drawn.** A near-white colour on a light card or a near-black one on a dark card is moved along its lightness until it reaches a 2:1 contrast (category pill, category list and the chart of the overview). The saved colour is not changed, and the palette colours are not touched.
  - API: `GET /api/colors`, `POST /api/colors` (`{ hex }`, idempotent, stored upper case, `400` over the limit or for something that is not `#RRGGBB`) and `DELETE /api/colors/:id` (`404` for another user's colour). New table `SavedColor` (private to each user, unique per user and colour); the migration only creates the table, it touches no data.

### Changed
- Database: this release applies two migrations, `SavedColor` (creates the table of each user's own colours) and `budget_envelopes` (two columns with a default and the unique index on `Transaction.budgetEntryId` replaced by a plain one). Neither touches existing data. The web app and the API must be deployed together: the budget endpoint now returns `transactions` instead of `transaction`, so a browser tab left open on the previous web version has to be reloaded.
- The adaptive Android icon uses the brand colour as a plain background instead of the default image layer, which is removed.

### Fixed
- **Editing only the name of a category or a budget group no longer resets its colour** (and, for a category, its icon) to the default ones: the update schema inherited the defaults of the create schema, so any `PATCH` that left the colour out wrote the default colour. The app always sent every field, so it was not visible yet; the new category editor sends only what changed.

## [0.4.0] — 2026-11-04 — Beta

> Budget release: an expense is written down once (from *Movimientos* or from the budget) and ticking a planned line registers the payment, plus budgets for future months.

### Added
- **One-off expenses no longer need to be written twice.** An expense that comes out of a budget group (for example a beer from *Deseos*) is now created once and shows up in both places.
  - In the expense form, the *Presupuesto* field has a new section **Gasto nuevo en un grupo**: choosing a group creates the expense **and**, at the same time, a one-off line already paid and linked to it in the budget of the expense's month (named after the description, or the category if there is none). Linking to an existing line still works from the new section *Enlazar con una línea*.
  - In *Presupuesto*, each group has a **+** button (current and past months) that opens the same form with the group already chosen and, in a past month, its last day as the date.
  - The line follows its expense: editing the amount or the description updates it, changing the date to another month recreates it in that month, and **deleting the expense, turning it into an income or linking it to another line deletes the line that was born with it**. A one-off line you wrote yourself is never deleted this way (it just goes back to unpaid), and deleting the line from the budget leaves the expense in *Movimientos*.
  - API: `POST` and `PATCH /api/transactions` take `budgetGroupId` (not together with `budgetEntryId`; only expenses; `404` for a group of another user) and do everything in one transaction. `BudgetEntry.fromTransaction` is a new column with a default (only adds a column) that marks the lines created this way. The transaction's `budgetEntry` now includes it.
- **Ticking a planned line registers the payment.** In *Presupuesto*, ticking an unpaid line of the current or a past month (the insurance, Netflix...) no longer just marks it: it opens a small sheet, **Marcar como pagada**, with the amount (the planned one, editable if the real bill was different) and the category, and confirming creates the expense in *Movimientos* already linked to the line.
  - **The category is remembered per line.** The first time you choose it; afterwards the sheet opens with the category of the last expense that paid that same recurring line already chosen, so confirming takes one tap. A one-off line has nothing to remember from.
  - The expense is dated today, or the last day of the month when the line belongs to a past month, and takes the line's name as its description.
  - Not changed: a future month is still ticked by hand (nothing has been paid yet), a refund line is too, and a line that is already paid or linked is still undone from *Movimientos* (a tap never deletes an expense).
  - API: each unpaid recurring line of `GET /api/budgets/months/:year/:month` carries `suggestedCategoryId` (the category of the latest expense linked to that recurring line, `null` if none). No new column or migration.
- **Plan future months in the budget.** The month selector of *Presupuesto* can now go up to **12 months ahead** (it used to stop at the current month), so a known charge or expense, such as the car insurance, can be written down in advance.
  - A future month is **not saved just by looking at it**: it is shown as it would be (recurring template and last salary) with a "Mes por preparar" note, and it is only saved when you edit it, tick a line or set its expected salary. Browsing ahead therefore never freezes a month with today's template.
  - **Recurring changes reach the later months that are already saved.** Adding a recurring line, editing a line with *Este y los siguientes* or removing it with that option now also applies to the following months you had already saved (for example the one where you wrote the car insurance). Lines that are **paid, linked to an expense or edited by hand for their own month** are left alone (a removed recurring line that was paid or edited stays as a one-off line). Editing a line again with *Este y los siguientes* makes it follow the template again. Earlier months never change.
  - API: `GET /api/budgets/months/:year/:month` answers `preview: true` for a future month that is not saved (its lines carry a provisional `preview:` id and cannot be edited), and `POST .../open` saves it. The server accepts one month more than the app offers and answers `400` beyond that.
  - API: `BudgetEntry.edited` (new column with a default, no data changes) remembers the lines edited by hand for one month. `PATCH /api/budgets/entries/:id` and `DELETE /api/budgets/entries/:id?scope=template` take a `scope` (`month` by default, or `template`) and do the whole change in one transaction; the app no longer makes two requests for it.
  - In *Movimientos* the budget link of an expense dated in an unsaved future month offers no lines yet: edit that month in *Presupuesto* first.

### Changed
- Dependency updates: `zod` 3 → 4 in the backend (the only branch with the fix for the memory use when validating huge collections; same error format for the client), `vitest` 2 → 4 (clears the critical development-only alerts; tests only, it does not reach the production image) and the minor-and-patch group (`dotenv`, `tsx`, `supertest`, `typescript-eslint`, `@tanstack/react-query`, `react-hook-form`, `zustand`).
- Database: this release applies two migrations, `BudgetEntry.edited` and `BudgetEntry.fromTransaction`. Both only **add a column with a default** (no data is touched).

### Fixed
- Narrow phones (360-430 px): the legend of the category chart in the Overview no longer shrinks every category name to a single letter (it moves under the chart when it does not fit beside it); the date of a transaction is no longer split over three lines (category and date wrap onto two lines instead); and on the web the month selector and the calendar button of *Movimientos* no longer overlap (the "next month" arrow was hidden under the button).

## [0.3.0] — 2026-10-26 — Beta

> Everyday-use release: link expenses with the budget, install the web as an app, and several budget fixes.

### Added
- **Link an expense with a budget line.** In the expense form, a new *Presupuesto* field lists the free expense lines of the budget of the
  expense's month. Linking marks the line as paid with the **real amount** of the expense (the planned amount stays and is shown underneath when
  it differs) and the transaction shows which line and group it covers. One expense per line. If the amount or the description is empty when
  linking, they are filled with the planned amount and the name of the line; anything already typed is left alone.
  - API: `Transaction.budgetEntryId` (unique, `ON DELETE SET NULL`), added by a migration that only adds a column and an index. Only expenses,
    only expense lines of the same user, `409` for a second expense on the same line (the unique index also covers simultaneous requests).
    Unlinking, deleting the expense or turning it into income leaves the line unpaid; deleting the line keeps the expense, only unlinked.
    A linked line cannot be un-marked as paid or turned into a refund.
- **Install the web as an app (PWA)**: web manifest, home-screen icons (including a maskable one and the iOS touch icon), standalone display,
  light/dark system-bar colours, safe-area support (`viewport-fit=cover`) and no pull-to-refresh bounce.

### Changed
- The type of a budget line is now **Expense / Refund** (it said "Fixed / Refund", which did not read as a pair).
- Transactions refresh every time you come back to that tab: tabs stay mounted and the cache lasts 30 s, so a change made from another client
  (the phone) could show in one filter (*Gastos*) and not in another (*Todo*).
- Dependabot opens its pull requests against `pre`, and leaves out what is tied to the Expo SDK or to React (`eslint-config-expo`,
  `react-test-renderer`) and the major jumps of `zod`, `@hookform/resolvers` and Prisma, which are done on purpose and tested by hand.
- Dependency updates: `docker/login-action` 4.7, `body-parser` 1.20.9.
- Documentation: the web is served from the VPS and the Cloudflare static hosting (and its `wrangler.jsonc`) is gone from the repository.

### Fixed
- **The budget's "remainder" group now subtracts the limit of the other groups.** Its available amount was the salary minus the planned *lines*,
  so a group limit subtracted nothing until it was filled with lines: with 300 € left and a group limited to 120 €, the remainder kept showing
  300 €. Each group now sets aside the greater of its limit and the sum of its lines, and the remainder shows 180 €.
- The labels of the bottom tab bar no longer lose the descenders of "p", "g" and "j" (Presupuesto, Categorías, Ajustes) on iOS.

## [0.2.0] — 2026-10-25 — Beta

> Production-readiness release: the web app can now be served from the same VPS as the API, and the dependency and branch workflow was tightened.

### Added
- **Web served from the VPS (optional, `WEB_DOMAIN`).** The API image now also carries the compiled web and the generated config of its own
  nginx container (non-root, read-only filesystem, no capabilities, no published ports, 48 MB limit). The shared nginx terminates TLS for the
  web domain and proxies to it, so one image, one digest and one human approval deploy API and web together at the same version.
  The CSP is computed at build time (one hash per inline script) and every security header is sent exactly once.
  This keeps the web reachable when Spanish ISPs block shared CDN addresses during football matches.
- `nginx-apply.sh` and `bootstrap-cert.sh` manage both domains (each in its HTTP or HTTPS phase depending on its certificate) with a single
  `nginx -t` and a joint rollback; 14 new shell tests, and CI now builds the image with the web and starts its server under the production restrictions.

### Changed
- Dependency updates: `actions/checkout`, `setup-node` and `upload-artifact` v4 → v7, `bcryptjs` 2 → 3, `dotenv` 16 → 18, `shell-quote` and `source-map-js` patches.
- Dependabot now opens its pull requests against `pre` and ignores the Expo/React Native stack (pinned by the Expo SDK) and major jumps of `node` and `postgres`.
- `develop` and `pre` are protected like `master` (pull request, passing CI, no force-push or deletion, also for administrators).
- Documentation: the web is described as Cloudflare static assets (the earlier host) or the VPS, with the gotchas found while setting it up,
  and the 0.1.0 notes no longer claim that off-server backups are automatic (a verified-pull script is provided).

## [0.1.0] — 2026-10-22 — Beta

> **First public beta.** The core product is feature-complete and covered by automated tests. Production went live right after the
> tag: the API on a VPS (2026-10-22) and the web app on Cloudflare (2026-10-23). It is a personal tool, so there is no support commitment.

### Added

**Tracking**
- Income and expense transactions with categories: create, edit, delete and paginate; filters by type, category and month.
- Overview with monthly totals, a category donut chart and monthly bars, plus a month/year picker.
- Loading skeletons and a smooth donut animation when changing month.

**Budget (Excel-style)**
- Colour-coded groups with lines that can be ticked as *paid*.
- A recurring template that is copied into every new month (idempotent, tolerant of concurrent requests), and one-off lines for a single month.
- Monthly salary, total to spend (planned vs. actual) and remaining amount.
- Optional limit per group, with a progress bar ("€X left" / "€X over").
- A group that receives whatever is left of the salary (treats, surprises), with its own available amount.
- Refunds as negative lines; reordering of groups and lines with accessible up/down buttons (changes are announced to screen readers).
- Edit mode with a confirmation before discarding unsaved changes.

**Accounts**
- Individual, private accounts with JWT authentication; every query is scoped to the authenticated user.
- `REGISTRATION_ENABLED` to close public sign-up in production.

### Accessibility
- Four audit-and-fix rounds: screen-reader labels, headings, announced errors, large-text support, reduce-motion support, touch targets and AA contrast
  (the light-theme income/expense/danger colours were darkened to reach 4.5:1).

### Security and infrastructure
- Deployment setup for a shared DigitalOcean VPS (rolled out with this release): non-root, read-only API container, database without published ports, nginx with rate limiting
  and strict routing, Let's Encrypt, and a forced-command SSH key for CI that can only request a deployment.
- Deployment by image digest with the build's provenance attestation verified, gated by a human approval in a protected environment.
- Strict Content Security Policy for the web build; backups taken before every migration, plus a script that pulls SHA-256-verified copies off the server (restore-tested).
- Secrets never live in the repository (`.gitignore` hardening); secret scanning, push protection and Dependabot enabled; `master` protected.

### Quality and tooling
- Automated tests: 300+ client tests (Jest, React Native Testing Library), 70+ API tests (Vitest + supertest against PostgreSQL, including tenant isolation)
  and shell tests for the deployment scripts.
- CI on every pull request: lint, typecheck, build, tests with coverage, a Docker image build and boot under production restrictions, and `shellcheck`.
- API tests refuse to run against any database whose name does not end in `_test`.

### Not included yet
- Automatic payment detection (Android only), multiple accounts/wallets, and recurring expenses outside the budget.
- Screenshots and a public demo.

[1.2.0]: https://github.com/Jump0ts/mymoney/releases/tag/v1.2.0
[1.1.0]: https://github.com/Jump0ts/mymoney/releases/tag/v1.1.0
[1.0.0]: https://github.com/Jump0ts/mymoney/releases/tag/v1.0.0
[0.6.0]: https://github.com/Jump0ts/mymoney/releases/tag/v0.6.0-beta
[0.5.1]: https://github.com/Jump0ts/mymoney/releases/tag/v0.5.1-beta
[0.5.0]: https://github.com/Jump0ts/mymoney/releases/tag/v0.5.0-beta
[0.4.0]: https://github.com/Jump0ts/mymoney/releases/tag/v0.4.0-beta
[0.3.0]: https://github.com/Jump0ts/mymoney/releases/tag/v0.3.0-beta
[0.2.0]: https://github.com/Jump0ts/mymoney/releases/tag/v0.2.0-beta
[0.1.0]: https://github.com/Jump0ts/mymoney/releases/tag/v0.1.0-beta
