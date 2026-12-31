# Starting Skinora automatically on Windows

Skinora can start by itself every time you sign in to Windows, so you can simply open
**http://localhost:5173** in Chrome at any time.

## How it works

| Step | What happens |
|---|---|
| 1 | You sign in to Windows. |
| 2 | About **30 seconds** later, Windows Task Scheduler runs the task **"Skinora Auto-Start"** (no window appears). |
| 3 | The task runs `scripts\windows\skinora-autostart.ps1`, which waits until the **MongoDB** service is running (up to 3 minutes). If MongoDB never starts, nothing else is started and the reason is written to the log. |
| 4 | It starts the **backend** (`npm run dev:server`, port 5000) and the **frontend** (`npm run dev:client`, port 5173) together — each only if it is not already running — and then waits for both. |
| 5 | Both servers keep running in the background until you shut down, sign out, or stop them. |
| 6 | **Every 5 minutes** while you are signed in, the same task checks again. If a server is missing (for example the start-up was interrupted, or a server stopped), it is started again. When both are running the check does nothing and writes nothing to the log. |

**Why the 5-minute check exists:** on 18 Dec 2026 the sign-in start-up was cut off by Windows right after
it had started the backend, so the frontend was never started and http://localhost:5173 refused to
connect until someone started it by hand. Now the frontend no longer waits for the backend, and any
missed or stopped server comes back within 5 minutes without you doing anything.

**No duplicates:** each server is only started if its port is free, and only one copy of the
start-up script can run at a time. It is safe to also double-click `start-skinora.bat` — it will say
the servers are already running.

The servers run hidden. Their messages are saved in the `logs\` folder of the project:

| File | Contents |
|---|---|
| `logs\autostart.log` | What the start-up task did and when — **look here first** |
| `logs\backend.log` | Backend output and errors |
| `logs\frontend.log` | Frontend output and errors |

These files are excluded from Git.

## Commands

Open **PowerShell** in the project folder (`C:\Users\user\Desktop\Skinora`) and run:

| What you want | Command |
|---|---|
| **Turn automatic start ON** | `powershell -ExecutionPolicy Bypass -File scripts\windows\skinora-autostart-setup.ps1 -Action Enable` |
| **Turn automatic start OFF** | `powershell -ExecutionPolicy Bypass -File scripts\windows\skinora-autostart-setup.ps1 -Action Disable` |
| **Check everything** | `powershell -ExecutionPolicy Bypass -File scripts\windows\skinora-autostart-setup.ps1 -Action Status` |
| Start the servers now (without restarting Windows) | `powershell -ExecutionPolicy Bypass -File scripts\windows\skinora-autostart-setup.ps1 -Action Start` |
| Stop the servers | `powershell -ExecutionPolicy Bypass -File scripts\windows\skinora-autostart-setup.ps1 -Action Stop` |

No administrator rights are needed. Turning it off does not stop servers that are already running —
use the Stop command for that.

### Using the Task Scheduler window instead
1. Press the **Windows** key, type **Task Scheduler** and open it.
2. Click **Task Scheduler Library** on the left.
3. Find **Skinora Auto-Start** in the list.
   - **Right-click → Disable** to pause it (it stays configured), **Enable** to turn it back on.
   - **Right-click → Run** to start it now.
   - The **Last Run Result** column should say *The operation completed successfully (0x0)*.

## Manual start (backup)
`start-skinora.bat` still works exactly as before: double-click it to start the servers in two visible
windows. Use it when automatic start is off, or if you prefer to see the server windows.

## Troubleshooting

| Problem | What to do |
|---|---|
| Chrome shows **ERR_CONNECTION_REFUSED** | Wait one minute after signing in, then refresh. If a server stopped, the 5-minute check starts it again — or run the **Start** command to do it now. Still failing? Run the **Status** command and read `logs\autostart.log`. |
| Status says **Auto-start task: NOT SET UP** | Run the **Enable** command. |
| `autostart.log` says **MongoDB is not running** | Press Windows, type **Services**, find **MongoDB Server**, right-click → **Start**. Then run the **Start** command. |
| `autostart.log` says **Backend did not start** | Open `logs\backend.log` and read the last lines (for example a missing `server\.env` setting). |
| `autostart.log` says **Frontend did not start** | Open `logs\frontend.log` and read the last lines. |
| Port **5000** or **5173** is used by another program | Status/Stop will say so. Close that program, then run the **Start** command. |
| Nothing in `autostart.log` after signing in | Open Task Scheduler and check the task's *Last Run Result* and that it is enabled. The task runs only for the Windows user who enabled it. |
| You moved the project folder | Run the **Enable** command again from the new folder (it updates the task). |
| You want to start fresh | Run **Stop**, then **Start**. |

The start-up scripts never change your code, database, products, orders or `.env`, and never run the
seed command.
