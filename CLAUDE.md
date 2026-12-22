# Working on QiPath Pro

## Always start from the latest GitHub version
Before reading or changing any code, fetch `main` from GitHub and move to it:

    git fetch origin main && git status

If `main` on GitHub is ahead and there is no local work, reset to `origin/main`. If there is local work,
rebase it onto `origin/main`. `main` is sometimes pushed from Henry's own computer, so never assume the
local copy is current, and never force-push over GitHub.

## Every code change is a new version
Any change to the app's code (anything under `www/`, `android/`, `tools/`, `package.json`, build scripts)
ships as a new, incrementally numbered version. Do all of the following without being asked:

1. Fetch the latest `main` first (above).
2. Bump the version:
   - `package.json` → `"version"`
   - `android/app/build.gradle` → `versionCode` (+1) and `versionName`
   - Default is a minor bump (10.4.0 → 10.5.0); use a patch bump (10.4.0 → 10.4.1) only for a small fix.
3. Add a README entry at the top of the version history, in the existing style:
   `### X.Y — <title>` then `Version folder X.Y.Z (versionCode N), copied from <previous>.` and what changed.
4. Check that the app still parses (`node build-review.js` if it applies) before committing.
5. Save the version folder: a full copy of the new version's code in `versions/X.Y.Z/`.
   The repo root is always the latest version; `versions/` keeps every version from 10.4.0 on.

       V=X.Y.Z && mkdir -p versions/$V && \
       git ls-files -z --cached --others --exclude-standard -- . ':!versions' ':!CLAUDE.md' \
         | xargs -0 cp --parents -t versions/$V

   Never edit an existing folder under `versions/` — those are frozen snapshots.
6. Commit everything with the message `Version X.Y.Z (versionCode N): <summary>`.
7. Push `main`: `git push origin main`. Pushing `main` triggers the Build APK workflow.
   Never force-push.

8. Update Henry's PC in the same step, right after the push succeeds. His Windows PC ("gtr") is reached through
   the remote-devices bridge (device_bash); the connected folder is `~/mnt/QPathPro` (on Windows
   `C:\Users\Henry\Documents\Android Apps\QPathPro`). Keep a clone at `$HOME/qp` on the bridge, bring it to
   `origin/main`, and make a new folder `QiPathPro/QiPathPro version X.Y.Z` holding the full app code, the `.git`
   history and only the newest snapshot under `versions/` (the older snapshots are in git and in the earlier
   folders, so they are not copied again):

       cd $HOME/qp && git fetch -q origin main && git reset -q --hard origin/main
       D="$HOME/mnt/QPathPro/QiPathPro/QiPathPro version X.Y.Z"; mkdir -p "$D/versions"
       rsync -rlt --exclude '/versions/' --exclude '/.git/' ./ "$D/"
       rsync -rlt .git/ "$D/.git/"
       rsync -rlt versions/X.Y.Z "$D/versions/"

   Each device_bash call is limited to 45 seconds; split the steps across calls if needed. Then check that
   `rsync -rltn --itemize-changes` shows no differences and `git log -1` in the folder is the new commit. Never
   delete or change Henry's existing folders. If the PC is not reachable, say so and leave the sync for later.

Changes that are not app code (this file, docs only) are committed and pushed without a version bump
or a new version folder.
