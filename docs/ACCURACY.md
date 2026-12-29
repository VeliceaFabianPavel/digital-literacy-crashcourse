# Accuracy of the practice PC

Checked against: Windows 11, version 26H2, light mode, English, on 29 December 2026.

**How it was checked.** No pictures from a real PC were available. Position, order and wording come from the Microsoft Support pages in the last column. Colours, sizes and distances come from the published Fluent icons and from general knowledge of Windows, so they are the least certain part. To check them, run `tools/capture-reference.ps1` on a clean Windows account and open `/dev/parity`: it lays each picture over the simulated window with a slider.

A control that is visible but not built says "Not part of this exercise". Nothing fails silently.

## The system

| Window | Matches | Simplified on purpose | Not built | Source |
| --- | --- | --- | --- | --- |
| Desktop | Recycle Bin, files on the desktop, selecting with a frame, right-click menu, F2, Ctrl+C, X, V, Z | Icons stand in a grid. The wallpaper is our own drawing | Widgets, several desktops, themes | Keyboard shortcuts (1) |
| Taskbar | Centred icons, line under open apps, search box, hidden icons, clock, right-click on the taskbar and on Start | The search box becomes a sign when more than ten apps are pinned. No preview pictures above the icons | Shut down and Sign out in the Start quick menu, moving the taskbar | Taskbar (2) |
| Start | Search on top, then Pinned, Recent and All on one page | Fewer apps. "Show all" opens the list by letter | Phone panel, folders of pinned apps, Account menu | Start menu (3) |
| Search | Finds apps, Settings pages and files, also words inside files | No web results | Search filters at the top | Search (4) |
| Snap | Layout boxes over the maximise button and with Win+Z, Win with the arrow keys, dragging to an edge, choosing the second window | Four layouts, the same ones on every screen size. Windows shows more on a wide screen | Snap groups in the taskbar | Snap (5) |
| Quick settings | Wi-Fi with the list of networks, Bluetooth, airplane mode, energy saver, night light, accessibility, volume, brightness | All tiles are on one page | Cast, project, live captions | Wi-Fi (6) |
| Notifications | List of messages, Clear all, Do not disturb, calendar | The calendar shows only the current month | Focus sessions | Keyboard shortcuts (1) |
| Lock screen | Win+L, picture with time, then the PIN | Any four numbers work as the PIN, and the window says so. A restart takes a moment, not minutes | Several users, face and finger | Sign-in options (7) |
| Copy, replace, delete and "Open with" questions | Wording and order of the buttons, "Replace or Skip Files" | Copying has no progress window, because the practice files are tiny | Comparing two files in detail | File Explorer (8) |

## Apps of Windows

| Window | Matches | Simplified on purpose | Not built | Source |
| --- | --- | --- | --- | --- |
| File Explorer | Address bar, search in the folder and below, New, Sort, View, Show, columns that sort, status bar, left list, This PC with the USB stick, right-click menu with the row of icons on top, "Compress to...", "Extract All..." | One tab. Files inside a zip are only shown; he must extract them first, which is also the good habit. In a narrow Recycle Bin window the grey buttons are hidden | Details pane, more tabs, Gallery, drive C:, shortcuts, OneDrive, "Customize menu" (new in October 2026), 7z | File Explorer (8), zip (9), October 2026 update (10) |
| Recycle Bin | Restore the selected items, Restore all items, Empty Recycle Bin, the question before emptying, the columns "Original location" and "Date deleted" | No size limit | Properties | Recycle Bin (11) |
| Notepad | Menus File, Edit, View, unsaved mark, "Do you want to save changes" | One tab, plain text only | Find, font, zoom, word wrap, formatting, AI functions | None that shows the whole window |
| Settings | Left list, search, path at the top, and these pages: Display, Sound, Notifications, Power, Storage, Bluetooth, Printers, Wi-Fi, Installed apps, Startup, Sign-in options, Text size, Contrast themes, Pointer, Privacy with Camera, Microphone and Location, Windows Update | Each page holds what the course uses, and some entries that he should see without using | Gaming, Language, Date & time, accounts of others, resolution, adding a printer, pausing updates, update history | Update (12), pause (13), storage (14), printers (15), startup apps (16), text size (17), display (18), app permissions (19), Bluetooth (20) |
| Print queue | List with status, Cancel, Cancel all, default printer | Paper and power of the printer are two buttons "On your desk" | Pausing, printer properties, troubleshooter | Printers (15) |
| Task Manager | Processes with CPU and memory, End task, Startup apps with Disable | Two pages of seven | Performance, history, users, details, services | Task Manager (21) |
| Windows Security | Start page with the areas and their signs, Virus & threat protection, quick scan with its result | A scan takes seconds | Device security, performance & health, family options, scan options, protection history | Windows Security (22) |
| Snipping Tool | Win+Shift+S, dark screen, rectangle, window and full screen, note that it was copied, editor with Save and Copy | A screenshot holds the visible words and their places, and is drawn again from them | Freeform, recording, pen, cropping, sharing | Snipping Tool (23) |
| Photo and PDF viewer | Opens pictures and PDFs, page numbers, Print | One window for both. The real ones are Photos and Edge | Editing, comments | None that shows the whole window |
| Print window | Printer, copies, Print and Cancel | One simple window for all apps. Newer apps have a larger one with a preview | Printing only some pages | None that shows the whole window |

## Programs for work

Their names are neutral ("Mail", "Documents", "Sheets"), because the course must not ship company logos. The layout follows the Microsoft 365 programs.

| Window | Matches | Simplified on purpose | Not built | Source |
| --- | --- | --- | --- | --- |
| Browser | Tabs, back, forward, reload, address bar that also searches, star, bookmarks bar, downloads, permission questions, bottom line with the real address of a link | Only invented websites open. No real address leads anywhere | Settings, printing, profiles, extensions, history | Notifications of websites in Edge (24) |
| Sign-in and passkey windows | The order: website, Windows asks for the PIN, done | Invented services only. The Windows question is one window. What he types into a password field is compared in memory and never kept | Choosing another device, phone and security key | Passkeys (25), Windows Hello (7) |
| Password manager | List, search, copy, generate, fill in only on the right address | Our own neutral design | Edit and delete, import, warnings about stolen passwords | None, invented program |
| Mail | Folders, reading pane, Reply, Reply all, Forward, Cc and Bcc on demand, attachments, Archive, Report phishing, rules, drafts | Rules have one condition and one action | Calendar, signatures, cloud files, categories | Bcc (26) |
| Chat and video meeting | Page before joining, camera, microphone, chat, people, raise hand, share a window or the whole screen, Leave | People are shown by the letters of their names. Nobody speaks | Backgrounds, recording, reactions | None, general layout of such programs |
| Word processor | Ribbon with Home, Insert, Layout, Review and View, styles, lists, table, picture, page break, comments, Editor, spelling with a red line, export as PDF, older versions, Save As | A new page begins only at a page break. Pictures have one width. Older versions are under File, "Version History"; in the newest Word the entry is called "History", and it needs OneDrive or SharePoint | The tabs Draw, Design, References and Mailings, Track Changes, fonts, margins, links, stock and online pictures | PDF (27), versions (28) |
| Spreadsheet | Cells, formula bar, name box, the usual keys, fill handle, `$` with F4, AutoSum, sort, filter, tables, column, line and pie charts, error values, frozen top row, several sheets, sums in the status bar | Charts jump to the corner of a cell. Long labels end with "…". Only the functions in the list below | PivotTable, Format Cells, conditional formats, validation, text to columns, freezing at a cell, renaming a sheet | Sorting (29), keyboard shortcuts (30) |
| AI assistant | One box, answers that can be changed in the same chat, attached files | The answers were prepared, and the page says so. An unknown question gets the answer that nothing was prepared for it | A real AI | None, invented program |

Functions in the spreadsheet: ABS, AND, AVERAGE, AVERAGEIF, CONCAT, CONCATENATE, COUNT, COUNTA, COUNTBLANK, COUNTIF, COUNTIFS, DATE, DAY, IF, IFERROR, IFNA, INDEX, INT, ISBLANK, ISERROR, ISNUMBER, LARGE, LEFT, LEN, LOWER, MATCH, MAX, MEDIAN, MID, MIN, MOD, MONTH, NA, NOT, OR, POWER, PRODUCT, PROPER, RIGHT, ROUND, ROUNDDOWN, ROUNDUP, SMALL, SQRT, SUM, SUMIF, SUMIFS, TEXT, TODAY, TRIM, UPPER, VALUE, VLOOKUP, XLOOKUP, YEAR.

## Known differences that he may notice on his own PC

- His pinned apps, his wallpaper and the order in the taskbar are different.
- Microsoft Edge and Outlook have more buttons and sometimes adverts.
- Windows downloads new versions of its apps during the year. A button may move or get another name. Lesson "Find out by yourself, and ask well" on day 7 is about this.
- The practice PC speaks English. With Windows in another language, the menus have other words in the same places.

## Sources, all opened on 29 December 2026

1. https://support.microsoft.com/en-us/accessibility/windows/keyboard-shortcuts-in-windows
2. https://support.microsoft.com/en-us/accessibility/windows/navigate-and-explore-the-windows-taskbar
3. https://support.microsoft.com/en-us/windows/experience/personalization/customize-the-windows-start-menu
4. https://support.microsoft.com/en-us/windows/experience/do-more-with-windows-search
5. https://support.microsoft.com/en-us/windows/experience/snap-your-windows
6. https://support.microsoft.com/en-us/windows/experience/connectivity-networking/fix-wi-fi-connection-issues-in-windows
7. https://support.microsoft.com/en-us/windows/security/configure-windows-hello
8. https://support.microsoft.com/en-us/windows/experience/fileexplorer/file-explorer-in-windows
9. https://support.microsoft.com/en-us/windows/experience/storage-filemanagement/zip-and-unzip-files
10. https://support.microsoft.com/en-us/servicing/os/windows-11/2026/10/kb5127936-windows-11-25h2-26h2-update
11. https://support.microsoft.com/en-us/windows/experience/storage-filemanagement/find-the-recycle-bin-in-windows
12. https://support.microsoft.com/en-us/windows/deployment/updates-lifecycle/install-windows-updates
13. https://support.microsoft.com/en-us/windows/deployment/updates-lifecycle/pause-updates-in-windows
14. https://support.microsoft.com/en-us/windows/experience/storage-filemanagement/free-up-drive-space-in-windows
15. https://support.microsoft.com/en-us/windows/hardware/printer/fix-printer-connection-and-printing-problems-in-windows and https://support.microsoft.com/en-us/windows/hardware/printer/set-a-default-printer-in-windows
16. https://support.microsoft.com/en-us/windows/experience/startup-boot/configure-startup-applications-in-windows
17. https://support.microsoft.com/en-us/windows/experience/change-the-size-of-text-in-windows
18. https://support.microsoft.com/en-us/accessibility/windows/make-text-and-apps-bigger
19. https://support.microsoft.com/en-us/windows/apps/find-app-settings-in-windows
20. https://support.microsoft.com/en-us/windows/hardware/bluetooth/pair-a-bluetooth-device-in-windows
21. https://learn.microsoft.com/en-us/troubleshoot/windows-server/support-tools/support-tools-task-manager
22. https://support.microsoft.com/en-us/windows/security/windows-security/windows-security-app-overview
23. https://support.microsoft.com/en-us/windows/apps/use-snipping-tool-to-capture-screenshots
24. https://support.microsoft.com/en-us/edge/manage-website-notifications-in-microsoft-edge
25. https://support.microsoft.com/en-us/accounts-billing/security/create-save-passkey
26. https://support.microsoft.com/en-us/outlook/mail/show-hide-and-view-the-bcc-blind-carbon-copy-field-in-outlook-for-windows
27. https://support.microsoft.com/en-us/word/export-word-document-as-pdf
28. https://support.microsoft.com/en-us/office/collab-files/view-previous-versions-of-office-files
29. https://support.microsoft.com/en-us/excel/get-started-with-excel/quick-start-sort-data-in-an-excel-worksheet
30. https://support.microsoft.com/en-us/accessibility/excel/keyboard-shortcuts-in-excel
