# Changelog

## Unreleased

- **Endpoints first**, as in Postman or Bruno (tinyprobe's M8-2): the sidebar lists the **Collections** (one per API file) with their endpoints and a filter, then the workflows, the history and the global variables. A folder opens on its first endpoint.
- **An endpoint is a request you send**: the method and the URL with ▶ Send next to them, a line saying where it goes (`Sends http://localhost:5180/products · baseUrl from env.local.yaml`, updated as you type), and its values, headers, body and auth set in tabs. The response shows under it: status, time, size, the body in colors (Copy) and the headers. It stays there while the page is open, for each endpoint.
- **Path and query values apart** (M8-3): the values of an endpoint are grouped as **Path** (`id` of `/products/${id}`, required even when the file does not declare it), **Query** (sent only when filled in, without the same note on every row) and **Other values**. The line under the URL shows the query too, in the order of the file and encoded as tinyprobe sends it (`Sends http://localhost:5180/products?category=coffee&pageSize=2`), and a value typed as `${admin_email}` resolved. The Params tab counts the values typed (`Params · 3`), and **Clear the values** empties them.
- **The body of a request** (M8-4): its values are a group of their own, **Body**, next to Path and Query, and under them the JSON shows as it will be sent, as you type: `29.9` is a number, `"29.9"` text, a value left empty its default, a secret of the environment dots. A placeholder written in quotes in the file (`price: "${price}"`) sends text, and the preview says so. What is missing is said next to Send, not at the end of the page.
- **Errors read easily** (M8-4): before the body, a response with an error shows its title, its detail and each field in error with its message, for any backend that answers with a problem (RFC 9457) or an `errors` object by field, as ASP.NET does. A long part of the body, such as the exception of a backend in development, is folded (`▸ 4.7 KB`). A `201` and a redirect show their `Location`.
- The line under the URL takes a param's default before a variable of the environment with the same name, as tinyprobe does.
- The icons weigh 7 KB less, with the same pixels.
- **A workflow's result reads more easily**: each check is a box of its own with a thin frame and its verdict on the right, **passed** or **failed** (red when it failed, the value found under it), instead of lines where the mark and the text went to different lines and long values were cut. The request and the response of a step start closed (one you open stays open on the other steps); a single request still shows its response open. Step names wrap on two lines instead of being cut, the steps go above the details when the view is narrow, and a panel with one run no longer repeats its name.
- **Run all workflows says how it went at the top**: a framed summary over the runs, red when one failed, with the verdict, the workflows and steps passed and the time, then a line per workflow with the step that failed in it (a click goes there). It was a grey line at the end, under every run. While the workflows run it says which one is on.
- **What a workflow checks**: its `description` shows under its name in All workflows, and on hover in the sidebar, which stays one line per workflow. A name such as "Products" alone did not say. In All workflows each text has its own weight: the name, the description in grey, the file apart with the number of steps in bold, and the last run as an outcome in bold and in color (`13/13 passed`) over how long it took and when.
- **When nothing answers**, the response says why (`Connection refused (localhost:5180)`) and what to check: is the backend running, and where `baseUrl` points, with a link to the environment.
- **Start here: use AI to build the collection.** A folder without tinyprobe files shows how to connect tinyprobe to your coding agent (Claude Code, VS Code with Copilot, Cursor) and the prompt to give it; the first endpoint opens when the files appear. **+ New endpoint** stays one click away. The Claude Code setup starts with `cd` to the project's folder (`cd ~/Work/shop`, then `claude mcp add tinyprobe -- tinyprobe mcp` and `claude`): Claude Code keeps an MCP server for the folder it was added in, and a terminal opens in the home folder, where the tools would not reach the project.
- **The environment picks itself**: with nothing chosen yet, `env.local.yaml` (what `tinyprobe init` writes) is picked; ✎ next to the menu opens it.
- The folder button shows the project's name (`tinyprobe-playground`), not `tinyprobe`.

## 0.4.18

- **Where an endpoint uses a global variable**: the Uses line says where the endpoint writes it, `token: in the Authorization header (auth set bearer) · saved from login endpoint`, also in the path, the body, a form or Basic and OAuth2 auth.
- **Use a global variable from an endpoint that does not use one yet**: its Uses says "none yet" and how (write `${token}` in its path, headers, body or auth set), and **Use token as Bearer token** does it for a token: the endpoint picks the auth set that sends `Authorization: Bearer ${token}` when the file has one, or gets that header itself. tinyprobe checks the file before it is kept.
- **What an auth set sends**: under the path of an endpoint, `Auth bearer · sends Authorization: Bearer ${token}` and where each value comes from (`token: global variable, saved by login`, or the environment, or the call). In the form of an endpoint, the Auth menu shows what each set sends (`bearer — Authorization: Bearer ${token}`, `apikey — X-API-Key: ${apiKey}`) and the line under it where its values come from. The name of a set alone said nothing of what it holds.
- **Save a value as a global variable** is now a button in the color of ▶ Send, without the dots: it was hard to see.

## 0.4.17

- **The app opens again**: 0.4.16 showed an empty page after its top bar, because one of the page's modules did not load (a name declared twice, `SyntaxError` in the browser's console). A test now checks that every module of the page is valid JavaScript, which the other tests, reading the modules as text, could not see.

## 0.4.16

- **Global variables: log in once, then call what needs the token.** An endpoint can save values of its response for the next calls (tinyprobe's `globals`, spec 0023): `login` saves `token` from `$.access_token`, and `me`, which sends `Authorization: Bearer ${token}`, works on its own, no workflow needed. On an endpoint, a box shows what it **saves** (`token: from $.access_token of the response`, with the value saved now) and what it **uses** (`token: saved from login endpoint · 10:12`); a variable with a value has a green check, one not saved yet a grey circle and **▶ Call login**, which sends the endpoint that saves it with the values last typed in its form. A line flashes green when ▶ Send saves it.
- **Save a value as a global variable** from any 2xx JSON response: pick the value and a name, and the endpoint saves it from then on (the app writes `globals` into its API file, which tinyprobe checks) and now. The form of an endpoint has the same rows, under "Saves as global".
- **Global variables** in the sidebar lists them, with the value (click to see it all), the endpoint that saved it, when, and the endpoints that use it: edit, delete, delete all, or set one by hand. They are kept in `globals.local.json` in the folder you opened: keep it out of Git, it holds tokens (`tinyprobe init` adds it to `.gitignore`).
- **Workflows still start from zero**: a workflow uses the global variables only when "uses global variables" next to ▶ Run is on (off by default, per folder), for trying things by hand; CI never uses them.
- **The fields of an endpoint show the value they get when left empty**, in grey: `baseUrl` shows `http://localhost:5122/` from the environment, a global variable its value; secrets show as dots. Typing in one overrides it for that call, as before.
- **Fields in the order of the file**: the params of an endpoint were shown with the required ones first (`password` above `username`); they keep the order of the API file, a required one marked with *.
- **The `${…}` of a path and of step names are colored**, so the variables stand out from the rest of the path.
- Needs tinyprobe 0.26.0 or newer for global variables; with an older one nothing of this is shown and calls work as before.
- A tinyprobe given with `TINYPROBE_PATH` is judged by its version too, like the others: an older release no longer gets options it does not know. Only a development build (`0.0.0-dev`) is taken to have every feature.

## 0.4.15

- **▶ Up to here continues from where the last run stopped**, instead of running every step before it again: after ▶ Up to here on step 7, ▶ Up to here on step 9 runs steps 8 and 9 only, with the token, the ids and the cookies of the first run (tinyprobe's `run --resume`). It is quicker on long flows, and it does not create the same data again on every click. The steps of the last run stay in the result, dimmed and marked "from the previous run". It runs from the start, and says why in one line, when the step comes before where the last run stopped, the last run failed, the environment or the ⊘ Skip switches changed, or a step that ran was changed since (editing the next steps is fine). **↺ From the start** on the result runs the steps before it again, for example when a token has expired. The state of the last run holds tokens: it is kept only in the page, never in the browser's storage or on disk, so reloading the page forgets it. Needs tinyprobe 0.25.0 or newer; with an older one ▶ Up to here runs every step before it, as before.
- **The values of an endpoint are kept as you type them**: they were saved only when the request was sent, so coming back to the app's window (which reads the folder again) or opening another endpoint and coming back emptied the fields. They are kept per folder and endpoint, as the values sent were, and the field you were typing in gets the cursor back.
- **The request line of a step no longer cuts the method**: with a long URL, `GET` was split over two lines ("GE" and "T"). The URL wraps; the method stays whole.
- **The sidebar and the overview show the last run, ▶ Up to here included**: a run up to a step that failed left the workflow's mark at ○ (or at the result of the last whole run), as if nothing had happened. The mark is now ✗ or ✓ after any run, the overview says "up to step 6", and a run continued from the last one counts the steps of both.
- **The List view of a workflow fits a phone**: the name of a step was squeezed between the call and the buttons, a few letters per line ("is / gon / e"). On a screen up to 760 px wide the name gets the first line of its row, the call (cut with … when long) and the result go under it, and on a narrow phone the buttons get a line of their own.

## 0.4.14

- **Duplicate a workflow**: ⧉ Duplicate, next to Diagram, List and Edit, asks for the name of the copy and saves it as a new file next to the original (`Users for admins` becomes `workflows/users-for-admins.yaml`), then opens it. The copy is the original as it is on disk, comments included, with only its `name:` changed: change what you need from there.
- **Rename a workflow**: ✎ Rename, next to Duplicate, changes its name and its description where they are written. The file keeps its name, so the history and the last runs stay with it.
- **Duplicate, add after and delete a step from the diagram**: a step clicked in the diagram has ⧉ Duplicate (a copy right after it, as written, with "(copy)" after its name), + Add after (the form of a new step, put after it instead of at the end) and ✕ Delete. Edit has ⧉ and + on every row too.
- **Skip a step in runs**: ⊘ Skip, on a step of the diagram and of the list, leaves it out of the workflow's next runs (▶ Run and ▶ Up to here) without changing the file, with tinyprobe's `run --skip`. The step is dimmed and marked "skipped in runs", the result counts it as skipped, and "⊘ 2 steps skipped in runs · Run all" next to ▶ Run reminds you, and turns them all back on. The switches are kept in the browser per folder and workflow; one whose step was renamed or moved is dropped, so the app never skips a step you did not choose. If a later step needs a value only a skipped step saves, it fails and says which step was skipped. Run all workflows runs every step. Needs tinyprobe 0.24.0 or newer; with an older one the button is not shown.
- **Errors are shown again** (since 0.4.11): a save refused because the file changed on disk, a call or a run that failed, or a launcher that was restarted made the page stop with an error instead of saying what happened. A name the page's code needs was missing when it was split into modules in 0.4.11; a test now checks every module's imports.
- A step that ends with a text on several lines (`|` or `>`) took the first line of the next step with it when it was deleted, moved or saved from its form; it no longer does.

## 0.4.13

- **▶ Up to here on every step of the diagram**, not only in the list and after clicking a step: it runs the workflow up to that step, running the steps before it again, and shows its response. The button was called Run to here, which said little: it is ▶ Up to here everywhere now, with a tooltip that says what it does.

## 0.4.12

- **A form keeps what you typed when you come back to the page.** The app reads the folder again when its window comes back to the front, to see what changed in your editor, and drew the whole view again: a new request, a new workflow, a step, an auth set, a block of YAML or a value of the environment lost what was typed and not saved yet. Now only the sidebar and the top bar follow the folder while a form is open; the form stays as it was, and its save still checks that the file did not change meanwhile. ↻ still draws everything again.

## 0.4.11

- **The overview shows how the folder is doing**: every workflow with its last run (✓ or ✗, the steps passed and failed, how long it took, when, and with which environment), a ▶ Run for each, and the totals ("8 passed · 1 failed"). The last runs are kept per folder in the browser, so the overview and the marks of the sidebar are still there when the app is opened again.
- The page's code is split from one file of 2,100 lines into ES modules, one per view (`web/app/`), loaded by the browser as they are; the helpers that built the same rows of a form in three places are one. Nothing changes in what the app does.

## 0.4.10

- **On a phone**, the files of the folder are a drawer opened with ☰ instead of a box over half of the screen, and the diagram fits a narrow screen (from 280 pixels).
- **One width for forms too**: the fields of a request, of the environment and of the editor end where the buttons above them end; in the environment, every field has the same length whether its value can be shown or not.
- The sidebar's methods take the same width, so `delete_user` starts where `get_user` does; "Defaults" of a new request says what appears there instead of staying empty.
- **A smaller download.** The page's HTML, CSS and JavaScript are stored gzipped inside the app and sent to the browser as they are: the executable is 168 KB smaller (3.73 MB to 3.56 MB on Linux), with the page taking 85 KB of it instead of 253 KB.

## 0.4.9

- **Long runs are fast again.** A workflow of 500 steps took almost four minutes in the app and now takes about a third of a second, like `tinyprobe run` alone (100 steps: 7.3 s to 95 ms). Since 0.4.7 the diagram measured the page on every event of a run, which made each event slower than the one before; and the diagram, the results and the list of steps were rebuilt once per event. The page is now measured only when the window changes size, and the views are drawn once for all the events that arrived in between, at most every 100 ms in a hidden tab.

## 0.4.8

- **for_each and until in the step form.** Repeat: once, for each item of a table (a column per argument, a row per item), of a variable, or of a data file. Wait: call again until conditions hold, every so often, for at most so long, with a status and Body, Header or Cookie conditions. The YAML box keeps only schema and any checks, cookie saves, and values that are lists or objects.
- **Use steps in the step form.** "Run a sequence" picks a sequence of the folder, written relative to the workflow, and shows its params as fields: required ones marked, the others with their default. A use step no longer opens as YAML only: every step of a workflow now opens in the form.
- **Checks on headers, cookies and duration in the step form.** Each check row says what it reads: Body (a JSONPath), Header or Cookie (a name), or Duration (< 500ms). Steps with such checks open with them as rows instead of in the YAML box.

## 0.4.7

- **One width for a page.** The diagram, the list of steps and the result of a run or a request end where the buttons above them end. The diagram's steps fill that width at the page's text size; before, the picture was scaled to 760 pixels and its text came out bigger than the rest.

## 0.4.6

- **Every step opens in the form.** What the form does not show (until, for_each, checks on headers, cookies or duration, schema checks, cookie saves) is in a YAML box at the bottom of the same form, kept as it is when the step is saved; before, one such key sent the whole step to YAML. Only use steps are still edited as YAML.
- **Edit where you look at a step**: next to Run to here, in the detail of a step of the diagram and on each row of the list. Edit as YAML is one click away from the form.
- A check against null, and a value that is an empty text, keep their meaning when a step is saved from the form; before, they became "" and a value not sent.

## 0.4.5

- **License: GPL-3.0.** From this version tinyprobe-app is licensed under the GNU General Public License, version 3 (GPL-3.0-only): it stays free and open source, and a changed version can be shared only under the same license, with its source code. Releases up to 0.4.4 stay under the MIT License.
- **A clearer head for workflows and sequences**: the name, the file and the description sit in a card of their own, the file as a small chip and the description under a line, as wide as the card, so it wraps less.

## 0.4.4

- **The outcome of the last run next to Run**: "✓ 12/12 passed" in green, or "✗ 11/12 passed · 1 failed" in red, counted live while the workflow runs; after **Run to here** it says "up to step N". Its tooltip gives the time, the checks and the requests.
- More space above and below the Run row of a workflow.

## 0.4.3

- **The diagram without lines**: a workflow is a column of steps, and each value is colored the same where it is saved and where it is used. **uses** and **saves** are in bold.
- **Bigger text in the diagram**: larger fonts, and the diagram grows with the width of the page, so it reads well on large and high-resolution screens.
- **The list of a workflow's steps shows the last run**: ✓ or ✗ for each step, with its status and time, updated as the workflow runs; a click on a step goes to its request and response.
- `scripts/dev.sh run [folder]` passed `run` to the app as a folder.

## 0.4.2

- **Opening a large folder shows how far it is**: "Reading the tinyprobe files with tinyprobe: 72 of 163", with a progress bar, instead of a page that looks stuck. Reading it again later (when the page comes back after an edit) shows a thin bar at the top and leaves the view as it is.
- **Only what changed is read again**: the app remembers what each file was read from (itself, its imports, the sequences it uses). An unchanged folder answers at once (22 ms instead of 0.8 s for 163 workflows), a changed workflow reads only that file, and a changed API file reads the workflows that import it.

## 0.4.1

- **A request is not a test**: sending an endpoint (and opening a request of the History) shows its HTTP status, `401 Unauthorized` in orange, `200 OK` in green, instead of `PASSED`, and no longer shows "1/1 steps passed · 0 checks": just the request and the response. A request that cannot be sent says so instead of "The workflow is not valid".

## 0.4.0

- **New environments**: **+** next to the environment creates `env.<name>.yaml`, empty or as a copy of another one, so that a staging environment changes only the values that differ. **Duplicate** in the Environment view does the same from the one on screen.
- **Versions and updates**: the versions of the app and of tinyprobe are next to the name; **↑ Update** appears when a newer one is out, or when the visual editor needs a newer tinyprobe, and Settings says how to update each. The app asks GitHub for the latest releases at most once a day, sending nothing else; Settings turns it off.
- **The install command updates the app's own tinyprobe** too, so a copy downloaded by an older app gets the visual editor.
- Settings and the folder picker no longer show a stray `null`.

## 0.3.2

The diagram of a workflow with many values:

- **Values wrap**: `uses` and `saves` are on lines of their own, and a long list goes on the next line inside the step instead of running out to the right.
- **No line that leads nowhere**: a value saved and never used afterwards is listed in grey, `(not used)`, without a line.
- **Every arrow reaches its step**: the arrows that come into the same step are spread along its side instead of covering each other.
- **Narrower and easier to tell apart**: a column is used again once its value has ended, and values on screen at the same time never share a color (eight colors).

## 0.3.1

From the first days of use on a real project.

- **The sidebar folds**: API, Workflows and Sequences open and close, and so does each API file, with its number of endpoints. A file opens by itself when it holds what is selected; the app remembers the rest for each folder.
- **A click on a step of the diagram goes to it**: after a run, the result selects that step and scrolls to its request and response; before, to what the step sends and checks.
- **Request, then response**: a step's detail shows what was sent before what came back.
- **Saved values are folded**: their names show (`Saved  token, userId`), their values on a click.
- **Each view shows its own results**: the result of a workflow stays with that workflow, the result of a request with that endpoint; switching to another one no longer shows the previous results, and coming back shows them again.

## 0.3.0

- **The visual editor**: edit an endpoint, add and edit auth sets (bearer token, API key header, Basic, OAuth2 client credentials), create a workflow with its first step, and add, edit, move and delete its steps: the endpoint, its values, the expected status, checks on the response (equals, >, contains, is one of, matches, exists...) and the values to save. Every form shows what is written, rewrites only its block of the file, and keeps the change only if tinyprobe accepts the file. What the forms do not show is edited as YAML, one block at a time. It reads files with `tinyprobe inspect --source` (tinyprobe 0.21.0).
- **The diagram of a workflow**: its steps in order, the steps of a sequence grouped under its name, `until` and `for_each` marked, and a colored line for each saved value from the step that saves it to the steps that use it. What comes from the environment or the workflow's variables is listed above, and a value defined nowhere is shown in red. It lights up as the workflow runs (the item of a `for_each`, the attempt of an `until`), and again when the workflow is opened later. Click a step for what it sends, checks and saves, and its last result. **List** shows the steps as before.

## 0.2.0

- **Environment**: the variables of the selected env file, edited in place. A change rewrites only that variable's lines, so comments and order stay; names that look like secrets are hidden until shown. Block values (on several lines) are edited in the file.
- **History**: the last 50 requests sent from the app, per folder, newest first, with status and time. Open one to see its request and response again, or send it again with its values and the environment picked now. Kept in the app's data folder, bodies cut at 64 KiB.
- The editing of environment files and the history are shared with the VS Code extension (`web/shared/`), as the run view is.

## 0.1.1

- **Install with one command**: `curl -fsSL https://raw.githubusercontent.com/kikutano/tinyprobe-app/main/install.sh | sh` on Linux and macOS, `irm https://raw.githubusercontent.com/kikutano/tinyprobe-app/main/install.ps1 | iex` on Windows. The app is checked against the release's checksums, the tinyprobe icon is added, and tinyprobe is downloaded if it is missing; no warning for an unsigned app. Run it again to update.
- `tinyprobe-app --install`, the step the installers run: copy the app to its folder, add the icon, download tinyprobe if needed.

## 0.1.0

The first version (tinyprobe spec 0017, roadmap M5-1).

- A launcher for Windows, macOS and Linux that serves the app on `127.0.0.1` and opens it in the browser; closing its window stops it, and a second start opens the running one.
- Open a folder (a folder browser and the recent folders; a project opens on its `tinyprobe/` folder), with its API files, workflows, sequences, environments and the problems of invalid files.
- Send an endpoint from a form, run a workflow, run it up to a step, run every workflow of the folder, with live results shown by the run view of the VS Code extension.
- **+ New request** writes an endpoint into an API file, or a new one, and keeps it only if `tinyprobe inspect` accepts the file.
- Uses the `tinyprobe` on the PATH (0.20.0 or newer), or downloads its own copy, checked against the release's checksums.
- Offers an icon in the Start menu and on the desktop, in Applications or in the applications menu.
