<p align="center"><img src="web/icon.svg" alt="tinyprobe logo" width="72"></p>

# tinyprobe-app

Call your API and run your tests from the browser, with no terminal and no editor. tinyprobe-app is the visual side of [tinyprobe](https://github.com/kikutano/tinyprobe): it opens the folder of your API tests, lets you send any request from a form, runs workflows and shows every request and response.

<p align="center">
  <img src="media/screen.png" alt="tinyprobe-app showing a workflow as a diagram after a run: twelve steps in order, the log-in sequence grouped, each step with its status and time and the values it uses and saves, the token in orange from the log-in step to every step that uses it, the id of the created user in blue" width="900">
</p>

<p align="center">
  <img src="media/flow-run.gif" alt="A workflow's diagram lighting up as it runs: each step turns green in turn, the items of a for_each step count up, and the token and the list of users are colored the same where they are saved and where they are used" width="51%">
  <img src="media/flow-until.gif" alt="A workflow that waits for a report: the step with until counts its attempts while it polls, then turns green; the report id is saved by the first step and used by the second" width="47%">
</p>

- **One small download.** A 3.5 MB program for Windows, macOS or Linux, with nothing else to install: no account, no cloud, no Node, no .NET.
- **Your files, not a copy.** The app works on the YAML files of your folder. What you create here runs unchanged with `tinyprobe run` in a terminal and in CI, and what your team writes in an editor shows up here.
- **The same engine as CI.** Every request and every check is done by the `tinyprobe` program, so a workflow that passes here passes in your pipeline.

## Install

**Linux and macOS**, in a terminal:

```bash
curl -fsSL https://raw.githubusercontent.com/kikutano/tinyprobe-app/main/install.sh | sh
```

**Windows**, in PowerShell:

```powershell
irm https://raw.githubusercontent.com/kikutano/tinyprobe-app/main/install.ps1 | iex
```

One command does everything: it downloads the app, checks it against the release's checksums, adds the **tinyprobe** icon (Start menu and desktop on Windows, Applications on macOS, the applications menu on Linux), and downloads `tinyprobe` too if you do not have 0.20.0 or newer. Then start tinyprobe from its icon: a small window says the app is running, and the app opens in your browser. **Closing that window stops the app.** Run the same command again to update it.

### Or download it

1. Download the file for your computer from the [latest release](https://github.com/kikutano/tinyprobe-app/releases/latest):

   | Computer | File |
   |---|---|
   | Windows | `tinyprobe-app-win-x64.zip` |
   | Mac with Apple silicon | `tinyprobe-app-osx-arm64.tar.gz` |
   | Linux | `tinyprobe-app-linux-x64.tar.gz` (`linux-arm64` for ARM, `linux-musl-*` for Alpine) |

2. Unpack it and double-click `tinyprobe-app`. The first time, the page offers to download `tinyprobe` (about 4 MB, checked against its checksum) and to add the tinyprobe icon. After that, start it from the icon.

The app is not signed yet, so a downloaded file shows a warning at its first start (the install command above avoids it):

- **Windows**: "Windows protected your PC". Click **More info**, then **Run anyway**.
- **macOS**: "cannot be opened because the developer cannot be verified". Open **System Settings → Privacy & Security** and click **Open Anyway** next to tinyprobe-app, or right-click the file and choose **Open**.
- **Linux**: if a double-click does nothing, run `./tinyprobe-app` once in a terminal; then use the icon it adds.

In Chrome and Edge, **Install app** (in the address bar) gives tinyprobe its own window.

## What you can do

- **Open a folder**: usually the `tinyprobe/` folder of a project (opening the project opens it). Recent folders are one click away. It opens on its first endpoint; a folder without tinyprobe files opens on **Start here**: connect tinyprobe to your coding agent (Claude Code, VS Code, Cursor), give it the prompt shown, and the endpoints it writes show up when you come back.
- **Send a request**: pick an endpoint in **Collections** (one per API file; the filter finds one by name or path), fill in its values (grouped as **Path**, **Query** and **Body**; a query parameter left empty is not sent, and the JSON body shows as it will be sent while you type) and click **Send**. Under the URL a line says where the request goes (`Sends http://localhost:5180/products · baseUrl from env.local.yaml`); the response shows under it, with its status, time, size, the body in colors and the headers; an error shows its title and each field in error first. When nothing answers, it says why and what to check: is the backend running, and where does `baseUrl` point.
- **Run workflows**: a workflow is a test: steps that call endpoints, check the answers and pass values (a token, an id) from one step to the next. **Run** runs it, **▶ Up to here** runs it up to a step and shows that step's response, and on a later step continues from where it stopped instead of running the steps before it again (tinyprobe 0.25.0 or newer; **↺ From the start** runs them again), **Run all workflows** runs the folder. **⊘ Skip** on a step leaves it out of the workflow's next runs without changing the file, until you turn it back on (tinyprobe 0.24.0 or newer).
- **See how a workflow works**: its steps as a diagram, with a colored line for each value a step saves (a token, an id) down to the steps that use it, and what comes from the environment. It lights up as the workflow runs; click a step to see what it sends, checks and saves.
- **Pick and edit the environment**: the env file (`env.local.yaml`, `env.staging.yaml`...) with the base URL and the credentials. **+** next to it creates a new one, empty or as a copy of another, so that a staging environment changes only its `baseUrl`. **Environment** lists its variables: change a value, add or delete one, and the file is rewritten line by line, its comments and order kept. Values whose name looks like a secret are hidden until you show them.
- **Log in once**: an endpoint can save values of its response as **global variables** (`login` saves `token`), and every endpoint that uses `${token}` then works on its own, no workflow needed. Each endpoint shows what it saves and uses, with a green check when the value is there and **▶ Call login** when it is not; any value of a response can be saved with one click, and **Global variables** lists them. They are kept in `globals.local.json` in your folder: keep it out of Git. Workflows use them only when you turn it on.
- **Look back**: **History** keeps the last 50 requests you sent, with their responses. Open one again, or send it again with the environment picked now. It is kept in the app's folder on your computer, not in your project, since requests carry credentials.
- **Edit without YAML**: **+ New endpoint** writes a new endpoint into an API file, or starts a new one; **Edit** changes an endpoint; **Auth sets** adds a bearer token, an API key, Basic or OAuth2 to an API file; **+ New workflow** starts a test, **✎ Rename** and **⧉ Duplicate** rename it or copy it under a new name, and its **Edit** view adds, changes, moves and deletes steps (a step of the diagram has **⧉ Duplicate**, **+ Add after** and **✕ Delete** too) (the endpoint, its values, the expected status, checks on the response, the values to save). Only the changed part of the file is rewritten, and tinyprobe checks the file before it is kept, so a form never leaves a broken file. What the forms do not cover (`until`, `for_each`, sequences, schema checks) is edited as YAML, one block at a time. Editing needs tinyprobe 0.21.0 or newer.

A request sent on its own remembers nothing for the next one. Values that go from one request to another are saved by a workflow, so every test says where its values come from and runs the same way everywhere.

<p align="center">
  <img src="media/run.png" alt="The result of a run up to step 5: the steps with their status and time, and for the selected step its checks, among them a JSON Schema check against the OpenAPI document, then the request as sent and the response with its headers and body" width="49%">
  <img src="media/editor.png" alt="The form of a workflow step: the endpoint it calls, the values it sends, the expected status 201, three checks on the response body, and the user id it saves for the next steps" width="49%">
</p>

No tinyprobe files yet? Ask your coding agent to write them from your backend, a Postman collection or an OpenAPI document: the prompts are in the [tinyprobe README](https://github.com/kikutano/tinyprobe#migrate-with-your-ai).

## Which tinyprobe it uses

The versions of the app and of tinyprobe are next to the name, and **↑ Update** appears when a newer one is out. The app needs tinyprobe 0.20.0 or newer, and its visual editor 0.21.0. It uses the `tinyprobe` you installed yourself when it is new enough, otherwise its own copy, which it downloads from the [tinyprobe releases](https://github.com/kikutano/tinyprobe/releases) and updates from **Settings**. A tinyprobe on your `PATH` is yours to update (`tinyprobe update`). Running the install command again updates the app and its own tinyprobe.

## Security

The app sends requests with the credentials of your environment files and writes files, so nothing else on your computer may use it:

- it listens on `127.0.0.1` only: other computers cannot reach it;
- the page gets in through a one-time link that the app opens, which becomes a cookie no other web page can read or send;
- requests that do not come from the app's own page, or that name another host, are refused;
- it reads and writes files only inside the folders you opened.

Requests and responses are shown as they were sent, `Authorization` headers included. They stay in your browser: the app sends nothing anywhere except your own requests, the download of tinyprobe when you ask, and, once a day, a request to GitHub for the latest release of the app and of tinyprobe, which sends nothing about you (turn it off in **Settings**).

The app's settings are in `%LOCALAPPDATA%\tinyprobe-app` on Windows, `~/Library/Application Support/tinyprobe-app` on macOS and `~/.local/share/tinyprobe-app` on Linux.

## Command line

```text
tinyprobe-app [folder] [--port <n>] [--no-open]
tinyprobe-app --install
```

`folder` opens that folder; `--port` picks the port on `127.0.0.1` (the default is the last one used, first 4747); `--no-open` prints the link instead of opening the browser. `--install` is what the install commands run: it copies the app to its folder, adds the icon and downloads tinyprobe if needed. On Linux and macOS the install command also links `tinyprobe-app` in `~/.local/bin`.

## How it is built

A small launcher (C#, Native AOT, no ASP.NET) serves a page of plain HTML, JavaScript and CSS, with no framework and no build step, and runs `tinyprobe inspect`, `call` and `run`. The app is a client of tinyprobe: it reads only its public JSON protocol, and tinyprobe does not know the app exists ([decision 0004](https://github.com/kikutano/tinyprobe/blob/main/docs/decisions/0004-the-app-is-a-client-of-the-cli.md)). The design is in [spec 0017](https://github.com/kikutano/tinyprobe/blob/main/docs/specs/0017-app.md); the plan for this repository and tinyprobe is the tinyprobe [ROADMAP](https://github.com/kikutano/tinyprobe/blob/main/ROADMAP.md) (M5).

```bash
scripts/dev.sh check   # build, unit tests (dotnet and node), Native AOT, end-to-end, size and start-up budgets
scripts/dev.sh run     # start the app from the sources, with its settings in .dev/data
```

The end-to-end checks need `tinyprobe` and the tinyprobe repository next to this one (`../tinyprobe`), for its examples and test server. [CLAUDE.md](CLAUDE.md) maps the code.

## License

Copyright (C) 2026 Gaetano Luigi Lenoci

tinyprobe-app is free software: you can use, change and share it under the terms of the [GNU General Public License, version 3](LICENSE) (GPL-3.0-only). A changed version may be shared, even for a fee, only under the same license and together with its source code.

Releases up to 0.4.4 were published under the MIT License, which still applies to them.
