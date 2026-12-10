# Email alerts: setting up the script

The email alerts run from a Google Sheet in your own Google account. A script inside the sheet (`Code.gs`, next to
this file) keeps the list of subscribers, sends the confirmation emails, checks the website every six hours for new
Ledger Lines articles and new DeFi Library papers, and emails the people who asked for them. Everything is sent from
the Gmail account that owns the sheet.

This takes about ten minutes, and only you can do it, because Google asks the owner of the account to approve the
script.

## 1. Create the sheet

1. In a browser where you are signed in to the Gmail account the alerts should come from, open https://sheets.new.
2. Name the sheet "Site email alerts" (click "Untitled spreadsheet" at the top left).

## 2. Paste the script

1. In the sheet, open **Extensions > Apps Script**.
2. Name the project "Site email alerts" (click "Untitled project").
3. Delete the few lines already in the editor (`function myFunction() ...`).
4. Open https://github.com/drabetti/danielrabetti.me/blob/main/alerts/script/Code.gs, click the copy icon ("Copy raw
   file") at the top right of the code, and paste it into the editor.
5. Click the save icon.

## 3. Run setup once

1. In the bar above the code, choose `setup` in the list of functions and click **Run**.
2. Google asks for permission. Click **Review permissions** and choose your account.
3. Google then shows "Google hasn't verified this app". This appears for every script that a person writes for their
   own account. Click **Advanced**, then **Go to Site email alerts (unsafe)**, then **Allow**.
   The script asks to see and edit this sheet, send email as you, read the website, and run on a timer.
4. Back in the sheet, four tabs have appeared. The **Log** tab should show one line saying that about 770 articles and
   papers were recorded as already seen. Nobody is emailed about anything that is on the website today.

## 4. Put the script on the web

1. In the Apps Script editor, click **Deploy > New deployment**.
2. Click the gear icon next to "Select type" and choose **Web app**.
3. Description: `alerts`. Execute as: **Me**. Who has access: **Anyone**.
4. Click **Deploy** (approve again if asked) and copy the **Web app URL**. It starts with
   `https://script.google.com/macros/s/` and ends with `/exec`.

"Anyone" means that the sign-up form on the website can reach the script. It does not give anyone access to the
sheet, which stays private to your account.

## 5. Send the address

Send the Web app URL to Claude. It goes into `js/alerts.js` (`ALERTS_URL`), and from then on the "Email me" buttons
and the pop-up appear on the blog and the library. Until then they stay hidden.

Then sign up yourself on the library page, click the link in the confirmation email, and check that the
**Subscribers** tab shows you as `confirmed`.

## What the tabs hold

- **Subscribers**: one row per sign-up. Status is `pending` until the person confirms, then `confirmed`. An address that
  signs up again with other choices gets a new row, and the old one turns `replaced`. `unsubscribed` rows receive
  nothing. To remove someone by hand, set the status to `unsubscribed`, or delete the row if they ask you to delete
  their details.
- **Seen**: every article and paper the script has seen, so that nothing is announced twice.
- **Outbox**: every email, with its status (`queued`, `sent`, `cancelled` or an error).
- **Log**: what the script did on each run.

## Limits and upkeep

- A personal Gmail account can send to about 100 recipients a day from a script. Confirmations go first; alerts that do
  not fit stay `queued` and go out on the next runs.
- A new article reaches subscribers within six hours of being published. New library papers go out as one email listing
  up to 25 papers each time the library is updated.
- If something goes wrong, the **Log** tab says so. To pause the alerts, open the Apps Script editor, click the clock
  icon (Triggers) and delete the `checkForNews` trigger. Running `setup` again restarts it.
- When `Code.gs` changes, paste the new version, save, and use **Deploy > Manage deployments**, click the pencil, set
  Version to **New version**, and click **Deploy**. The Web app URL stays the same.
