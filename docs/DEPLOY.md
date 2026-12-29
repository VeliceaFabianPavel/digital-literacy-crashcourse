# Running the course on your Windows Server

The course runs as a Windows service with its own account, folder and port. It listens only on the machine itself (`127.0.0.1:8790`). A tunnel brings it to the internet over HTTPS, so your router keeps all its ports closed and the game server is not involved.

Nothing here was run on a real Windows Server. The scripts were checked for the PowerShell 5.1 that Windows Server brings, and played through on Linux with stand-ins for the Windows commands.

## Which tunnel

Checked on 29 December 2026.

| | Cloudflare Tunnel | playit.gg |
| --- | --- | --- |
| HTTPS website | Part of the free plan | Only with Playit Premium |
| Certificate | Cloudflare makes and renews it | You install and run Caddy on your machine for it |
| Address | You need a domain in your Cloudflare account | A `.playit.plus` name is part of Premium |
| Made for | Websites and services | Game servers, and websites as an extra |
| Who can read the traffic | Cloudflare opens the HTTPS connection on its side | Nobody on the way, because Caddy opens it on your machine |

**Choice: Cloudflare Tunnel.** It costs nothing apart from the domain, needs one small program and no certificate work. Your router needs no change: `cloudflared` calls out on port 7844. The price is that Cloudflare could read the traffic. That is acceptable here, because the course never sends what he types. If you already pay for Playit Premium and have no domain, playit.gg with Caddy works too; the course only needs `reverse_proxy localhost:8790`.

Sources: [Set up Cloudflare Tunnel](https://developers.cloudflare.com/tunnel/get-started/), [Cloudflare downloads](https://developers.cloudflare.com/tunnel/downloads/), [HTTPS tunnel on playit](https://playit.gg/support/https-tunnel/), [playit prices](https://playit.gg/pricing).

## Install

You need Windows Server 2016 or newer (64 bit), about 1 GB of free disk space, and [Git for Windows](https://git-scm.com/download/win). Open PowerShell with **Run as administrator**.

```powershell
New-Item -ItemType Directory C:\LumenCourse
git clone https://github.com/VeliceaFabianPavel/digital-literacy-crashcourse.git C:\LumenCourse\app
Set-Location C:\LumenCourse\app
Set-ExecutionPolicy -Scope Process RemoteSigned
.\deploy\windows\install.ps1 -PublicUrl https://course.your-domain.example
```

Write your real address after `-PublicUrl`. If port 8790 is taken, the script says so; add for example `-Port 8791`.

What the script does:

- It downloads Node.js and [WinSW](https://github.com/winsw/winsw) (the program that runs the course as a service) into `C:\LumenCourse` and compares their checksums. Another Node.js on the machine is neither used nor changed.
- It builds the course and creates the service `LumenCourse`. It starts with the machine, starts again after a crash, and runs with low priority, so the game server comes first.
- The service has the account `NT SERVICE\LumenCourse`. Windows makes this account for this one service. It has no password, nobody can sign in with it, and it may write only into `data` and `service`.
- Only administrators can open `C:\LumenCourse`.

## The tunnel

If `cloudflared` runs on this machine already (`Get-Service cloudflared`), leave it alone. Skip to step 3 and add the route to your existing tunnel.

1. In the [Cloudflare dashboard](https://dash.cloudflare.com/) go to **Networking > Tunnels**, choose **Create Tunnel**, name it `lumen-course` and choose Windows, 64-bit. The dashboard shows a command with a long token.
2. Install `cloudflared` and paste your token:

   ```powershell
   $msi = "$env:TEMP\cloudflared.msi"
   Invoke-WebRequest https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-windows-amd64.msi -OutFile $msi -UseBasicParsing
   Start-Process msiexec.exe -ArgumentList '/i', $msi, '/qn' -Wait
   # Open a new PowerShell as administrator, so that Windows finds the new program.
   cloudflared.exe service install YOUR_TOKEN
   ```

   Whoever has the token can run your tunnel. Do not send it to anybody.
3. Open the tunnel in the dashboard. Under **Routes** choose **Add route > Published application**. Hostname: `course` and your domain. Service URL: `http://localhost:8790`.
4. Open `https://course.your-domain.example` on your phone with Wi-Fi turned off. The course appears.

`cloudflared` does not update itself on Windows. Run `cloudflared.exe update` every few months, then `Restart-Service cloudflared`.

## Links for the two of you

```powershell
Set-Location C:\LumenCourse\app
.\deploy\windows\invite.ps1 -Role mentor -Name "Your name"
.\deploy\windows\invite.ps1 -Role learner -Name "His name"
```

Each command prints a link and a PIN, once. Send him the link by email and the PIN in another way, such as a phone message. After five wrong PINs the link is locked for 15 minutes. Run the same command again if a link or a PIN is lost: the old link stops working, and his progress stays. A sign-in lasts 60 days.

He opens the same link on his phone to read there. Both devices share the progress.

## Backup and restore

The server copies its database every night at 03:00 into `C:\LumenCourse\data\backup` and keeps the newest 30 copies. If the machine was off at that time, it makes the copy at the next start.

```powershell
.\deploy\windows\backup.ps1                          # a copy now
.\deploy\windows\backup.ps1 -Folder D:\Backups       # a copy on another disk
.\deploy\windows\restore.ps1 -Copy C:\LumenCourse\data\backup\lumen-2027-04-14T01-00-00.db
```

The time in the file name is UTC. To save the nightly copies on another disk, add `BACKUP_DIR=D:/Backups` to `C:\LumenCourse\app\.env`, give the service the right to write there with `icacls D:\Backups /grant "NT SERVICE\LumenCourse:(OI)(CI)M"`, and run `Restart-Service LumenCourse`.

`restore.ps1` checks the copy first, stops the service, and keeps the database of now as `data\lumen.db.before-…`. What he did after that copy is still in his browser. The browser notices the gap and sends it again.

## Update

```powershell
Set-Location C:\LumenCourse\app
.\deploy\windows\update.ps1
```

It makes a backup, gets the newest version, builds it and starts it. The course is away for about a minute. If the new version does not work, the script goes back to the one from before. His browser takes the new version the next time that he opens the course after closing all its windows.

**Update without Git:** run `backup.ps1` and `Stop-Service LumenCourse`. Copy the new files over `C:\LumenCourse\app`, but keep the file `.env`. Then run `$env:Path = "C:\LumenCourse\node;$env:Path"`, `npm ci`, `npm run build` and `Start-Service LumenCourse`.

## When something does not work

| What you see | What to do |
| --- | --- |
| The address shows a Cloudflare error page | `Get-Service LumenCourse, cloudflared`. Start the one that is stopped. |
| The service does not start | Read the newest file in `C:\LumenCourse\service`. |
| `http://localhost:8790` works on the machine, the public address does not | The Service URL of the route has to be `http://localhost:8790`, not `https`. |
| He sees "The course server does not answer" | His work is saved in his browser and is sent later. Look at the two services. |

## Remove it

```powershell
.\deploy\windows\backup.ps1 -Folder D:\Backups       # if you want to keep the progress
Stop-Service LumenCourse
C:\LumenCourse\service\LumenCourse.exe uninstall
Set-Location C:\
Remove-Item C:\LumenCourse -Recurse
```

`cloudflared.exe service uninstall` removes the tunnel program. Do this only if you use it for nothing else.

## Without a server: GitHub Pages

This version has no sign-in and no mentor page. The progress stays in his browser. "Download all my data" in Settings gives him a file for you.

1. On GitHub open **Settings > Pages** of the repository and choose **GitHub Actions** as the source.
2. Open **Actions > GitHub Pages > Run workflow**.

The address is then `https://veliceafabianpavel.github.io/digital-literacy-crashcourse/`. For another repository name or your own domain, set `BASE_PATH`, for example `BASE_PATH=/ npm run build:static`. The workflow takes the name of the repository by itself.

Your account has its own domain, so GitHub sends visitors on to `infinity-atom.me/digital-literacy-crashcourse/`. Give him the address with `https://` in front. Without `https` a browser does not let the course work offline, so the course changes to `https` by itself.

After a change on `main`, run the workflow again. If the source under **Settings > Pages** is a branch, GitHub also publishes the plain files of the repository after each push, and the course is gone until the next run.
